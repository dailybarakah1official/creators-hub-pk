"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ShoppingBag,
  Coins,
  Crown,
  CheckCircle2,
  AlertCircle,
  Clock,
  Smartphone,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import type { Profile, StoreOrder } from "@/lib/types";

interface StorePackage {
  id: string;
  name: string;
  amountPkr: number;
  coinsAmount: number;
  grantsPro: boolean;
}

export default function StorePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [packages, setPackages] = useState<StorePackage[]>([]);
  const [orders, setOrders] = useState<StoreOrder[]>([]);
  const [selectedPkg, setSelectedPkg] = useState<string>("creator");
  const [paymentMethod, setPaymentMethod] = useState<"JazzCash" | "Easypaisa">("JazzCash");
  const [trxId, setTrxId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function loadAll() {
    const [profRes, storeRes] = await Promise.all([
      fetch("/api/auth/profile", { cache: "no-store" }),
      fetch("/api/store", { cache: "no-store" }),
    ]);
    const profData = await profRes.json();
    const storeData = await storeRes.json();
    setProfile(profData.profile || null);
    setPackages(storeData.packages || []);
    setOrders(storeData.orders || []);
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!profile) {
      setError("Please sign in first.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/store", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packageId: selectedPkg,
          paymentMethod,
          trxId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit order.");
        return;
      }
      setSuccess(data.message);
      setTrxId("");
      await loadAll();
    } catch {
      setError("Network error while submitting order.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell profile={profile} onProfileUpdate={setProfile}>
      <div className="space-y-6">
        <div className="rounded-3xl border border-white/15 bg-gradient-to-br from-amber-950/50 via-slate-900/90 to-slate-950 p-6 shadow-2xl">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 border border-amber-400/30 px-3 py-1 text-xs font-semibold text-amber-300">
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>Creators Hub PK Store</span>
          </div>
          <h1 className="mt-2 text-2xl font-extrabold text-white">
            Buy Coins &amp; Pro VIP Membership
          </h1>
          <p className="mt-1 text-xs text-slate-300">
            Pay via JazzCash or Easypaisa and unlock instant growth + 6x Auto-Watch
            sessions with Pro VIP.
          </p>
        </div>

        {!profile && (
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 flex items-center justify-between gap-3">
            <p className="text-xs text-amber-200">Sign in to purchase coin packages.</p>
            <Link
              href="/auth"
              className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
            >
              Sign In
            </Link>
          </div>
        )}

        {/* Packages Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {packages.map((pkg) => {
            const active = selectedPkg === pkg.id;
            return (
              <button
                key={pkg.id}
                type="button"
                onClick={() => setSelectedPkg(pkg.id)}
                className={`text-left rounded-2xl border p-5 transition shadow-lg ${
                  active
                    ? "border-emerald-400 bg-emerald-500/10"
                    : "border-white/10 bg-slate-900/60 hover:border-white/25"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                    {pkg.grantsPro ? "VIP + Coins" : "Coin Pack"}
                  </span>
                  {pkg.grantsPro && <Crown className="h-4 w-4 text-amber-400" />}
                </div>
                <h2 className="mt-2 text-base font-bold text-white">{pkg.name}</h2>
                <p className="mt-3 flex items-center gap-1.5 text-2xl font-black text-amber-300">
                  <Coins className="h-5 w-5 text-amber-400" />
                  {pkg.coinsAmount.toLocaleString()}
                </p>
                <p className="mt-1 text-xs text-slate-300 font-semibold">
                  Rs. {pkg.amountPkr.toLocaleString()} PKR
                </p>
                {pkg.grantsPro && (
                  <p className="mt-2 text-[11px] text-emerald-300">
                    Includes 6x Concurrent Auto-Watch!
                  </p>
                )}
              </button>
            );
          })}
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

        {/* Payment Form */}
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-white/10 bg-slate-900/60 backdrop-blur-xl p-6 space-y-4 shadow-xl"
        >
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Smartphone className="h-4 w-4 text-emerald-400" />
            <span>Submit Payment Details</span>
          </h2>

          <div className="grid grid-cols-2 gap-2">
            {(["JazzCash", "Easypaisa"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setPaymentMethod(m)}
                className={`rounded-xl py-2.5 text-xs font-bold border transition ${
                  paymentMethod === m
                    ? "border-emerald-400 bg-emerald-500/15 text-emerald-300"
                    : "border-white/10 bg-slate-950/60 text-slate-400"
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-white/10 bg-slate-950/70 p-3.5 text-xs text-slate-300 space-y-1">
            <p className="font-semibold text-white">How to Pay ({paymentMethod}):</p>
            <p>
              Send the selected PKR amount via <strong>{paymentMethod}</strong> and enter
              your Transaction ID (TID) below. Admin will approve and credit your coins.
            </p>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Transaction ID (TID)
            </label>
            <input
              type="text"
              required
              placeholder="e.g. 012345678901"
              value={trxId}
              onChange={(e) => setTrxId(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-slate-950/80 px-3.5 py-2.5 text-sm font-mono text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || !profile}
            className="w-full rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 py-3 text-sm font-semibold text-white hover:from-emerald-500 hover:to-teal-500 disabled:opacity-50 transition"
          >
            {submitting ? "Submitting Order..." : "Submit Order for Approval"}
          </button>
        </form>

        {/* Order History */}
        {orders.length > 0 && (
          <div className="rounded-2xl border border-white/10 bg-slate-900/60 backdrop-blur-xl p-5 space-y-3">
            <h2 className="text-sm font-bold text-white">Your Orders</h2>
            <div className="space-y-2">
              {orders.map((o) => (
                <div
                  key={o.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-slate-950/70 px-4 py-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-white">{o.package_name}</p>
                    <p className="text-[11px] text-slate-400">
                      {o.payment_method} • TID: {o.trx_id} • Rs. {o.amount_pkr}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold uppercase ${
                      o.status === "approved"
                        ? "bg-emerald-500/15 text-emerald-300"
                        : o.status === "rejected"
                        ? "bg-rose-500/15 text-rose-300"
                        : "bg-amber-500/15 text-amber-300"
                    }`}
                  >
                    <Clock className="h-3 w-3" />
                    {o.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
