"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Play,
  Square,
  Eye,
  Coins,
  Monitor,
  Smartphone,
  ExternalLink,
  Download,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { isAdminEmail } from "@/lib/adminAuth";
import { YouTubeWatchPlayer } from "@/components/YouTubeWatchPlayer";
import type { Campaign, Profile } from "@/lib/types";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export default function ClientPage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [ipBlockedIds, setIpBlockedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const [running, setRunning] = useState(false);
  const [slots, setSlots] = useState<Campaign[]>([]);
  const [showPlayers, setShowPlayers] = useState(false);
  const [viewsDelivered, setViewsDelivered] = useState(0);
  const [coinsEarned, setCoinsEarned] = useState(0);
  const [minViewCoins, setMinViewCoins] = useState(2);
  const [viewCoinsPer20s, setViewCoinsPer20s] = useState(10);
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  useEffect(() => {
    function onBeforeInstall(e: Event) {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    }
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    return () => window.removeEventListener("beforeinstallprompt", onBeforeInstall);
  }, []);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const [profRes, campRes, settingsRes] = await Promise.all([
          fetch("/api/auth/profile", { cache: "no-store" }),
          fetch("/api/campaigns?type=video", { cache: "no-store" }),
          fetch("/api/settings/welcome", { cache: "no-store" }),
        ]);
        const profData = await profRes.json();
        const campData = await campRes.json();
        const settingsData = await settingsRes.json();

        setProfile(profData.profile || null);
        setCampaigns(campData.campaigns || []);
        setIpBlockedIds(campData.ipBlockedIds || []);
        if (typeof settingsData.min_view_coins === "number") {
          setMinViewCoins(settingsData.min_view_coins);
        }
        if (typeof settingsData.view_coins_per_20s === "number") {
          setViewCoinsPer20s(settingsData.view_coins_per_20s);
        }
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  // Keep Android / Laptop screen awake while Delivering
  useEffect(() => {
    if (!running) return;
    let wakeLock: { release: () => Promise<void> } | null = null;
    async function lock() {
      try {
        const nav = navigator as Navigator & {
          wakeLock?: {
            request: (type: "screen") => Promise<{ release: () => Promise<void> }>;
          };
        };
        if (nav.wakeLock) {
          wakeLock = await nav.wakeLock.request("screen");
        }
      } catch {
        // ignore if unsupported
      }
    }
    lock();
    return () => {
      wakeLock?.release().catch(() => {});
    };
  }, [running]);

  const eligibleVideos = campaigns.filter((c) => !ipBlockedIds.includes(c.id));
  const maxConcurrent =
    profile?.membership_tier === "pro" || isAdminEmail(profile?.email) ? 6 : 3;

  function handleToggleClient() {
    setStatusNotice(null);
    if (running) {
      setRunning(false);
      setSlots([]);
      return;
    }
    if (!profile) {
      setStatusNotice("Please sign in first to start earning coins.");
      return;
    }
    if (eligibleVideos.length === 0) {
      setStatusNotice("No eligible videos in the queue right now. Check back soon!");
      return;
    }
    setRunning(true);
    setSlots(eligibleVideos.slice(0, maxConcurrent));
  }

  function handleSlotClaimed(claimedId: string, newCoins: number, message: string) {
    const nextBlocked = [...ipBlockedIds, claimedId];
    const prevCoins = profile?.coins ?? 0;
    const gained = Math.max(0, newCoins - prevCoins);

    setIpBlockedIds(nextBlocked);
    setViewsDelivered((v) => v + 1);
    setCoinsEarned((c) => c + gained);
    setStatusNotice(message);
    if (profile) {
      setProfile({ ...profile, coins: newCoins });
    }

    setSlots((prev) => prev.filter((s) => s.id !== claimedId));

    setTimeout(() => {
      setSlots((current) => {
        const activeIds = new Set(current.map((s) => s.id));
        const nextVideo = campaigns.find(
          (v) => v.id !== claimedId && !nextBlocked.includes(v.id) && !activeIds.has(v.id)
        );
        if (nextVideo && current.length < maxConcurrent) {
          return [...current, nextVideo];
        }
        if (current.length === 0 && !nextVideo) {
          setRunning(false);
          setStatusNotice("Queue completed! All available videos have been delivered.");
        }
        return current;
      });
    }, 3000);
  }

  async function handleInstallApp() {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  }

  const activeCount = running ? slots.length : 0;

  return (
    <AppShell profile={profile} onProfileUpdate={setProfile}>
      <div className="mx-auto max-w-2xl space-y-5">
        {/* Client Card */}
        <div className="rounded-3xl border border-white/15 bg-slate-900/75 backdrop-blur-2xl p-6 shadow-2xl space-y-6">
          {/* Header Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex items-center gap-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1 text-xs font-bold text-emerald-300">
                <Monitor className="h-3.5 w-3.5" />
                <Smartphone className="h-3.5 w-3.5" />
                <span>Desktop &amp; Android Client</span>
              </div>
              <span className="rounded-md bg-white/5 px-2 py-0.5 text-[11px] font-mono text-slate-400">
                v1.0
              </span>
            </div>

            {installPrompt && (
              <button
                type="button"
                onClick={handleInstallApp}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 transition"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Install App</span>
              </button>
            )}
          </div>

          {/* Big Center Power Button */}
          <div className="flex flex-col items-center justify-center py-2 space-y-3">
            <button
              type="button"
              disabled={loading}
              onClick={handleToggleClient}
              className={`flex h-24 w-24 items-center justify-center rounded-full border-4 transition-all duration-300 shadow-2xl ${
                running
                  ? "border-emerald-400/50 bg-emerald-500/20 text-emerald-300 hover:bg-rose-500/20 hover:border-rose-400/50 hover:text-rose-300"
                  : "border-white/15 bg-white/5 text-white hover:border-emerald-400/50 hover:bg-emerald-500/15 hover:text-emerald-300"
              }`}
            >
              {running ? (
                <Square className="h-8 w-8 fill-current" />
              ) : (
                <Play className="h-9 w-9 fill-current ml-1" />
              )}
            </button>

            <div className="flex items-center gap-2 text-base font-bold text-white">
              <span>{running ? "Delivering" : "Paused"}</span>
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  running ? "bg-emerald-400 animate-pulse" : "bg-slate-500"
                }`}
              />
            </div>
            <p className="text-[11px] text-slate-400 text-center">
              {running
                ? "Running up to 3 watch sessions automatically. Keep this window open."
                : "Tap the button above to start 3x hands-free watch sessions."}
            </p>
          </div>

          {statusNotice && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-center text-xs text-emerald-200">
              {statusNotice}
            </div>
          )}

          {/* Session Stats */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-white/10 bg-slate-950/70 p-4 flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                <Eye className="h-5 w-5" />
              </div>
              <div>
                <p className="text-2xl font-extrabold text-white">{viewsDelivered}</p>
                <p className="text-xs text-slate-400">Views delivered</p>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-slate-950/70 p-4 flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
                <Coins className="h-5 w-5" />
              </div>
              <div>
                <p className="text-2xl font-extrabold text-amber-300">{coinsEarned}</p>
                <p className="text-xs text-slate-400">Coins earned</p>
              </div>
            </div>
          </div>

          {/* Sessions Running (3 of 3) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className="font-bold text-white">Sessions running</span>
                <span className="rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                  {activeCount === 3 ? "Full" : `${activeCount}/3`}
                </span>
              </div>
              <span className="font-semibold text-slate-300">{activeCount} of 3</span>
            </div>

            <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all"
                style={{ width: `${(activeCount / 3) * 100}%` }}
              />
            </div>

            <div className="space-y-2">
              {[0, 1, 2].map((idx) => {
                const slot = slots[idx];
                return (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-slate-950/70 px-3.5 py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-slate-500 font-mono">{idx + 1}</span>
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${
                          slot ? "bg-emerald-400 animate-pulse" : "bg-slate-600"
                        }`}
                      />
                      <span
                        className={`font-semibold ${
                          slot ? "text-emerald-300" : "text-slate-400"
                        }`}
                      >
                        {slot ? "Delivering" : running ? "Waiting" : "Idle"}
                      </span>
                      <span className="truncate text-slate-300">
                        {slot
                          ? slot.title
                          : running
                          ? "Searching for next video..."
                          : "Press Start to begin"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bottom Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4 text-xs">
            <label className="inline-flex items-center gap-2 cursor-pointer text-slate-300">
              <input
                type="checkbox"
                checked={showPlayers}
                onChange={(e) => setShowPlayers(e.target.checked)}
                className="h-4 w-4 rounded border-slate-600 bg-slate-950 accent-emerald-500"
              />
              <span>Show player windows</span>
            </label>

            <Link
              href="/"
              className="inline-flex items-center gap-1.5 font-semibold text-emerald-400 hover:text-emerald-300 transition"
            >
              <span>Open my account</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Player Windows (always mounted while running; hidden visually if showPlayers is unchecked) */}
        {running && slots.length > 0 && (
          <div
            className={
              showPlayers
                ? "grid grid-cols-1 md:grid-cols-3 gap-4"
                : "sr-only pointer-events-none"
            }
          >
            {slots.map((slot) => (
              <YouTubeWatchPlayer
                key={slot.id}
                campaign={slot}
                autoWatch={true}
                compact={true}
                minViewCoins={minViewCoins}
                viewCoinsPer20s={viewCoinsPer20s}
                onClose={() => {
                  setSlots((prev) => {
                    const next = prev.filter((s) => s.id !== slot.id);
                    if (next.length === 0) setRunning(false);
                    return next;
                  });
                }}
                onClaimSuccess={(newCoins, message) =>
                  handleSlotClaimed(slot.id, newCoins, message)
                }
              />
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
