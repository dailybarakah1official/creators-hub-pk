"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Copy, Check, Share2, Users, Coins, Gift, Sparkles } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import type { CoinTransaction, Profile } from "@/lib/types";

export default function ReferralsPage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [referralsCount, setReferralsCount] = useState(0);
  const [transactions, setTransactions] = useState<CoinTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    setOrigin(window.location.origin);
    async function load() {
      try {
        const res = await fetch("/api/auth/profile", { cache: "no-store" });
        const data = await res.json();
        setProfile(data.profile || null);
        setReferralsCount(data.referralsCount || 0);
        setTransactions(
          (data.transactions || []).filter(
            (t: CoinTransaction) => t.type === "referral_bonus"
          )
        );
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const inviteUrl = profile
    ? `${origin}/auth?ref=${profile.referral_code}`
    : "";

  async function handleCopy() {
    if (!inviteUrl) return;
    await navigator.clipboard.writeText(inviteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handleWhatsAppShare() {
    if (!inviteUrl) return;
    const text = `Salam! Join Creators Hub — Pakistan's YouTube Creators Watch-Time & Subscriber Exchange. Sign up with my invite link to get 100 FREE coins: ${inviteUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  }

  return (
    <AppShell profile={profile}>
      <div className="space-y-5">
        <div className="rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-950/70 via-slate-900 to-slate-950 p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-400">
            <Gift className="h-4 w-4" />
            <span>Referral Program</span>
          </div>
          <h1 className="mt-1.5 text-2xl font-bold text-white">
            Invite YouTubers, Earn 50 Coins Each
          </h1>
          <p className="mt-1 text-sm text-slate-300">
            Share your unique invite link with Pakistani creators. When they sign up, they
            start with <strong className="text-amber-300">100 coins</strong> and you
            instantly receive <strong className="text-emerald-300">50 bonus coins</strong>!
          </p>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center text-sm text-slate-400">
            Loading your referral dashboard...
          </div>
        ) : !profile ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 text-center space-y-3">
            <p className="text-sm text-slate-300">
              Sign in or create your Creators Hub account to get your unique referral link.
            </p>
            <Link
              href="/auth"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 transition"
            >
              Join &amp; Get 100 Coins
            </Link>
          </div>
        ) : (
          <>
            {/* Stats */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <Users className="h-4 w-4 text-emerald-400" />
                  <span>Invited Creators</span>
                </div>
                <p className="mt-2 text-2xl font-bold text-white">{referralsCount}</p>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <Coins className="h-4 w-4 text-amber-400" />
                  <span>Bonus Earned</span>
                </div>
                <p className="mt-2 text-2xl font-bold text-amber-300">
                  {referralsCount * 50}
                </p>
              </div>
            </div>

            {/* Unique Invite Link Box */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Your Unique Invite Link
                </span>
                <span className="rounded-md bg-slate-800 px-2 py-0.5 text-xs font-mono text-emerald-300">
                  Code: {profile.referral_code}
                </span>
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950 p-2.5">
                <input
                  type="text"
                  readOnly
                  value={inviteUrl}
                  className="w-full bg-transparent text-xs font-mono text-slate-200 focus:outline-none"
                />
                <button
                  onClick={handleCopy}
                  className="flex shrink-0 items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700 transition"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>

              <button
                onClick={handleWhatsAppShare}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white hover:bg-emerald-500 transition"
              >
                <Share2 className="h-4 w-4" />
                <span>Share Invite Link on WhatsApp</span>
              </button>
            </div>

            {/* Referral History */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-3">
              <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-400" />
                <span>Recent Referral Bonuses</span>
              </h2>
              {transactions.length === 0 ? (
                <p className="text-xs text-slate-400">
                  No referral bonuses yet. Share your link in Pakistani YouTuber WhatsApp
                  groups to start earning 50 coins per signup!
                </p>
              ) : (
                <ul className="space-y-2">
                  {transactions.map((tx) => (
                    <li
                      key={tx.id}
                      className="flex items-center justify-between rounded-xl border border-slate-800/80 bg-slate-950/70 px-3.5 py-2.5 text-xs"
                    >
                      <span className="text-slate-300">{tx.description}</span>
                      <span className="font-semibold text-emerald-400">+{tx.amount}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
