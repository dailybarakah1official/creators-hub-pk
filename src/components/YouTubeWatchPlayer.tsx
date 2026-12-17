"use client";

import React, { useEffect, useRef, useState } from "react";
import { ShieldCheck, Clock, Coins, CheckCircle2, AlertTriangle } from "lucide-react";
import type { Campaign } from "@/lib/types";

interface YTPlayer {
  getDuration: () => number;
  getCurrentTime: () => number;
  getPlayerState: () => number;
  playVideo?: () => void;
  mute?: () => void;
  destroy: () => void;
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement | string,
        options: {
          videoId: string;
          playerVars?: Record<string, number | string>;
          events?: {
            onReady?: (event: { target: YTPlayer }) => void;
            onStateChange?: (event: { data: number; target: YTPlayer }) => void;
          };
        }
      ) => YTPlayer;
      PlayerState?: {
        PLAYING: number;
        PAUSED: number;
        ENDED: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface YouTubeWatchPlayerProps {
  campaign: Campaign;
  autoWatch?: boolean;
  compact?: boolean;
  minViewCoins?: number;
  viewCoinsPer20s?: number;
  onClaimSuccess: (newCoins: number, message: string) => void;
  onClose: () => void;
}

export function YouTubeWatchPlayer({
  campaign,
  autoWatch = false,
  compact = false,
  minViewCoins = 2,
  viewCoinsPer20s = 10,
  onClaimSuccess,
  onClose,
}: YouTubeWatchPlayerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const isPlayingRef = useRef(false);
  const lastVideoTimeRef = useRef<number>(0);

  const [duration, setDuration] = useState<number>(0);
  const [secondsWatched, setSecondsWatched] = useState<number>(0);
  const [claiming, setClaiming] = useState(false);
  const [claimed, setClaimed] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const requiredSeconds = duration > 0 ? Math.max(1, Math.ceil(duration * 0.7)) : 0;
  const estimatedCoins = Math.max(
    minViewCoins,
    Math.floor(((secondsWatched || requiredSeconds) / 20) * viewCoinsPer20s)
  );
  const progressPct =
    requiredSeconds > 0
      ? Math.min(100, Math.round((secondsWatched / requiredSeconds) * 100))
      : 0;
  const isEligible = requiredSeconds > 0 && secondsWatched >= requiredSeconds;

  useEffect(() => {
    let cancelled = false;

    function initPlayer() {
      if (cancelled || !containerRef.current || !window.YT?.Player) return;

      playerRef.current = new window.YT.Player(containerRef.current, {
        videoId: campaign.youtube_id,
        playerVars: {
          rel: 0,
          modestbranding: 1,
          playsinline: 1,
          autoplay: autoWatch ? 1 : 0,
        },
        events: {
          onReady: (e) => {
            const dur = Math.floor(e.target.getDuration() || 0);
            if (dur > 0) setDuration(dur);
            if (autoWatch) {
              e.target.mute?.();
              e.target.playVideo?.();
            }
          },
          onStateChange: (e) => {
            const playingState = window.YT?.PlayerState?.PLAYING ?? 1;
            isPlayingRef.current = e.data === playingState;
            const dur = Math.floor(e.target.getDuration() || 0);
            if (dur > 0) setDuration(dur);
            lastVideoTimeRef.current = e.target.getCurrentTime() || 0;
          },
        },
      });
    }

    if (window.YT?.Player) {
      initPlayer();
    } else {
      const existingScript = document.querySelector(
        'script[src="https://www.youtube.com/iframe_api"]'
      );
      if (!existingScript) {
        const tag = document.createElement("script");
        tag.src = "https://www.youtube.com/iframe_api";
        document.body.appendChild(tag);
      }
      const prevReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prevReady?.();
        initPlayer();
      };
    }

    // Real-time tracker: counts actual played seconds (including throttled background ticks up to 6.5s)
    // while still blocking manual forward seeks (> 6.5s).
    const interval = setInterval(() => {
      if (!isPlayingRef.current || !playerRef.current) return;
      const current = playerRef.current.getCurrentTime?.() || 0;
      const delta = current - lastVideoTimeRef.current;
      lastVideoTimeRef.current = current;

      if (delta >= 0.4 && delta <= 6.5) {
        setSecondsWatched((prev) => prev + Math.max(1, Math.round(delta)));
      }
    }, 1000);

    return () => {
      cancelled = true;
      clearInterval(interval);
      isPlayingRef.current = false;
      try {
        playerRef.current?.destroy();
      } catch {
        // ignore
      }
    };
  }, [campaign.youtube_id, autoWatch]);

  const autoClaimTriggeredRef = useRef(false);

  useEffect(() => {
    if (autoWatch && isEligible && !claiming && !claimed && !autoClaimTriggeredRef.current) {
      autoClaimTriggeredRef.current = true;
      handleClaim();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoWatch, isEligible, claiming, claimed]);

  async function handleClaim() {
    if (!isEligible || claiming || claimed) return;
    setError(null);
    setClaiming(true);

    try {
      const res = await fetch("/api/earn/watch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campaignId: campaign.id,
          secondsWatched,
          durationSeconds: duration,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not claim coins.");
        return;
      }
      setClaimed(true);
      onClaimSuccess(data.newCoins, data.message);
    } catch {
      setError("Network error while verifying watch time.");
    } finally {
      setClaiming(false);
    }
  }

  return (
    <div
      className={`rounded-2xl border border-emerald-500/40 bg-slate-900/90 backdrop-blur-xl shadow-xl ${
        compact ? "p-3 space-y-2.5" : "p-4 space-y-4"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
            70% Watch Verified
          </span>
          <h3 className="mt-0.5 truncate text-xs sm:text-sm font-bold text-white">
            {campaign.title}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="shrink-0 rounded-lg border border-slate-700 px-2 py-1 text-[11px] text-slate-300 hover:bg-slate-800"
        >
          Close
        </button>
      </div>

      {/* Responsive 16:9 YouTube IFrame Container */}
      <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black border border-slate-800">
        <div ref={containerRef} className="h-full w-full" />
      </div>

      {/* Progress Tracker */}
      <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950 p-3.5">
        <div className="flex items-center justify-between text-xs">
          <span className="flex items-center gap-1.5 text-slate-300">
            <Clock className="h-3.5 w-3.5 text-emerald-400" />
            Actual Watched:{" "}
            <strong className="text-white">{secondsWatched}s</strong>
            {requiredSeconds > 0 && (
              <span className="text-slate-400"> / {requiredSeconds}s (70%)</span>
            )}
          </span>
          <span className="font-semibold text-amber-300">
            +{estimatedCoins} coins
          </span>
        </div>

        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className={`h-full transition-all duration-300 ${
              isEligible ? "bg-emerald-500" : "bg-amber-500"
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <p className="text-[11px] text-slate-400">
          Skipping ahead does not count. Keep the video playing until the bar reaches 100%.
        </p>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {claimed ? (
        <div className="flex items-center justify-center gap-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 py-3 text-sm font-semibold text-emerald-300">
          <CheckCircle2 className="h-4 w-4" />
          <span>Coins Awarded!</span>
        </div>
      ) : (
        <button
          type="button"
          disabled={!isEligible || claiming}
          onClick={handleClaim}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed transition"
        >
          <Coins className="h-4 w-4" />
          <span>
            {claiming
              ? "Verifying..."
              : isEligible
              ? `Claim +${estimatedCoins} Coins`
              : `Watch ${Math.max(0, requiredSeconds - secondsWatched)}s more to unlock`}
          </span>
        </button>
      )}
    </div>
  );
}
