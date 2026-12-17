"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Coins,
  LayoutDashboard,
  PlaySquare,
  PlusCircle,
  Users,
  LogOut,
  LogIn,
  AlertTriangle,
  ShieldCheck,
  Zap,
  Monitor,
  ShoppingBag,
} from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { isAdminEmail } from "@/lib/adminAuth";
import type { Profile } from "@/lib/types";

interface AppShellProps {
  children: React.ReactNode;
  profile?: Profile | null;
  onProfileUpdate?: (profile: Profile | null) => void;
}

export function AppShell({ children, profile: externalProfile, onProfileUpdate }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(externalProfile ?? null);
  const [configured, setConfigured] = useState(true);

  useEffect(() => {
    if (externalProfile !== undefined) {
      setProfile(externalProfile);
    }
  }, [externalProfile]);

  useEffect(() => {
    let active = true;

    async function syncProfile() {
      if (!isSupabaseConfigured()) {
        setConfigured(false);
        return;
      }

      if (
        typeof window !== "undefined" &&
        pathname !== "/auth/callback" &&
        new URLSearchParams(window.location.search).has("code")
      ) {
        window.location.replace(`/auth/callback${window.location.search}`);
        return;
      }

      try {
        const res = await fetch("/api/auth/profile", { cache: "no-store" });
        const data = await res.json();
        if (!active) return;
        setConfigured(Boolean(data.configured));

        if (data.profile) {
          setProfile(data.profile);
          onProfileUpdate?.(data.profile);
          return;
        }

        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (user && active) {
          const savedRef =
            typeof window !== "undefined"
              ? localStorage.getItem("creators_hub_ref") || ""
              : "";
          const ensureRes = await fetch("/api/auth/ensure-profile", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ referralCode: savedRef }),
          });
          if (ensureRes.ok && active) {
            if (typeof window !== "undefined") {
              localStorage.removeItem("creators_hub_ref");
            }
            const ensured = await ensureRes.json();
            if (ensured.profile) {
              setProfile(ensured.profile);
              onProfileUpdate?.(ensured.profile);
            }
          }
        }
      } catch {
        // ignore network error
      }
    }

    syncProfile();

    if (!isSupabaseConfigured()) {
      return () => {
        active = false;
      };
    }

    const supabase = createClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
        syncProfile();
        router.refresh();
      } else if (event === "SIGNED_OUT") {
        setProfile(null);
        onProfileUpdate?.(null);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [pathname, onProfileUpdate, router]);

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    setProfile(null);
    onProfileUpdate?.(null);
    router.push("/auth");
    router.refresh();
  }

  const navItems = [
    { href: "/", label: "Dashboard", shortLabel: "Home", icon: LayoutDashboard },
    { href: "/earn", label: "Earn Coins", shortLabel: "Earn", icon: PlaySquare },
    { href: "/client", label: "Desktop / Mobile Client", shortLabel: "Client", icon: Monitor },
    { href: "/add", label: "Add Video / Channel", shortLabel: "Add Link", icon: PlusCircle },
    { href: "/store", label: "Coin Store & Pro", shortLabel: "Store", icon: ShoppingBag },
    { href: "/referrals", label: "Referrals", shortLabel: "Referrals", icon: Users },
  ];

  const userInitial = (profile?.full_name || "C").charAt(0).toUpperCase();

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-slate-950 bg-saas-grid text-slate-100 pb-24 md:pb-0">
      {/* Ambient SaaS Glow Orbs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden -z-10">
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 h-80 w-[44rem] rounded-full bg-emerald-500/12 blur-[120px]" />
        <div className="absolute top-1/3 -right-24 h-72 w-72 rounded-full bg-teal-500/10 blur-[110px]" />
        <div className="absolute bottom-0 left-1/4 h-72 w-72 rounded-full bg-amber-500/8 blur-[120px]" />
      </div>

      {/* Desktop Left Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 border-r border-white/10 bg-slate-950/95 backdrop-blur-2xl z-40">
        {/* Brand */}
        <div className="flex items-center gap-3 px-5 py-5 border-b border-white/10">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 shadow-lg shadow-emerald-900/40">
              <PlaySquare className="h-5 w-5 text-slate-950" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-base font-extrabold tracking-tight text-white">
                  Creators Hub
                </span>
                <span className="rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-emerald-400 border border-emerald-500/30">
                  PK
                </span>
              </div>
              <p className="text-[11px] text-slate-400 leading-none">
                Watch-Time Exchange
              </p>
            </div>
          </Link>
        </div>

        {/* Sidebar Links */}
        <nav className="flex-1 space-y-1.5 px-3 py-4 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  active
                    ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 shadow-sm"
                    : "text-slate-400 hover:text-white hover:bg-white/5 border border-transparent"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}

          {profile && isAdminEmail(profile.email) && (
            <Link
              href="/admin"
              className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                pathname === "/admin"
                  ? "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                  : "text-amber-300/80 hover:text-amber-200 hover:bg-amber-500/10 border border-transparent"
              }`}
            >
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>Secret Admin</span>
            </Link>
          )}
        </nav>

        {/* Bottom Live Status & User */}
        <div className="p-3 space-y-3 border-t border-white/10">
          <Link
            href="/earn"
            className="block rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3 hover:bg-emerald-500/15 transition"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Auto-Watch Ready</span>
            </div>
            <p className="mt-0.5 text-[11px] text-slate-400 flex items-center gap-1">
              <Zap className="h-3 w-3 text-amber-400" />
              <span>Hands-free coin earning</span>
            </p>
          </Link>

          {profile ? (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-400 to-teal-600 text-xs font-extrabold text-slate-950">
                  {userInitial}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-white">
                    {profile.full_name}
                  </p>
                  <p className="text-[11px] font-bold text-amber-300">
                    {profile.coins} Coins
                  </p>
                </div>
              </div>
              <button
                onClick={handleSignOut}
                title="Sign out"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white transition"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <Link
              href="/auth"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 py-2.5 text-xs font-bold text-white hover:from-emerald-400 hover:to-teal-500 transition"
            >
              <LogIn className="h-4 w-4" />
              <span>Join / Login</span>
            </Link>
          )}
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-slate-950/80 backdrop-blur-2xl md:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 shadow-lg shadow-emerald-900/40">
              <PlaySquare className="h-5 w-5 text-slate-950" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-base font-bold tracking-tight text-white">
                  Creators Hub
                </span>
                <span className="rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-400 border border-emerald-500/30">
                  PK
                </span>
              </div>
              <p className="text-[11px] text-slate-400 leading-none">
                Watch-Time Exchange
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            {profile ? (
              <>
                {isAdminEmail(profile.email) && (
                  <Link
                    href="/admin"
                    title="Secret Admin Panel"
                    className="flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-1.5 text-xs font-semibold text-emerald-300"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                  </Link>
                )}
                <Link
                  href="/earn"
                  className="flex items-center gap-1.5 rounded-full bg-amber-500/15 border border-amber-500/30 px-3 py-1.5 text-sm font-semibold text-amber-300"
                >
                  <Coins className="h-4 w-4 text-amber-400" />
                  <span>{profile.coins}</span>
                </Link>
                <button
                  onClick={handleSignOut}
                  title="Sign out"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-800 bg-slate-900 text-slate-400 hover:text-white transition"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            ) : (
              <Link
                href="/auth"
                className="flex items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 py-1.5 text-sm font-semibold text-white"
              >
                <LogIn className="h-4 w-4" />
                <span>Login</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Area (Full-width SaaS container) */}
      <div className="md:pl-64">
        {!configured && (
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-4">
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" />
              <div>
                <p className="font-semibold text-amber-300">Supabase Setup Needed</p>
                <p className="text-amber-200/80 mt-0.5">
                  Copy <code className="rounded bg-slate-900 px-1 py-0.5">.env.local.example</code> to{" "}
                  <code className="rounded bg-slate-900 px-1 py-0.5">.env.local</code> and run{" "}
                  <code className="rounded bg-slate-900 px-1 py-0.5">supabase/schema.sql</code>.
                </p>
              </div>
            </div>
          </div>
        )}

        <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-6">{children}</main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-3 left-3 right-3 z-40 rounded-2xl border border-white/15 bg-slate-900/85 backdrop-blur-2xl shadow-2xl shadow-black/60 md:hidden">
        <div className="mx-auto grid grid-cols-5 p-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-semibold transition ${
                  active
                    ? "bg-emerald-500/15 text-emerald-300"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? "stroke-[2.4]" : ""}`} />
                <span>{item.shortLabel}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
