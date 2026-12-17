"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Coins,
  Home,
  PlaySquare,
  PlusCircle,
  Users,
  LogOut,
  LogIn,
  AlertTriangle,
  ShieldCheck,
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

      // Fallback if OAuth redirected to Site URL (/?code=...) instead of /auth/callback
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

        // If authenticated via OAuth/email but profile row doesn't exist yet, create it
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
    { href: "/", label: "Home", icon: Home },
    { href: "/earn", label: "Earn", icon: PlaySquare },
    { href: "/add", label: "Add Link", icon: PlusCircle },
    { href: "/referrals", label: "Referrals", icon: Users },
  ];

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-slate-950 bg-saas-grid text-slate-100 pb-24 md:pb-10">
      {/* Ambient SaaS Glow Orbs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden -z-10">
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 h-80 w-[42rem] rounded-full bg-emerald-500/15 blur-[120px]" />
        <div className="absolute top-1/3 -right-24 h-72 w-72 rounded-full bg-teal-500/10 blur-[110px]" />
        <div className="absolute bottom-0 -left-24 h-72 w-72 rounded-full bg-amber-500/10 blur-[120px]" />
      </div>

      {/* Top Header */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-slate-950/75 backdrop-blur-2xl">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 shadow-lg shadow-emerald-900/40">
              <PlaySquare className="h-5 w-5 text-white" />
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
                Watch-Time &amp; Creator Exchange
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
                    className="flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25 transition"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Admin</span>
                  </Link>
                )}
                <Link
                  href="/earn"
                  className="flex items-center gap-1.5 rounded-full bg-amber-500/15 border border-amber-500/30 px-3 py-1.5 text-sm font-semibold text-amber-300 hover:bg-amber-500/20 transition"
                >
                  <Coins className="h-4 w-4 text-amber-400" />
                  <span>{profile.coins}</span>
                </Link>
                <button
                  onClick={handleSignOut}
                  title="Sign out"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-800 bg-slate-900 text-slate-400 hover:text-white hover:border-slate-700 transition"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            ) : (
              <Link
                href="/auth"
                className="flex items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-emerald-500 transition shadow-sm"
              >
                <LogIn className="h-4 w-4" />
                <span>Join / Login</span>
              </Link>
            )}
          </div>
        </div>

        {/* Desktop Nav */}
        <nav className="hidden md:block border-t border-slate-900 bg-slate-950/80">
          <div className="mx-auto flex max-w-3xl items-center gap-2 px-4 py-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                    active
                      ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                      : "text-slate-400 hover:text-white hover:bg-slate-900"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      </header>

      {!configured && (
        <div className="mx-auto max-w-3xl px-4 pt-3">
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" />
            <div>
              <p className="font-semibold text-amber-300">Supabase Setup Needed</p>
              <p className="text-amber-200/80 mt-0.5">
                Copy <code className="rounded bg-slate-900 px-1 py-0.5">.env.local.example</code> to{" "}
                <code className="rounded bg-slate-900 px-1 py-0.5">.env.local</code>, add your
                Supabase URL &amp; keys, and run <code className="rounded bg-slate-900 px-1 py-0.5">supabase/schema.sql</code>.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="mx-auto max-w-3xl px-4 py-5">{children}</main>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-3 left-3 right-3 z-40 rounded-2xl border border-white/15 bg-slate-900/85 backdrop-blur-2xl shadow-2xl shadow-black/60 md:hidden">
        <div className="mx-auto grid max-w-3xl grid-cols-4 p-1">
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
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
