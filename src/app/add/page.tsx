"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Video,
  UserPlus,
  Coins,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Lock,
  Pause,
  Play,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { isAdminEmail } from "@/lib/adminAuth";
import {
  extractYouTubeChannelIdentifier,
  extractYouTubeVideoId,
  getYouTubeThumbnail,
} from "@/lib/youtube";
import type { Campaign, CampaignType, Profile } from "@/lib/types";

export default function AddCampaignPage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [myCampaigns, setMyCampaigns] = useState<Campaign[]>([]);
  const [type, setType] = useState<CampaignType>("video");
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [coinsPerAction, setCoinsPerAction] = useState(15);
  const [targetActions, setTargetActions] = useState(5);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function loadData() {
    const [profRes, campRes] = await Promise.all([
      fetch("/api/auth/profile", { cache: "no-store" }),
      fetch("/api/campaigns?mine=true", { cache: "no-store" }),
    ]);
    const profData = await profRes.json();
    const campData = await campRes.json();
    setProfile(profData.profile || null);
    setMyCampaigns(campData.campaigns || []);
  }

  useEffect(() => {
    loadData();
  }, []);

  const extractedVideoId = type === "video" ? extractYouTubeVideoId(url) : null;
  const extractedChannelId =
    type === "channel" ? extractYouTubeChannelIdentifier(url) : null;
  const totalCost = coinsPerAction * targetActions;

  useEffect(() => {
    if (type !== "video" || !extractedVideoId) return;
    let active = true;
    fetch(`/api/youtube/meta?url=${encodeURIComponent(url)}`)
      .then((r) => r.json())
      .then((data) => {
        if (active && data.title && !title.trim()) {
          setTitle(data.title);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [extractedVideoId, type]);

  async function handleToggleCampaign(c: Campaign) {
    setError(null);
    setSuccess(null);
    const res = await fetch(`/api/campaigns/${c.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !c.is_active }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not update campaign.");
      return;
    }
    setSuccess(c.is_active ? "Campaign paused." : "Campaign resumed!");
    await loadData();
  }

  async function handleCancelCampaign(c: Campaign) {
    setError(null);
    setSuccess(null);
    const res = await fetch(`/api/campaigns/${c.id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not cancel campaign.");
      return;
    }
    setSuccess(data.message || "Campaign cancelled.");
    await loadData();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!profile) {
      setError("Please sign in first to submit a video or channel.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          title,
          url,
          coinsPerAction,
          targetActions,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to create campaign.");
        return;
      }

      setSuccess(
        `Campaign "${data.campaign.title}" is now live! ${totalCost} coins reserved.`
      );
      setTitle("");
      setUrl("");
      await loadData();
    } catch {
      setError("Network error while submitting campaign.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell profile={profile} onProfileUpdate={setProfile}>
      <div className="space-y-5">
        <div>
          <h1 className="text-xl font-bold text-white">Add Video / Channel</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Spend your coins to get real watch time or subscribers from Pakistani creators.
          </p>
        </div>

        {!profile && (
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 flex items-center justify-between gap-3">
            <p className="text-xs text-amber-200">
              Sign in and complete the Welcome Task to unlock Add Link and get 100 free coins.
            </p>
            <Link
              href="/auth"
              className="shrink-0 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
            >
              Sign In
            </Link>
          </div>
        )}

        {profile && !profile.welcome_task_completed && !isAdminEmail(profile.email) ? (
          <div className="rounded-2xl border-2 border-amber-500/40 bg-slate-900/90 p-6 text-center space-y-3 shadow-xl">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400">
              <Lock className="h-6 w-6" />
            </div>
            <h2 className="text-lg font-bold text-white">Add Link is Locked</h2>
            <p className="text-xs text-slate-300 max-w-sm mx-auto">
              Complete the mandatory 4-step <strong>Welcome Task</strong> on your
              Dashboard first to unlock <strong>100 free coins</strong> and start
              promoting your videos or channel.
            </p>
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400 transition"
            >
              Complete Welcome Task
            </Link>
          </div>
        ) : (
          <>

        {/* Type Selector */}
        <div className="grid grid-cols-2 gap-2 rounded-2xl border border-slate-800 bg-slate-900 p-1.5">
          <button
            type="button"
            onClick={() => {
              setType("video");
              setError(null);
            }}
            className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold transition ${
              type === "video"
                ? "bg-emerald-600 text-white shadow"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Video className="h-4 w-4" />
            <span>Video (Watch Time)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setType("channel");
              setError(null);
            }}
            className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold transition ${
              type === "channel"
                ? "bg-emerald-600 text-white shadow"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <UserPlus className="h-4 w-4" />
            <span>Channel (Subscribers)</span>
          </button>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="flex items-start gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-200">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
            <span>{success}</span>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-5"
        >
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              {type === "video" ? "Video Title" : "Channel Name / Pitch"}
            </label>
            <input
              type="text"
              required
              placeholder={
                type === "video"
                  ? "e.g. How to Grow a Tech Channel in Pakistan"
                  : "e.g. Daily Vlogs Lahore — Subscribe & Support!"
              }
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              {type === "video" ? "YouTube Video Link" : "YouTube Channel Link"}
            </label>
            <input
              type="url"
              required
              placeholder={
                type === "video"
                  ? "https://www.youtube.com/watch?v=... or https://youtu.be/..."
                  : "https://www.youtube.com/@YourHandle"
              }
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
            />

            {extractedVideoId && (
              <div className="mt-2.5 flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-950 p-2.5">
                <img
                  src={getYouTubeThumbnail(extractedVideoId)}
                  alt="Video thumbnail"
                  className="h-14 w-24 rounded-lg object-cover"
                />
                <div className="text-xs">
                  <p className="font-semibold text-emerald-400">Video Detected</p>
                  <p className="font-mono text-slate-400">ID: {extractedVideoId}</p>
                </div>
              </div>
            )}

            {extractedChannelId && (
              <div className="mt-2 flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                <span>Channel detected: {extractedChannelId}</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Coins per {type === "video" ? "View" : "Sub"} (5–500)
              </label>
              <input
                type="number"
                min={5}
                max={500}
                required
                value={coinsPerAction}
                onChange={(e) => setCoinsPerAction(Math.max(5, Number(e.target.value)))}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Target {type === "video" ? "Views" : "Subscribers"}
              </label>
              <input
                type="number"
                min={1}
                max={1000}
                required
                value={targetActions}
                onChange={(e) => setTargetActions(Math.max(1, Number(e.target.value)))}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950 px-4 py-3 text-xs">
            <span className="text-slate-400">Total Campaign Cost</span>
            <span className="flex items-center gap-1.5 text-sm font-bold text-amber-300">
              <Coins className="h-4 w-4 text-amber-400" />
              {totalCost} coins
            </span>
          </div>

          <button
            type="submit"
            disabled={submitting || !profile}
            className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-50 transition"
          >
            {submitting ? "Launching Campaign..." : "Launch Campaign"}
          </button>
        </form>

        {/* User's Campaigns */}
        {myCampaigns.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-white">Your Campaigns</h2>
            <div className="space-y-2.5">
              {myCampaigns.map((c) => {
                const pct = Math.min(
                  100,
                  Math.round((c.completed_actions / c.target_actions) * 100)
                );
                return (
                  <div
                    key={c.id}
                    className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="inline-block rounded-md bg-slate-800 px-2 py-0.5 text-[10px] font-semibold uppercase text-emerald-300">
                          {c.type === "video" ? "Watch Time" : "Subscribe & Like"}
                        </span>
                        <h3 className="mt-1 text-sm font-semibold text-white">
                          {c.title}
                        </h3>
                      </div>
                      <a
                        href={c.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-slate-400 hover:text-white"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span>
                        {c.completed_actions} / {c.target_actions} completed
                      </span>
                      <span className="text-amber-300 font-semibold">
                        {c.coins_per_action} coins/action
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full bg-emerald-500 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleToggleCampaign(c)}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:bg-white/10 transition"
                      >
                        {c.is_active ? (
                          <>
                            <Pause className="h-3 w-3" />
                            <span>Pause</span>
                          </>
                        ) : (
                          <>
                            <Play className="h-3 w-3" />
                            <span>Resume</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCancelCampaign(c)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-[11px] font-semibold text-rose-300 hover:bg-rose-500/20 transition"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>Cancel &amp; Refund</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
          </>
        )}
      </div>
    </AppShell>
  );
}
