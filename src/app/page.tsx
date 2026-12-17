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

  return (
    <AppShell profile={profile} onProfileUpdate={setProfile}>
      <div className="space-y-5">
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
          <div className="rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-950/80 via-slate-900 to-slate-950 p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-emerald-300 font-medium">
                  Assalam-o-Alaikum, {profile.full_name}
                </p>
                <h1 className="mt-0.5 text-xl font-bold text-white">
                  {profile.channel_name || "Pakistani YouTube Creator"}
                </h1>
              </div>
              <div className="rounded-2xl border border-amber-500/30 bg-amber-500/15 px-3.5 py-2 text-right">
                <p className="text-[10px] uppercase tracking-wider text-amber-300">
                  Coin Balance
                </p>
                <p className="flex items-center justify-end gap-1 text-xl font-extrabold text-amber-300">
                  <Coins className="h-5 w-5 text-amber-400" />
                  {profile.coins}
                </p>
              </div>
            </div>
            <p className="mt-2 text-xs text-slate-400">
              WhatsApp: <span className="text-slate-200">{profile.whatsapp_number}</span>{" "}
              • Invite Code:{" "}
              <span className="font-mono text-emerald-300">{profile.referral_code}</span>
            </p>
          </div>
        ) : (
          <div className="rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-950/80 via-slate-900 to-slate-950 p-6 shadow-xl space-y-4">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-3 py-1 text-xs font-semibold text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Pakistani YouTube Creators Community</span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-white">
              Grow Your Channel with Real Watch Time &amp; Subscribers
            </h1>
            <p className="text-sm text-slate-300">
              Join <strong className="text-white">Creators Hub</strong> with your WhatsApp
              number &amp; Email. Get{" "}
              <strong className="text-amber-300">100 starting coins</strong> free, watch
              70%+ of fellow creators&apos; videos, and exchange real engagement.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <Link
                href="/auth"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-500 transition"
              >
                <span>Join Free (100 Coins)</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/earn"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm font-semibold text-slate-200 hover:bg-slate-800 transition"
              >
                <span>Browse Campaigns</span>
              </Link>
            </div>
          </div>
        )}

        {/* Quick Actions Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Link
            href="/earn"
            className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 hover:border-emerald-500/40 transition"
          >
            <PlaySquare className="h-6 w-6 text-emerald-400" />
            <h2 className="mt-2.5 text-sm font-bold text-white">Earn Coins</h2>
            <p className="mt-1 text-xs text-slate-400">
              Watch 70%+ of videos or subscribe &amp; like channels.
            </p>
          </Link>

          <Link
            href="/add"
            className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 hover:border-emerald-500/40 transition"
          >
            <PlusCircle className="h-6 w-6 text-amber-400" />
            <h2 className="mt-2.5 text-sm font-bold text-white">Add Video / Channel</h2>
            <p className="mt-1 text-xs text-slate-400">
              Submit your YouTube link &amp; set coins per view or sub.
            </p>
          </Link>

          <Link
            href="/referrals"
            className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 hover:border-emerald-500/40 transition"
          >
            <Users className="h-6 w-6 text-teal-400" />
            <h2 className="mt-2.5 text-sm font-bold text-white">Invite &amp; Earn +50</h2>
            <p className="mt-1 text-xs text-slate-400">
              Share your unique invite link for 50 bonus coins per creator.
            </p>
          </Link>
        </div>

        {/* Anti-Cheat & Community Rules */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-400">
            <ShieldCheck className="h-4 w-4" />
            <span>Fair Play &amp; Anti-Cheat Protection</span>
          </div>
          <ul className="space-y-1.5 text-xs text-slate-300">
            <li>• 70% actual watch-time verified via YouTube IFrame Player API.</li>
            <li>• 3-day IP-address cooldown prevents duplicate views on the same video.</li>
            <li>• 100 starting coins for every new creator + 50 coins per referral.</li>
          </ul>
        </div>

        {/* Recent Coin Ledger */}
        {!loading && profile && (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-3">
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <Gift className="h-4 w-4 text-amber-400" />
              <span>Recent Coin Activity</span>
            </h2>
            {transactions.length === 0 ? (
              <p className="text-xs text-slate-400">No coin transactions yet.</p>
            ) : (
              <ul className="space-y-2">
                {transactions.slice(0, 8).map((tx) => (
                  <li
                    key={tx.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-800/80 bg-slate-950/70 px-3.5 py-2.5 text-xs"
                  >
                    <span className="text-slate-300 truncate">{tx.description}</span>
                    <span
                      className={`shrink-0 font-semibold ${
                        tx.amount >= 0 ? "text-emerald-400" : "text-rose-400"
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
