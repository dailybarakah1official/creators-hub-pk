"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Coins,
  PlaySquare,
  PlusCircle,
  Users,
  ShieldCheck,
  Gift,
  ArrowRight,
  Sparkles,
  ArrowUpRight,
  TrendingUp,
  Lock,
  CheckCircle2,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { WelcomeTaskCard } from "@/components/WelcomeTaskCard";
import type { CoinTransaction, Profile } from "@/lib/types";

export default function HomePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [transactions, setTransactions] = useState<CoinTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/auth/profile", { cache: "no-store" });
        const data = await res.json();
        setProfile(data.profile || null);
        setTransactions(data.transactions || []);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const initial = (profile?.full_name || "C").charAt(0).toUpperCase();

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

        {/* Hero / Wallet Card */}
        {profile ? (
          <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-br from-emerald-950/70 via-slate-900/90 to-slate-950/95 backdrop-blur-2xl p-6 shadow-2xl">
            <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-emerald-500/20 blur-3xl" />
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 text-lg font-extrabold text-slate-950 shadow-lg shadow-emerald-900/40">
                  {initial}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-emerald-300">
                      Assalam-o-Alaikum, {profile.full_name}
                    </span>
                    {profile.welcome_task_completed ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" />
                        Verified
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 border border-amber-400/30 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                        <Lock className="h-3 w-3" />
                        Task Pending
                      </span>
                    )}
                  </div>
                  <h1 className="mt-0.5 text-xl font-extrabold tracking-tight text-white">
                    {profile.channel_name || "Pakistani YouTube Creator"}
                  </h1>
                </div>
              </div>

              <div className="rounded-2xl border border-amber-400/30 bg-gradient-to-br from-amber-500/20 to-amber-600/10 px-4 py-2.5 text-right shadow-inner">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                  Wallet Balance
                </p>
                <p className="flex items-center justify-end gap-1.5 text-2xl font-black text-amber-300">
                  <Coins className="h-5 w-5 text-amber-400" />
                  {profile.coins}
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3.5 text-xs text-slate-400">
              {profile.whatsapp_number && (
                <span className="rounded-lg bg-white/5 px-2.5 py-1 text-slate-200 border border-white/10">
                  WhatsApp: {profile.whatsapp_number}
                </span>
              )}
              <span className="rounded-lg bg-emerald-500/10 px-2.5 py-1 font-mono text-emerald-300 border border-emerald-500/20">
                Invite Code: {profile.referral_code}
              </span>
            </div>
          </div>
        ) : (
          <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-br from-emerald-950/75 via-slate-900/90 to-slate-950/95 backdrop-blur-2xl p-6 sm:p-7 shadow-2xl space-y-5">
            <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-emerald-500/20 blur-3xl" />
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-3 py-1 text-xs font-semibold text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Pakistan&apos;s #1 YouTube Creator Network</span>
            </div>
            <div className="space-y-2">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-tight">
                Grow Your YouTube Channel with{" "}
                <span className="bg-gradient-to-r from-emerald-400 to-amber-300 bg-clip-text text-transparent">
                  Real Watch Time
                </span>
              </h1>
              <p className="text-sm text-slate-300 max-w-xl leading-relaxed">
                Join <strong className="text-white">Creators Hub PK</strong> with Google or
                WhatsApp. Complete the quick Welcome Task to unlock{" "}
                <strong className="text-amber-300">100 free coins</strong>, use Hands-Free
                Auto-Watch, and grow faster together.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/auth"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-5 py-3 text-sm font-bold text-white hover:from-emerald-400 hover:to-teal-500 transition shadow-lg shadow-emerald-900/40"
              >
                <span>Join Free &amp; Unlock 100 Coins</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/earn"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-slate-200 hover:bg-white/10 transition"
              >
                <span>Explore Campaigns</span>
              </Link>
            </div>
          </div>
        )}

        {/* Quick Actions Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <Link
            href="/earn"
            className="group relative overflow-hidden rounded-2xl border border-white/10 bg-slate-900/60 backdrop-blur-xl p-5 hover:-translate-y-0.5 hover:border-emerald-400/40 transition duration-200 shadow-lg"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
                <PlaySquare className="h-5 w-5" />
              </div>
              <ArrowUpRight className="h-4 w-4 text-slate-500 group-hover:text-emerald-400 transition" />
            </div>
            <h2 className="mt-3.5 text-sm font-bold text-white">Earn Coins</h2>
            <p className="mt-1 text-xs text-slate-400 leading-relaxed">
              Hands-Free Auto-Watch (70%+) or Subscribe &amp; Like channels.
            </p>
          </Link>

          <Link
            href="/add"
            className="group relative overflow-hidden rounded-2xl border border-white/10 bg-slate-900/60 backdrop-blur-xl p-5 hover:-translate-y-0.5 hover:border-amber-400/40 transition duration-200 shadow-lg"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400">
                <PlusCircle className="h-5 w-5" />
              </div>
              <ArrowUpRight className="h-4 w-4 text-slate-500 group-hover:text-amber-400 transition" />
            </div>
            <h2 className="mt-3.5 text-sm font-bold text-white">Add Video / Channel</h2>
            <p className="mt-1 text-xs text-slate-400 leading-relaxed">
              Promote your YouTube link &amp; set coins per view or sub.
            </p>
          </Link>

          <Link
            href="/referrals"
            className="group relative overflow-hidden rounded-2xl border border-white/10 bg-slate-900/60 backdrop-blur-xl p-5 hover:-translate-y-0.5 hover:border-teal-400/40 transition duration-200 shadow-lg"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-500/15 border border-teal-500/30 text-teal-400">
                <Users className="h-5 w-5" />
              </div>
              <ArrowUpRight className="h-4 w-4 text-slate-500 group-hover:text-teal-400 transition" />
            </div>
            <h2 className="mt-3.5 text-sm font-bold text-white">Invite &amp; Earn +50</h2>
            <p className="mt-1 text-xs text-slate-400 leading-relaxed">
              Share your unique invite link for 50 bonus coins per creator.
            </p>
          </Link>
        </div>

        {/* Anti-Cheat & Community Rules */}
        <div className="rounded-2xl border border-white/10 bg-slate-900/50 backdrop-blur-xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-400">
            <ShieldCheck className="h-4 w-4" />
            <span>Fair Play &amp; Anti-Cheat Protection</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs text-slate-300">
            <div className="rounded-xl border border-white/5 bg-white/[0.03] p-3">
              <p className="font-semibold text-white">70% Watch Verified</p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Real seconds tracked via YouTube IFrame Player API.
              </p>
            </div>
            <div className="rounded-xl border border-white/5 bg-white/[0.03] p-3">
              <p className="font-semibold text-white">3-Day IP Cooldown</p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Same IP cannot earn twice on the same video within 3 days.
              </p>
            </div>
            <div className="rounded-xl border border-white/5 bg-white/[0.03] p-3">
              <p className="font-semibold text-white">Hands-Free Queue</p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Auto-Watch plays eligible videos and claims coins automatically.
              </p>
            </div>
          </div>
        </div>

        {/* Recent Coin Ledger */}
        {!loading && profile && (
          <div className="rounded-3xl border border-white/10 bg-slate-900/60 backdrop-blur-xl p-5 space-y-3.5 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-amber-400" />
                <span>Recent Coin Activity</span>
              </h2>
              <span className="text-[11px] text-slate-400">Last {Math.min(8, transactions.length)} entries</span>
            </div>
            {transactions.length === 0 ? (
              <div className="rounded-2xl border border-white/5 bg-slate-950/60 p-4 text-center text-xs text-slate-400">
                <Gift className="mx-auto mb-1.5 h-5 w-5 text-slate-500" />
                No coin transactions yet. Complete the Welcome Task or watch videos to earn!
              </div>
            ) : (
              <ul className="space-y-2">
                {transactions.slice(0, 8).map((tx) => (
                  <li
                    key={tx.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-white/5 bg-slate-950/60 px-4 py-3 text-xs"
                  >
                    <span className="text-slate-200 truncate">{tx.description}</span>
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
    </AppShell>
  );
}
