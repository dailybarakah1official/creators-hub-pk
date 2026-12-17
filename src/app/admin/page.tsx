"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ShieldAlert,
  ShieldCheck,
  Users,
  Activity,
  Save,
  Tv,
  Video,
  Coins,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Clock,
  ThumbsUp,
  UserPlus,
  MessageSquare,
  ShoppingBag,
  Ban,
  Crown,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import type { Campaign, Profile, StoreOrder } from "@/lib/types";

export default function AdminPage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);

  const [totalUsers, setTotalUsers] = useState(0);
  const [activeNowCount, setActiveNowCount] = useState(0);
  const [activeTodayCount, setActiveTodayCount] = useState(0);
  const [activeCampaigns, setActiveCampaigns] = useState(0);
  const [totalCoinsClaimed, setTotalCoinsClaimed] = useState(0);
  const [activeCampaignsList, setActiveCampaignsList] = useState<Campaign[]>([]);
  const [usersList, setUsersList] = useState<Profile[]>([]);
  const [ordersList, setOrdersList] = useState<StoreOrder[]>([]);

  const [welcomeChannelUrl, setWelcomeChannelUrl] = useState("");
  const [welcomeVideoUrl, setWelcomeVideoUrl] = useState("");
  const [welcomeBonusCoins, setWelcomeBonusCoins] = useState(100);
  const [minViewCoins, setMinViewCoins] = useState(2);
  const [viewCoinsPer20s, setViewCoinsPer20s] = useState(10);
  const [likeCoins, setLikeCoins] = useState(100);
  const [subscribeCoins, setSubscribeCoins] = useState(200);
  const [commentCoins, setCommentCoins] = useState(100);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const [res, usersRes, ordersRes] = await Promise.all([
          fetch("/api/admin/settings", { cache: "no-store" }),
          fetch("/api/admin/users", { cache: "no-store" }),
          fetch("/api/admin/orders", { cache: "no-store" }),
        ]);
        if (res.status === 401 || res.status === 403) {
          setForbidden(true);
          return;
        }
        const data = await res.json();
        const usersData = await usersRes.json().catch(() => ({ users: [] }));
        const ordersData = await ordersRes.json().catch(() => ({ orders: [] }));
        if (!res.ok) {
          setError(data.error || "Failed to load admin settings.");
          return;
        }
        setUsersList(usersData.users || []);
        setOrdersList(ordersData.orders || []);
        setTotalUsers(data.stats?.totalUsers ?? 0);
        setActiveNowCount(data.stats?.activeNowCount ?? 0);
        setActiveTodayCount(data.stats?.activeTodayCount ?? 0);
        setActiveCampaigns(data.stats?.activeCampaigns ?? 0);
        setTotalCoinsClaimed(data.stats?.totalCoinsClaimed ?? 0);
        setActiveCampaignsList(data.activeCampaignsList || []);

        const s = data.settings || {};
        setWelcomeChannelUrl(s.welcome_channel_url || "");
        setWelcomeVideoUrl(s.welcome_video_url || "");
        setWelcomeBonusCoins(s.welcome_bonus_coins ?? 100);
        setMinViewCoins(s.min_view_coins ?? 2);
        setViewCoinsPer20s(s.view_coins_per_20s ?? 10);
        setLikeCoins(s.like_coins ?? 100);
        setSubscribeCoins(s.subscribe_coins ?? 200);
        setCommentCoins(s.comment_coins ?? 100);
      } catch {
        setError("Network error while loading admin panel.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSaving(true);

    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          welcomeChannelUrl,
          welcomeVideoUrl,
          welcomeBonusCoins,
          minViewCoins,
          viewCoinsPer20s,
          likeCoins,
          subscribeCoins,
          commentCoins,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not save settings.");
        return;
      }
      setSuccess(data.message || "Settings updated successfully!");
    } catch {
      setError("Network error while saving settings.");
    } finally {
      setSaving(false);
    }
  }

  async function handleUserAction(
    userId: string,
    action: "toggle_ban" | "toggle_pro" | "send_coins",
    amount?: number
  ) {
    setError(null);
    setSuccess(null);
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, action, amount }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "User action failed.");
      return;
    }
    setSuccess(data.message);
    setUsersList((prev) => prev.map((u) => (u.id === userId ? data.user : u)));
  }

  async function handleOrderDecision(orderId: string, decision: "approve" | "reject") {
    setError(null);
    setSuccess(null);
    const res = await fetch("/api/admin/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, decision }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Order action failed.");
      return;
    }
    setSuccess(data.message);
    setOrdersList((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: data.order.status } : o))
    );
  }

  return (
    <AppShell profile={profile} onProfileUpdate={setProfile}>
      <div className="space-y-5">
        {loading ? (
          <div className="rounded-2xl border border-white/10 bg-slate-900/60 backdrop-blur-xl p-8 text-center text-sm text-slate-400">
            Verifying admin access...
          </div>
        ) : forbidden ? (
          <div className="rounded-3xl border border-rose-500/30 bg-slate-900/70 backdrop-blur-xl p-8 text-center space-y-4 shadow-2xl">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-400">
              <ShieldAlert className="h-7 w-7" />
            </div>
            <h1 className="text-xl font-bold text-white">Access Denied</h1>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              This secret admin panel is restricted to the authorized Creators Hub PK
              administrator account only.
            </p>
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-xl bg-white/10 border border-white/15 px-5 py-2.5 text-xs font-semibold text-white hover:bg-white/15 transition"
            >
              Return to Dashboard
            </Link>
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="rounded-3xl border border-emerald-500/25 bg-gradient-to-br from-emerald-950/60 via-slate-900/80 to-slate-950/90 backdrop-blur-xl p-5 shadow-2xl">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Secret Admin Panel</span>
              </div>
              <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-white">
                Creators Hub PK Control Center
              </h1>
              <p className="mt-1 text-xs text-slate-300">
                Monitor active/logged-in users, update Welcome Task links, and configure
                minimum coin rates for Views, Likes, Subscribers &amp; Comments.
              </p>
            </div>

            {/* Live User & Platform Stats */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="rounded-2xl border border-white/10 bg-slate-900/60 backdrop-blur-xl p-4 shadow-lg">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <Users className="h-4 w-4 text-emerald-400" />
                  <span>Total Users</span>
                </div>
                <p className="mt-2 text-2xl font-extrabold text-white">{totalUsers}</p>
              </div>

              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/30 backdrop-blur-xl p-4 shadow-lg">
                <div className="flex items-center gap-2 text-xs text-emerald-300">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>Active Now (15m)</span>
                </div>
                <p className="mt-2 text-2xl font-extrabold text-emerald-300">
                  {activeNowCount}
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-slate-900/60 backdrop-blur-xl p-4 shadow-lg">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <Clock className="h-4 w-4 text-teal-400" />
                  <span>Logged In (24h)</span>
                </div>
                <p className="mt-2 text-2xl font-extrabold text-teal-300">
                  {activeTodayCount}
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-slate-900/60 backdrop-blur-xl p-4 shadow-lg">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <Coins className="h-4 w-4 text-amber-400" />
                  <span>Coins Claimed</span>
                </div>
                <p className="mt-2 text-2xl font-extrabold text-amber-300">
                  {totalCoinsClaimed}
                </p>
              </div>

              <div className="col-span-2 lg:col-span-1 rounded-2xl border border-white/10 bg-slate-900/60 backdrop-blur-xl p-4 shadow-lg">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <Activity className="h-4 w-4 text-emerald-400" />
                  <span>Active Campaigns</span>
                </div>
                <p className="mt-2 text-2xl font-extrabold text-white">
                  {activeCampaigns}
                </p>
              </div>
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

            {/* Settings Form */}
            <form
              onSubmit={handleSave}
              className="rounded-3xl border border-white/10 bg-slate-900/60 backdrop-blur-xl p-6 space-y-6 shadow-2xl"
            >
              <div className="space-y-4">
                <h2 className="text-sm font-bold text-white">
                  1. Welcome Task Configuration
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      Welcome Channel URL
                    </label>
                    <div className="relative">
                      <Tv className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
                      <input
                        type="url"
                        required
                        value={welcomeChannelUrl}
                        onChange={(e) => setWelcomeChannelUrl(e.target.value)}
                        className="w-full rounded-xl border border-white/10 bg-slate-950/80 py-2.5 pl-9 pr-3 text-sm text-white focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      Welcome Video URL
                    </label>
                    <div className="relative">
                      <Video className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
                      <input
                        type="url"
                        required
                        value={welcomeVideoUrl}
                        onChange={(e) => setWelcomeVideoUrl(e.target.value)}
                        className="w-full rounded-xl border border-white/10 bg-slate-950/80 py-2.5 pl-9 pr-3 text-sm text-white focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="max-w-xs">
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Welcome Bonus Coins (Default: 100)
                  </label>
                  <div className="relative">
                    <Coins className="absolute left-3 top-3 h-4 w-4 text-amber-400" />
                    <input
                      type="number"
                      min={0}
                      max={10000}
                      required
                      value={welcomeBonusCoins}
                      onChange={(e) =>
                        setWelcomeBonusCoins(Math.max(0, Number(e.target.value)))
                      }
                      className="w-full rounded-xl border border-white/10 bg-slate-950/80 py-2.5 pl-9 pr-3 text-sm text-white focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-white/10 pt-5 space-y-4">
                <div>
                  <h2 className="text-sm font-bold text-white">
                    2. Task Coin Rates (Editable Anytime)
                  </h2>
                  <p className="text-xs text-slate-400">
                    Set minimum coins per task and time-based view coin calculation.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      Min View Coins (Default: 2)
                    </label>
                    <div className="relative">
                      <Video className="absolute left-3 top-3 h-4 w-4 text-emerald-400" />
                      <input
                        type="number"
                        min={1}
                        max={1000}
                        required
                        value={minViewCoins}
                        onChange={(e) =>
                          setMinViewCoins(Math.max(1, Number(e.target.value)))
                        }
                        className="w-full rounded-xl border border-white/10 bg-slate-950/80 py-2.5 pl-9 pr-3 text-sm text-white focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      Coins per 20 Sec View (Default: 10)
                    </label>
                    <div className="relative">
                      <Clock className="absolute left-3 top-3 h-4 w-4 text-emerald-400" />
                      <input
                        type="number"
                        min={1}
                        max={1000}
                        required
                        value={viewCoinsPer20s}
                        onChange={(e) =>
                          setViewCoinsPer20s(Math.max(1, Number(e.target.value)))
                        }
                        className="w-full rounded-xl border border-white/10 bg-slate-950/80 py-2.5 pl-9 pr-3 text-sm text-white focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      1 Like Coins (Default: 100)
                    </label>
                    <div className="relative">
                      <ThumbsUp className="absolute left-3 top-3 h-4 w-4 text-amber-400" />
                      <input
                        type="number"
                        min={1}
                        max={5000}
                        required
                        value={likeCoins}
                        onChange={(e) =>
                          setLikeCoins(Math.max(1, Number(e.target.value)))
                        }
                        className="w-full rounded-xl border border-white/10 bg-slate-950/80 py-2.5 pl-9 pr-3 text-sm text-white focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      1 Subscriber Coins (Default: 200)
                    </label>
                    <div className="relative">
                      <UserPlus className="absolute left-3 top-3 h-4 w-4 text-teal-400" />
                      <input
                        type="number"
                        min={1}
                        max={5000}
                        required
                        value={subscribeCoins}
                        onChange={(e) =>
                          setSubscribeCoins(Math.max(1, Number(e.target.value)))
                        }
                        className="w-full rounded-xl border border-white/10 bg-slate-950/80 py-2.5 pl-9 pr-3 text-sm text-white focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      1 Comment Coins (Default: 100)
                    </label>
                    <div className="relative">
                      <MessageSquare className="absolute left-3 top-3 h-4 w-4 text-amber-400" />
                      <input
                        type="number"
                        min={1}
                        max={5000}
                        required
                        value={commentCoins}
                        onChange={(e) =>
                          setCommentCoins(Math.max(1, Number(e.target.value)))
                        }
                        className="w-full rounded-xl border border-white/10 bg-slate-950/80 py-2.5 pl-9 pr-3 text-sm text-white focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 py-3 text-sm font-semibold text-white hover:from-emerald-500 hover:to-teal-500 disabled:opacity-50 transition shadow-lg shadow-emerald-900/30"
              >
                <Save className="h-4 w-4" />
                <span>{saving ? "Saving Settings..." : "Save Settings"}</span>
              </button>
            </form>

            {/* Store Orders Approvals */}
            <div className="rounded-3xl border border-white/10 bg-slate-900/60 backdrop-blur-xl p-5 space-y-3 shadow-2xl">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <ShoppingBag className="h-4 w-4 text-amber-400" />
                <span>Store Orders ({ordersList.length})</span>
              </h2>
              {ordersList.length === 0 ? (
                <p className="text-xs text-slate-400">No store orders yet.</p>
              ) : (
                <div className="space-y-2">
                  {ordersList.map((o) => (
                    <div
                      key={o.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-slate-950/70 p-3.5 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-white">
                          {o.package_name} ({o.coins_amount} coins)
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {o.user_email} • {o.payment_method} • TID:{" "}
                          <strong className="text-slate-200">{o.trx_id}</strong> • Rs.{" "}
                          {o.amount_pkr}
                        </p>
                      </div>
                      {o.status === "pending" ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleOrderDecision(o.id, "approve")}
                            className="rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-500"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOrderDecision(o.id, "reject")}
                            className="rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-1.5 font-semibold text-rose-300 hover:bg-rose-500/25"
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="rounded-lg bg-white/5 px-2.5 py-1 uppercase font-bold text-slate-300">
                          {o.status}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* User Management & Ban System */}
            <div className="rounded-3xl border border-white/10 bg-slate-900/60 backdrop-blur-xl p-5 space-y-3 shadow-2xl">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Users className="h-4 w-4 text-emerald-400" />
                <span>Registered Users Control ({usersList.length})</span>
              </h2>
              <div className="space-y-2">
                {usersList.map((u) => (
                  <div
                    key={u.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-slate-950/70 p-3.5 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-white truncate">{u.full_name}</p>
                        {u.membership_tier === "pro" && (
                          <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                            PRO
                          </span>
                        )}
                        {u.is_banned && (
                          <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-bold text-rose-300">
                            BANNED
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 truncate">
                        {u.email} • {u.coins} coins
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleUserAction(u.id, "send_coins", 100)}
                        className="rounded-lg border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-1 font-semibold text-emerald-300 hover:bg-emerald-500/25"
                      >
                        +100 Coins
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUserAction(u.id, "toggle_pro")}
                        className="inline-flex items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/15 px-2.5 py-1 font-semibold text-amber-300 hover:bg-amber-500/25"
                      >
                        <Crown className="h-3 w-3" />
                        {u.membership_tier === "pro" ? "Set Free" : "Make Pro"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUserAction(u.id, "toggle_ban")}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/15 px-2.5 py-1 font-semibold text-rose-300 hover:bg-rose-500/25"
                      >
                        <Ban className="h-3 w-3" />
                        {u.is_banned ? "Unban" : "Ban"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Active Campaigns List */}
            <div className="rounded-3xl border border-white/10 bg-slate-900/60 backdrop-blur-xl p-5 space-y-3 shadow-2xl">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Activity className="h-4 w-4 text-emerald-400" />
                <span>Active Campaigns ({activeCampaignsList.length})</span>
              </h2>
              {activeCampaignsList.length === 0 ? (
                <p className="text-xs text-slate-400">No active campaigns right now.</p>
              ) : (
                <div className="space-y-2.5">
                  {activeCampaignsList.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-slate-950/70 p-3.5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase text-emerald-300">
                            {c.type}
                          </span>
                          <p className="truncate text-xs font-semibold text-white">
                            {c.title}
                          </p>
                        </div>
                        <p className="mt-1 text-[11px] text-slate-400">
                          {c.completed_actions} / {c.target_actions} completed •{" "}
                          <span className="text-amber-300 font-semibold">
                            {c.coins_per_action} coins
                          </span>
                        </p>
                      </div>
                      <a
                        href={c.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="shrink-0 rounded-lg border border-white/10 bg-white/5 p-2 text-slate-300 hover:text-white transition"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
