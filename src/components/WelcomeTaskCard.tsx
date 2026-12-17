"use client";

import React, { useEffect, useState } from "react";
import {
  Gift,
  UserPlus,
  ThumbsUp,
  MessageSquare,
  Share2,
  CheckCircle2,
  Clock,
  Coins,
  Copy,
} from "lucide-react";
import { WELCOME_CHANNEL_URL, WELCOME_VIDEO_URL } from "@/lib/welcomeTask";
import type { Profile } from "@/lib/types";

type StepKey = "subscribe" | "like" | "comment" | "share";

interface WelcomeTaskCardProps {
  onClaimed: (updatedProfile: Profile) => void;
}

export function WelcomeTaskCard({ onClaimed }: WelcomeTaskCardProps) {
  const [channelUrl, setChannelUrl] = useState(WELCOME_CHANNEL_URL);
  const [videoUrl, setVideoUrl] = useState(WELCOME_VIDEO_URL);
  const [bonusCoins, setBonusCoins] = useState(100);

  const [timers, setTimers] = useState<Record<StepKey, number>>({
    subscribe: 0,
    like: 0,
    comment: 0,
    share: 0,
  });

  const [verified, setVerified] = useState<Record<StepKey, boolean>>({
    subscribe: false,
    like: false,
    comment: false,
    share: false,
  });

  const [claiming, setClaiming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedShare, setCopiedShare] = useState(false);

  useEffect(() => {
    fetch("/api/settings/welcome", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        if (data.welcome_channel_url) setChannelUrl(data.welcome_channel_url);
        if (data.welcome_video_url) setVideoUrl(data.welcome_video_url);
        if (typeof data.welcome_bonus_coins === "number") {
          setBonusCoins(data.welcome_bonus_coins);
        }
      })
      .catch(() => {
        // fallback to defaults
      });
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setTimers((prev) => {
        let changed = false;
        const next = { ...prev };
        (Object.keys(prev) as StepKey[]).forEach((key) => {
          if (prev[key] > 1) {
            next[key] = prev[key] - 1;
            changed = true;
          } else if (prev[key] === 1) {
            next[key] = 0;
            changed = true;
            setVerified((v) => ({ ...v, [key]: true }));
          }
        });
        return changed ? next : prev;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  function startStep(key: StepKey, url: string) {
    if (verified[key] || timers[key] > 0) return;
    window.open(url, "_blank", "noopener,noreferrer");
    setTimers((prev) => ({ ...prev, [key]: 10 }));
  }

  function handleShareWhatsApp() {
    const text = `Check out this YouTube video & join Creators Hub PK: ${videoUrl}`;
    startStep("share", `https://wa.me/?text=${encodeURIComponent(text)}`);
  }

  async function handleCopyShare() {
    try {
      await navigator.clipboard.writeText(videoUrl);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2000);
    } catch {
      // ignore clipboard error
    }
    if (!verified.share && timers.share === 0) {
      setTimers((prev) => ({ ...prev, share: 10 }));
    }
  }

  const allVerified =
    verified.subscribe && verified.like && verified.comment && verified.share;
  const completedCount = Object.values(verified).filter(Boolean).length;

  async function handleClaim() {
    if (!allVerified || claiming) return;
    setError(null);
    setClaiming(true);
    try {
      const res = await fetch("/api/welcome-task/claim", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || `Could not claim ${bonusCoins} free coins.`);
        return;
      }
      onClaimed(data.profile);
    } catch {
      setError("Network error while claiming coins.");
    } finally {
      setClaiming(false);
    }
  }

  const steps: {
    key: StepKey;
    label: string;
    desc: string;
    url: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      key: "subscribe",
      label: "1. Subscribe Channel",
      desc: "Open the official channel and hit Subscribe",
      url: channelUrl,
      icon: UserPlus,
    },
    {
      key: "like",
      label: "2. Like Video",
      desc: "Open the welcome video and tap Like",
      url: videoUrl,
      icon: ThumbsUp,
    },
    {
      key: "comment",
      label: "3. Comment on Video",
      desc: "Drop a helpful comment on the video",
      url: videoUrl,
      icon: MessageSquare,
    },
  ];

  return (
    <div className="relative overflow-hidden rounded-3xl border border-amber-400/40 bg-gradient-to-br from-amber-500/10 via-slate-900/90 to-slate-950/95 backdrop-blur-xl p-5 shadow-2xl space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 border border-amber-400/30 px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-amber-300">
            <Gift className="h-3.5 w-3.5" />
            <span>Mandatory Welcome Task</span>
          </div>
          <h2 className="mt-2 text-lg font-extrabold tracking-tight text-white">
            Complete Welcome Task to Unlock {bonusCoins} Free Coins!
          </h2>
          <p className="mt-0.5 text-xs text-slate-300">
            Complete all 4 steps ({completedCount}/4 done) to unlock{" "}
            <strong className="text-amber-300">{bonusCoins} coins</strong> and your{" "}
            <strong className="text-emerald-300">Add Link</strong> page.
          </p>
        </div>
      </div>

      <div className="space-y-2.5">
        {steps.map((s) => {
          const Icon = s.icon;
          const isDone = verified[s.key];
          const remaining = timers[s.key];

          return (
            <div
              key={s.key}
              className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 transition ${
                isDone
                  ? "border-emerald-500/40 bg-emerald-500/10"
                  : "border-white/10 bg-slate-950/60 hover:border-white/20"
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                    isDone
                      ? "bg-emerald-500/20 text-emerald-400"
                      : "bg-white/5 text-slate-300"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white truncate">{s.label}</p>
                  <p className="text-[11px] text-slate-400 truncate">{s.desc}</p>
                </div>
              </div>

              {isDone ? (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-emerald-500/20 px-2.5 py-1.5 text-xs font-semibold text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Verified
                </span>
              ) : remaining > 0 ? (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-amber-500/20 px-2.5 py-1.5 text-xs font-semibold text-amber-300">
                  <Clock className="h-3.5 w-3.5 animate-pulse" />
                  {remaining}s
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => startStep(s.key, s.url)}
                  className="shrink-0 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:from-emerald-500 hover:to-teal-500 transition shadow-sm"
                >
                  Open &amp; Verify
                </button>
              )}
            </div>
          );
        })}

        {/* Step 4: Share Video (WhatsApp / Copy Link) */}
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3.5 transition ${
            verified.share
              ? "border-emerald-500/40 bg-emerald-500/10"
              : "border-white/10 bg-slate-950/60 hover:border-white/20"
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                verified.share
                  ? "bg-emerald-500/20 text-emerald-400"
                  : "bg-white/5 text-slate-300"
              }`}
            >
              <Share2 className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white">
                4. Share Video (WhatsApp / Copy Link)
              </p>
              <p className="text-[11px] text-slate-400">
                Share the welcome video with fellow creators
              </p>
            </div>
          </div>

          {verified.share ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-emerald-500/20 px-2.5 py-1.5 text-xs font-semibold text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Verified
            </span>
          ) : timers.share > 0 ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-amber-500/20 px-2.5 py-1.5 text-xs font-semibold text-amber-300">
              <Clock className="h-3.5 w-3.5 animate-pulse" />
              {timers.share}s
            </span>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleShareWhatsApp}
                className="rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:from-emerald-500 hover:to-teal-500 transition"
              >
                WhatsApp
              </button>
              <button
                type="button"
                onClick={handleCopyShare}
                className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10 transition"
              >
                <Copy className="h-3 w-3" />
                {copiedShare ? "Copied" : "Copy"}
              </button>
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
          {error}
        </div>
      )}

      <button
        type="button"
        disabled={!allVerified || claiming}
        onClick={handleClaim}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 py-3.5 text-sm font-bold text-slate-950 hover:from-amber-300 hover:to-amber-400 disabled:opacity-40 disabled:cursor-not-allowed transition shadow-lg shadow-amber-900/30"
      >
        <Coins className="h-4 w-4" />
        <span>
          {claiming
            ? `Unlocking ${bonusCoins} Coins...`
            : allVerified
            ? `Claim ${bonusCoins} Free Coins`
            : `Complete All 4 Steps (${completedCount}/4)`}
        </span>
      </button>
    </div>
  );
}
