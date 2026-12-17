"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Play,
  ThumbsUp,
  Coins,
  ShieldAlert,
  ExternalLink,
  CheckCircle2,
  Clock,
  Zap,
  Square,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { isAdminEmail } from "@/lib/adminAuth";
import { YouTubeWatchPlayer } from "@/components/YouTubeWatchPlayer";
import { getYouTubeThumbnail } from "@/lib/youtube";
import type { Campaign, Profile } from "@/lib/types";

export default function EarnCoinsPage() {
  const [tab, setTab] = useState<"watch" | "subscribe">("watch");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [ipBlockedIds, setIpBlockedIds] = useState<string[]>([]);
  const [subscribedIds, setSubscribedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeVideo, setActiveVideo] = useState<Campaign | null>(null);
  const [autoWatch, setAutoWatch] = useState(false);
  const [autoSlots, setAutoSlots] = useState<Campaign[]>([]);
  const [minViewCoins, setMinViewCoins] = useState(2);
  const [viewCoinsPer20s, setViewCoinsPer20s] = useState(10);
  const [subscribeCoins, setSubscribeCoins] = useState(200);
  const [openedChannelAt, setOpenedChannelAt] = useState<Record<string, number>>({});
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  async function loadAll() {
    setLoading(true);
    try {
      const [profRes, campRes, settingsRes] = await Promise.all([
        fetch("/api/auth/profile", { cache: "no-store" }),
        fetch("/api/campaigns", { cache: "no-store" }),
        fetch("/api/settings/welcome", { cache: "no-store" }),
      ]);
      const profData = await profRes.json();
      const campData = await campRes.json();
      const settingsData = await settingsRes.json();
      setProfile(profData.profile || null);
      setCampaigns(campData.campaigns || []);
      setIpBlockedIds(campData.ipBlockedIds || []);
      setSubscribedIds(campData.subscribedIds || []);
      if (typeof settingsData.min_view_coins === "number") {
        setMinViewCoins(settingsData.min_view_coins);
      }
      if (typeof settingsData.view_coins_per_20s === "number") {
        setViewCoinsPer20s(settingsData.view_coins_per_20s);
      }
      if (typeof settingsData.subscribe_coins === "number") {
        setSubscribeCoins(settingsData.subscribe_coins);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  const videoCampaigns = campaigns.filter((c) => c.type === "video");
  const eligibleVideos = videoCampaigns.filter((c) => !ipBlockedIds.includes(c.id));
  // Hide already-subscribed channels for this Email ID (blank/removed once claimed)
  const channelCampaigns = campaigns.filter(
    (c) => c.type === "channel" && !subscribedIds.includes(c.id)
  );

  useEffect(() => {
    if (!autoWatch) return;

    let wakeLock: { release: () => Promise<void> } | null = null;
    async function requestWakeLock() {
      try {
        const nav = navigator as Navigator & {
          wakeLock?: { request: (type: "screen") => Promise<{ release: () => Promise<void> }> };
        };
        if (nav.wakeLock) {
          wakeLock = await nav.wakeLock.request("screen");
        }
      } catch {
        // Wake Lock not supported or blocked; safe to ignore
      }
    }
    requestWakeLock();

    return () => {
      wakeLock?.release().catch(() => {});
    };
  }, [autoWatch]);

  const maxConcurrent =
    profile?.membership_tier === "pro" || isAdminEmail(profile?.email) ? 6 : 3;

  function handleStartAutoWatch() {
    if (!profile || eligibleVideos.length === 0) return;
    setBanner(null);
    setTab("watch");
    setActiveVideo(null);
    setAutoWatch(true);
    setAutoSlots(eligibleVideos.slice(0, maxConcurrent));
  }

  function handleStopAutoWatch() {
    setAutoWatch(false);
    setAutoSlots([]);
  }

  function handleAutoSlotClaimed(claimedId: string, newCoins: number, message: string) {
    const nextBlocked = [...ipBlockedIds, claimedId];
    setBanner({ type: "ok", text: message });
    setIpBlockedIds(nextBlocked);
    if (profile) {
      setProfile({ ...profile, coins: newCoins });
    }

    // Remove finished slot immediately, then refill up to 3 concurrent sessions after 3s
    setAutoSlots((prev) => prev.filter((v) => v.id !== claimedId));

    setTimeout(() => {
      setAutoSlots((currentSlots) => {
        const runningIds = new Set(currentSlots.map((s) => s.id));
        const nextVideo = videoCampaigns.find(
          (v) => v.id !== claimedId && !nextBlocked.includes(v.id) && !runningIds.has(v.id)
        );
        if (nextVideo && currentSlots.length < maxConcurrent) {
          return [...currentSlots, nextVideo];
        }
        if (currentSlots.length === 0 && !nextVideo) {
          setAutoWatch(false);
          setBanner({
            type: "ok",
            text: `${message} All available videos in the queue have been watched!`,
          });
        }
        return currentSlots;
      });
    }, 3000);
  }

  function handleOpenChannel(campaign: Campaign) {
    setBanner(null);
    setOpenedChannelAt((prev) => ({ ...prev, [campaign.id]: Date.now() }));
    window.open(campaign.url, "_blank", "noopener,noreferrer");
  }

  async function handleVerifySubscribe(campaign: Campaign) {
    setBanner(null);
    const openedAt = openedChannelAt[campaign.id] || 0;
    if (!openedAt) {
      setBanner({
        type: "err",
        text: "First tap 'Open YouTube' to subscribe & like, then return here to verify.",
      });
      return;
    }

    setVerifyingId(campaign.id);
    try {
      const res = await fetch("/api/earn/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campaignId: campaign.id,
          openedAt,
          confirmedAction: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: "err", text: data.error || "Verification failed." });
        return;
      }

      setBanner({ type: "ok", text: data.message });
      setSubscribedIds((prev) => [...prev, campaign.id]);
      if (profile) {
        setProfile({ ...profile, coins: data.newCoins });
      }
    } catch {
      setBanner({ type: "err", text: "Network error during verification." });
    } finally {
      setVerifyingId(null);
    }
  }

  return (
    <AppShell profile={profile} onProfileUpdate={setProfile}>
      <div className="space-y-4">
        <div>
          <h1 className="text-xl font-bold text-white">Earn Coins</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Watch videos (70%+ required) or subscribe &amp; like fellow Pakistani creators.
          </p>
        </div>

        {!profile && !loading && (
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 flex items-center justify-between gap-3">
            <p className="text-xs text-amber-200">
              Sign in to earn coins and get 100 starting coins free.
            </p>
            <Link
              href="/auth"
              className="shrink-0 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
            >
              Join / Login
            </Link>
          </div>
        )}

        {/* Two Tabs: Watch Videos & Subscribe & Like */}
        <div className="grid grid-cols-2 gap-2 rounded-2xl border border-slate-800 bg-slate-900 p-1.5">
          <button
            type="button"
            onClick={() => {
              setTab("watch");
              setBanner(null);
            }}
            className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold transition ${
              tab === "watch"
                ? "bg-emerald-600 text-white shadow"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Play className="h-4 w-4" />
            <span>Watch Videos ({videoCampaigns.length})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("subscribe");
              setBanner(null);
            }}
            className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold transition ${
              tab === "subscribe"
                ? "bg-emerald-600 text-white shadow"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <ThumbsUp className="h-4 w-4" />
            <span>Subscribe &amp; Like ({channelCampaigns.length})</span>
          </button>
        </div>

        {banner && (
          <div
            className={`rounded-xl border p-3 text-xs ${
              banner.type === "ok"
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
                : "border-rose-500/40 bg-rose-500/10 text-rose-200"
            }`}
          >
            {banner.text}
          </div>
        )}

        {/* Hands-Free Auto-Watch Bar */}
        {tab === "watch" && profile && !loading && (
          <div className="rounded-2xl border border-white/10 bg-slate-900/70 backdrop-blur-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
            {autoWatch ? (
              <>
                <div className="flex items-center gap-2.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-xs font-semibold text-emerald-300">
                    Auto-Watch Active: {autoSlots.length} Session{autoSlots.length === 1 ? "" : "s"} Running Simultaneously...
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleStopAutoWatch}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/25 transition"
                >
                  <Square className="h-3 w-3 fill-current" />
                  <span>Stop</span>
                </button>
              </>
            ) : (
              <>
                <div className="text-xs text-slate-300">
                  <span className="font-semibold text-white">Hands-Free Multi-Watch:</span>{" "}
                  Run up to 3 videos at once ({eligibleVideos.length} available)
                </div>
                <button
                  type="button"
                  disabled={eligibleVideos.length === 0}
                  onClick={handleStartAutoWatch}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-3.5 py-2 text-xs font-semibold text-white hover:from-emerald-500 hover:to-teal-500 disabled:opacity-40 transition shadow-sm"
                >
                  <Zap className="h-3.5 w-3.5" />
                  <span>Start Auto-Watch (3x)</span>
                </button>
              </>
            )}
          </div>
        )}

        {/* Multi-Slot Auto-Watch Players (up to 3 concurrent sessions) */}
        {autoWatch && autoSlots.length > 0 && tab === "watch" && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {autoSlots.map((slot) => (
              <YouTubeWatchPlayer
                key={slot.id}
                campaign={slot}
                autoWatch={true}
                compact={true}
                minViewCoins={minViewCoins}
                viewCoinsPer20s={viewCoinsPer20s}
                onClose={() => {
                  setAutoSlots((prev) => {
                    const remaining = prev.filter((v) => v.id !== slot.id);
                    if (remaining.length === 0) setAutoWatch(false);
                    return remaining;
                  });
                }}
                onClaimSuccess={(newCoins, message) =>
                  handleAutoSlotClaimed(slot.id, newCoins, message)
                }
              />
            ))}
          </div>
        )}

        {/* Single Manual YouTube IFrame Player */}
        {!autoWatch && activeVideo && tab === "watch" && (
          <YouTubeWatchPlayer
            key={activeVideo.id}
            campaign={activeVideo}
            autoWatch={false}
            minViewCoins={minViewCoins}
            viewCoinsPer20s={viewCoinsPer20s}
            onClose={() => setActiveVideo(null)}
            onClaimSuccess={(newCoins, message) => {
              setBanner({ type: "ok", text: message });
              setIpBlockedIds((prev) => [...prev, activeVideo.id]);
              if (profile) {
                setProfile({ ...profile, coins: newCoins });
              }
              setActiveVideo(null);
            }}
          />
        )}

        {loading ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center text-sm text-slate-400">
            Loading creator campaigns...
          </div>
        ) : tab === "watch" ? (
          <div className="space-y-3">
            {videoCampaigns.length === 0 ? (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 text-center text-xs text-slate-400">
                No active video campaigns right now. Be the first to{" "}
                <Link href="/add" className="text-emerald-400 underline">
                  add a video
                </Link>
                !
              </div>
            ) : (
              videoCampaigns.map((c) => {
                const blockedByIp = ipBlockedIds.includes(c.id);
                return (
                  <div
                    key={c.id}
                    className="flex gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-3"
                  >
                    <img
                      src={getYouTubeThumbnail(c.youtube_id)}
                      alt={c.title}
                      className="h-20 w-32 shrink-0 rounded-xl object-cover bg-slate-950"
                    />
                    <div className="flex flex-1 flex-col justify-between min-w-0">
                      <div>
                        <h3 className="truncate text-sm font-semibold text-white">
                          {c.title}
                        </h3>
                        <p className="text-[11px] text-slate-400 truncate">
                          by {c.owner_channel}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
                          <Coins className="h-3.5 w-3.5" />+{c.coins_per_action}
                        </span>

                        {blockedByIp ? (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 text-[11px] font-medium text-slate-400">
                            <ShieldAlert className="h-3.5 w-3.5 text-amber-400" />
                            3-Day IP Limit
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={!profile}
                            onClick={() => {
                              setBanner(null);
                              setActiveVideo(c);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-40 transition"
                          >
                            <Play className="h-3.5 w-3.5" />
                            <span>Watch (70%)</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {channelCampaigns.length === 0 ? (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 text-center text-xs text-slate-400">
                No active channel campaigns right now.{" "}
                <Link href="/add" className="text-emerald-400 underline">
                  Add your channel
                </Link>
                !
              </div>
            ) : (
              channelCampaigns.map((c) => {
                const done = subscribedIds.includes(c.id);
                const opened = Boolean(openedChannelAt[c.id]);

                return (
                  <div
                    key={c.id}
                    className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-white">{c.title}</h3>
                        <p className="text-xs text-slate-400">
                          {c.owner_channel} • {c.youtube_id}
                        </p>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-300">
                        <Coins className="h-3.5 w-3.5" />+{subscribeCoins}
                      </span>
                    </div>

                    {done ? (
                      <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-300">
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Verified &amp; Coins Claimed</span>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          disabled={!profile}
                          onClick={() => handleOpenChannel(c)}
                          className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-40 transition"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          <span>1. Open YouTube</span>
                        </button>

                        <button
                          type="button"
                          disabled={!profile || !opened || verifyingId === c.id}
                          onClick={() => handleVerifySubscribe(c)}
                          className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-40 transition"
                        >
                          {verifyingId === c.id ? (
                            <span>Verifying...</span>
                          ) : opened ? (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>2. Verify &amp; Claim</span>
                            </>
                          ) : (
                            <>
                              <Clock className="h-3.5 w-3.5" />
                              <span>Open Link First</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
