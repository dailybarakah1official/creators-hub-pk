"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Coins,
  PlusCircle,
  Users,
  ShieldCheck,
  Gift,
  ArrowRight,
  Sparkles,
  TrendingUp,
  Zap,
  LayoutGrid,
  Award,
  ExternalLink,
  CheckCircle2,
  Lock,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { WelcomeTaskCard } from "@/components/WelcomeTaskCard";
import type { Campaign, CoinTransaction, Profile } from "@/lib/types";

export default function HomePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [transactions, setTransactions] = useState<CoinTransaction[]>([]);
  const [myCampaigns, setMyCampaigns] = useState<Campaign[]>([]);
  const [referralsCount, setReferralsCount] = useState(0);
  const [watchCount, setWatchCount] = useState(0);
  const [subscribeCount, setSubscribeCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [bonusMessage, setBonusMessage] = useState<string | null>(null);
  const [claimingBonus, setClaimingBonus] = useState(false);
  const [todayStr, setTodayStr] = useState("");

  useEffect(() => {
    setTodayStr(new Date().toISOString().slice(0, 10));
    async function load() {
      try {
        const res = await fetch("/api/auth/profile", { cache: "no-store" });
        const data = await res.json();
        setProfile(data.profile || null);
        setTransactions(data.transactions || []);
        setMyCampaigns(data.myCampaigns || []);
        setReferralsCount(data.referralsCount || 0);
        setWatchCount(data.stats?.watchCount || 0);
        setSubscribeCount(data.stats?.subscribeCount || 0);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const totalExchanges = watchCount + subscribeCount;
  const rank =
    referralsCount >= 5 ? "GOLD" : referralsCount >= 1 ? "SILVER" : "BRONZE";
  const nextRankTarget = referralsCount >= 5 ? 10 : referralsCount >= 1 ? 5 : 1;
  const rankPct = Math.min(100, Math.round((referralsCount / nextRankTarget) * 100));
  const checkedInToday = Boolean(todayStr && profile?.last_daily_checkin === todayStr);

  async function handleClaimDaily(action: "checkin" | "today_quest") {
    setBonusMessage(null);
    setClaimingBonus(true);
    try {
      const res = await fetch("/api/daily-bonus", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBonusMessage(data.error || "Could not claim bonus.");
        return;
      }
      if (data.profile) setProfile(data.profile);
      setBonusMessage(data.message);
    } finally {
      setClaimingBonus(false);
    }
  }

  return (
    <AppShell profile={profile} onProfileUpdate={setProfile}>
      <div className="space-y-6">
        {/* Mandatory Welcome Task (shown until completed) */}
        {profile && !profile.welcome_task_completed && (
          <WelcomeTaskCard
            onClaimed={(updatedProfile) => {
              setProfile(updatedProfile);
            }}
          />
        )}

        {profile ? (
          <>
            {/* Top Greeting Header (YTMonster-inspired) */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
                  <LayoutGrid className="h-6 w-6" />
                </div>
                <div>
                  <h1 className="text-2xl font-extrabold tracking-tight text-white">
                    Hi {profile.full_name}
                  </h1>
                  <p className="text-xs text-slate-400">
                    An overview of your coins, watch-time capacity, and creator campaigns.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {profile.membership_tier === "pro" && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 border border-amber-400/40 px-3 py-1 text-xs font-bold text-amber-300">
                    PRO VIP (6x)
                  </span>
                )}
                {profile.welcome_task_completed ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-3 py-1 text-xs font-semibold text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Verified Creator
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 border border-amber-500/30 px-3 py-1 text-xs font-semibold text-amber-300">
                    <Lock className="h-3.5 w-3.5" />
                    Complete Welcome Task
                  </span>
                )}
              </div>
            </div>

            {/* Daily Check-in & Today's Bonus Strip */}
            <div className="rounded-2xl border border-white/10 bg-slate-900/60 backdrop-blur-xl p-4 shadow-xl flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-300">
                  <Gift className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white">
                    Daily Check-in Streak: Day {profile.daily_streak || 0}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Check in daily for up to +50 coins, or watch 10 videos today for +50
                    bonus!
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={checkedInToday || claimingBonus}
                  onClick={() => handleClaimDaily("checkin")}
                  className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-45 transition"
                >
                  {checkedInToday ? "Checked In Today ✓" : "Claim Daily Check-in"}
                </button>
                <button
                  type="button"
                  disabled={claimingBonus}
                  onClick={() => handleClaimDaily("today_quest")}
                  className="rounded-xl border border-amber-400/40 bg-amber-500/15 px-3.5 py-2 text-xs font-semibold text-amber-300 hover:bg-amber-500/25 disabled:opacity-45 transition"
                >
                  Today&apos;s Quest (+50)
                </button>
              </div>
              {bonusMessage && (
                <p className="w-full text-xs text-emerald-300 pt-1">{bonusMessage}</p>
              )}
            </div>

            {/* 4-Column Activity Progress Strip */}
            <div className="rounded-2xl border border-white/10 bg-slate-900/60 backdrop-blur-xl p-5 shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-bold text-white">Your Creator Progress</h2>
                <Link
                  href="/earn"
                  className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition"
                >
                  Earn more →
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <div>
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="text-slate-300">
                      <strong className="text-white">Views</strong> {watchCount} of 20
                    </span>
                    <span className="rounded-md bg-white/5 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                      70%+ Watch
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all"
                      style={{ width: `${Math.min(100, (watchCount / 20) * 100)}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="text-slate-300">
                      <strong className="text-white">Subs</strong> {subscribeCount} of 10
                    </span>
                    <span className="rounded-md bg-white/5 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                      Verified
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all"
                      style={{ width: `${Math.min(100, (subscribeCount / 10) * 100)}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="text-slate-300">
                      <strong className="text-white">Referrals</strong> {referralsCount} of{" "}
                      {nextRankTarget}
                    </span>
                    <span className="rounded-md bg-white/5 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                      +50 / invite
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-amber-400 transition-all"
                      style={{ width: `${rankPct}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="text-slate-300">
                      <strong className="text-white">Campaigns</strong>{" "}
                      {myCampaigns.length} active
                    </span>
                    <span className="rounded-md bg-white/5 px-2 py-0.5 text-[11px] font-semibold text-teal-300">
                      Live
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-teal-400 transition-all"
                      style={{
                        width: `${Math.min(100, myCampaigns.length * 25)}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* 2-Column Bento Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left Main Column */}
              <div className="lg:col-span-8 space-y-5">
                {/* Balance Hero Card */}
                <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-slate-900/60 backdrop-blur-xl p-6 shadow-xl">
                  <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-emerald-500/15 blur-3xl" />
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    <Coins className="h-4 w-4 text-emerald-400" />
                    <span>Your Balance</span>
                  </div>
                  <div className="mt-2 flex items-baseline gap-2.5">
                    <span className="text-5xl font-black tracking-tight text-white">
                      {profile.coins}
                    </span>
                    <span className="text-sm font-medium text-slate-400">Coins</span>
                  </div>
                  <div className="mt-5 flex flex-wrap gap-3">
                    <Link
                      href="/earn"
                      className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:from-emerald-500 hover:to-teal-500 transition shadow-lg shadow-emerald-900/30"
                    >
                      <Zap className="h-4 w-4" />
                      <span>Earn Coins</span>
                    </Link>
                    <Link
                      href="/add"
                      className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10 transition"
                    >
                      <PlusCircle className="h-4 w-4" />
                      <span>New Campaign</span>
                    </Link>
                  </div>
                </div>

                {/* Active Campaigns Card */}
                <div className="rounded-2xl border border-white/10 bg-slate-900/60 backdrop-blur-xl p-6 shadow-xl space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-base font-bold text-white">Active Campaigns</h2>
                      <p className="text-xs text-slate-400">
                        Your submitted videos and channels
                      </p>
                    </div>
                    <Link
                      href="/add"
                      className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-white/10 transition"
                    >
                      + Add Link
                    </Link>
                  </div>

                  {myCampaigns.length === 0 ? (
                    <div className="rounded-xl border border-white/5 bg-slate-950/60 p-6 text-center space-y-2">
                      <p className="text-xs text-slate-400">
                        You haven&apos;t launched a campaign yet. Earn coins or complete
                        the Welcome Task to promote your YouTube channel!
                      </p>
                      <Link
                        href="/add"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:underline"
                      >
                        Launch your first campaign →
                      </Link>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {myCampaigns.map((c) => {
                        const pct = Math.min(
                          100,
                          Math.round((c.completed_actions / c.target_actions) * 100)
                        );
                        return (
                          <div
                            key={c.id}
                            className="rounded-xl border border-white/10 bg-slate-950/70 p-4 space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase text-emerald-300">
                                  {c.type}
                                </span>
                                <h3 className="truncate text-sm font-semibold text-white">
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
                              <span className="font-semibold text-amber-300">
                                {c.coins_per_action} coins/action
                              </span>
                            </div>
                            <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-emerald-500"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Recent Coin Activity */}
                {!loading && (
                  <div className="rounded-2xl border border-white/10 bg-slate-900/60 backdrop-blur-xl p-6 space-y-3.5 shadow-xl">
                    <div className="flex items-center justify-between">
                      <h2 className="text-base font-bold text-white flex items-center gap-2">
                        <TrendingUp className="h-4 w-4 text-amber-400" />
                        <span>Recent Coin Activity</span>
                      </h2>
                      <span className="text-[11px] text-slate-400">
                        Last {Math.min(6, transactions.length)} entries
                      </span>
                    </div>
                    {transactions.length === 0 ? (
                      <div className="rounded-xl border border-white/5 bg-slate-950/60 p-4 text-center text-xs text-slate-400">
                        <Gift className="mx-auto mb-1.5 h-5 w-5 text-slate-500" />
                        No coin transactions yet.
                      </div>
                    ) : (
                      <ul className="space-y-2">
                        {transactions.slice(0, 6).map((tx) => (
                          <li
                            key={tx.id}
                            className="flex items-center justify-between gap-3 rounded-xl border border-white/5 bg-slate-950/60 px-4 py-2.5 text-xs"
                          >
                            <span className="text-slate-200 truncate">
                              {tx.description}
                            </span>
                            <span
                              className={`shrink-0 rounded-lg px-2 py-0.5 font-bold ${
                                tx.amount >= 0
                                  ? "bg-emerald-500/15 text-emerald-300"
                                  : "bg-rose-500/15 text-rose-300"
                              }`}
                            >
                              {tx.amount >= 0 ? `+${tx.amount}` : tx.amount}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>

              {/* Right Stats & Capacity Column */}
              <div className="lg:col-span-4 space-y-5">
                {/* Your Stats Card */}
                <div className="rounded-2xl border border-white/10 bg-slate-900/60 backdrop-blur-xl p-6 shadow-xl space-y-4">
                  <h2 className="text-base font-bold text-white">Your Stats</h2>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400">Rank</span>
                      <span className="inline-flex items-center gap-1 rounded-md bg-gradient-to-r from-slate-700 to-slate-600 px-2.5 py-1 text-[11px] font-bold text-white">
                        <Award className="h-3.5 w-3.5 text-amber-300" />
                        {rank}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-500"
                        style={{ width: `${rankPct}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-slate-400 text-right">
                      {Math.max(0, nextRankTarget - referralsCount)} referral(s) to next rank
                    </p>
                  </div>

                  <div className="divide-y divide-white/10 text-xs">
                    <div className="flex items-center justify-between py-2.5">
                      <span className="text-slate-400">Membership</span>
                      <span className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 font-semibold text-white">
                        Free Creator
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-2.5">
                      <span className="text-slate-400">Total Exchanges</span>
                      <span className="font-bold text-white">{totalExchanges}</span>
                    </div>
                    <div className="flex items-center justify-between py-2.5">
                      <span className="text-slate-400">Active Referrals</span>
                      <span className="font-bold text-emerald-300">{referralsCount}</span>
                    </div>
                    <div className="flex items-center justify-between py-2.5">
                      <span className="text-slate-400">Invite Code</span>
                      <span className="font-mono font-semibold text-amber-300">
                        {profile.referral_code}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Your Capacity & Anti-Cheat Card */}
                <div className="rounded-2xl border border-white/10 bg-slate-900/60 backdrop-blur-xl p-6 shadow-xl space-y-4">
                  <div>
                    <h2 className="text-base font-bold text-white">Your Capacity</h2>
                    <p className="text-xs text-slate-400">What you can use right now</p>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div className="flex items-center justify-between rounded-xl border border-white/5 bg-slate-950/60 p-3">
                      <div className="flex items-center gap-2 text-slate-300">
                        <Zap className="h-4 w-4 text-emerald-400" />
                        <span>Auto-Watch Mode</span>
                      </div>
                      <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 font-semibold text-emerald-300">
                        Ready
                      </span>
                    </div>

                    <div className="flex items-center justify-between rounded-xl border border-white/5 bg-slate-950/60 p-3">
                      <div className="flex items-center gap-2 text-slate-300">
                        <ShieldCheck className="h-4 w-4 text-teal-400" />
                        <span>3-Day IP Guard</span>
                      </div>
                      <span className="rounded-md bg-teal-500/15 px-2 py-0.5 font-semibold text-teal-300">
                        Active
                      </span>
                    </div>

                    <div className="flex items-center justify-between rounded-xl border border-white/5 bg-slate-950/60 p-3">
                      <div className="flex items-center gap-2 text-slate-300">
                        <Users className="h-4 w-4 text-amber-400" />
                        <span>Referral Bonus</span>
                      </div>
                      <span className="rounded-md bg-amber-500/15 px-2 py-0.5 font-semibold text-amber-300">
                        +50 Coins
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : (
          /* Logged-out Landing Hero */
          <div className="space-y-6">
            <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-br from-emerald-950/75 via-slate-900/90 to-slate-950/95 backdrop-blur-2xl p-7 sm:p-10 shadow-2xl space-y-5">
              <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-emerald-500/20 blur-3xl" />
              <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-3 py-1 text-xs font-semibold text-emerald-300">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Pakistan&apos;s #1 YouTube Creator Network</span>
              </div>
              <div className="space-y-2.5 max-w-2xl">
                <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight">
                  Grow Your YouTube Channel with{" "}
                  <span className="bg-gradient-to-r from-emerald-400 to-amber-300 bg-clip-text text-transparent">
                    Real Watch Time
                  </span>
                </h1>
                <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                  Join <strong className="text-white">Creators Hub PK</strong> with Google
                  or WhatsApp. Complete the quick Welcome Task to unlock{" "}
                  <strong className="text-amber-300">100 free coins</strong>, use
                  Hands-Free Auto-Watch, and grow faster together.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  href="/auth"
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-6 py-3 text-sm font-bold text-white hover:from-emerald-400 hover:to-teal-500 transition shadow-lg shadow-emerald-900/40"
                >
                  <span>Join Free &amp; Unlock 100 Coins</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/earn"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-6 py-3 text-sm font-semibold text-slate-200 hover:bg-white/10 transition"
                >
                  <span>Explore Campaigns</span>
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
