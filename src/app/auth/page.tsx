"use client";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Gift, Mail, Phone, Lock, User, Tv, ArrowRight, CheckCircle2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { normalizePakistaniWhatsApp } from "@/lib/youtube";

function AuthFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const refCode = searchParams.get("ref")?.trim().toUpperCase() || "";

  const [mode, setMode] = useState<"signup" | "login">(refCode ? "signup" : "login");
  const [fullName, setFullName] = useState("");
  const [channelName, setChannelName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [email, setEmail] = useState("");
  const [loginIdentifier, setLoginIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [referralInput, setReferralInput] = useState(refCode);

  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const urlError =
    searchParams.get("error_description") || searchParams.get("error");
  const [error, setError] = useState<string | null>(
    urlError
      ? urlError === "oauth_failed"
        ? "Google sign-in could not be completed. Please try again."
        : urlError
      : null
  );
  const [notice, setNotice] = useState<string | null>(null);

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (!isSupabaseConfigured()) {
      setError("Supabase is not configured yet. Add your keys in .env.local.");
      return;
    }

    const normalizedWa = normalizePakistaniWhatsApp(whatsapp);
    if (!normalizedWa) {
      setError("Enter a valid Pakistani WhatsApp number (e.g. 03001234567 or +923001234567).");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            channel_name: channelName.trim(),
            whatsapp_number: normalizedWa,
          },
        },
      });

      if (signUpError) {
        setError(signUpError.message);
        setLoading(false);
        return;
      }

      if (!data.session) {
        setNotice(
          "Account created! Please check your email to confirm your address, then sign in to claim your 100 starting coins."
        );
        setMode("login");
        setLoginIdentifier(email.trim().toLowerCase());
        setLoading(false);
        return;
      }

      const onboardRes = await fetch("/api/auth/onboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          whatsappNumber: normalizedWa,
          fullName: fullName.trim(),
          channelName: channelName.trim(),
          referralCode: referralInput.trim(),
        }),
      });

      const onboardData = await onboardRes.json();
      if (!onboardRes.ok) {
        setError(onboardData.error || "Could not complete profile setup.");
        setLoading(false);
        return;
      }

      router.push("/earn");
      router.refresh();
    } catch {
      setError("Something went wrong during signup. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (!isSupabaseConfigured()) {
      setError("Supabase is not configured yet. Add your keys in .env.local.");
      return;
    }

    setLoading(true);
    try {
      const resolveRes = await fetch("/api/auth/resolve-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: loginIdentifier }),
      });
      const resolved = await resolveRes.json();
      if (!resolveRes.ok) {
        setError(resolved.error || "Could not find account.");
        setLoading(false);
        return;
      }

      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: resolved.email,
        password,
      });

      if (signInError) {
        setError(signInError.message);
        setLoading(false);
        return;
      }

      // Ensure profile exists if user confirmed email after signup
      const pendingWhatsapp = whatsapp || (loginIdentifier.includes("@") ? "" : loginIdentifier);
      if (pendingWhatsapp) {
        await fetch("/api/auth/onboard", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            whatsappNumber: pendingWhatsapp,
            fullName: fullName.trim(),
            channelName: channelName.trim(),
            referralCode: referralInput.trim(),
          }),
        });
      }

      router.push("/");
      router.refresh();
    } catch {
      setError("Login failed. Please check your credentials.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleAuth() {
    setError(null);
    setNotice(null);

    if (!isSupabaseConfigured()) {
      setError("Supabase is not configured yet. Add your keys in .env.local.");
      return;
    }

    setGoogleLoading(true);
    try {
      const supabase = createClient();
      if (referralInput.trim()) {
        localStorage.setItem("creators_hub_ref", referralInput.trim());
      }

      const { data, error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (oauthError) {
        setError(`Google Sign-In Error: ${oauthError.message}`);
        setGoogleLoading(false);
        return;
      }

      if (data?.url) {
        window.location.assign(data.url);
      } else {
        setError("Google Sign-In did not return a redirect URL. Check Supabase Google OAuth settings.");
        setGoogleLoading(false);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not start Google sign-in.";
      setError(msg);
      setGoogleLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-5">
      {/* Welcome / Bonus Banner */}
      <div className="rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-950/80 via-slate-900 to-slate-950 p-5 shadow-xl">
        <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold uppercase tracking-wider">
          <Gift className="h-4 w-4" />
          <span>100 Starting Coins Free</span>
        </div>
        <h1 className="mt-1.5 text-2xl font-bold text-white">
          Join Pakistan&apos;s Creator Network
        </h1>
        <p className="mt-1 text-sm text-slate-300">
          Sign up with your WhatsApp number &amp; Email to get{" "}
          <span className="font-semibold text-amber-300">100 coins</span> immediately.
        </p>

        {refCode && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-amber-400" />
            <span>
              Invite code <strong className="font-mono">{refCode}</strong> applied! Your
              friend earns <strong>50 bonus coins</strong> when you join.
            </span>
          </div>
        )}
      </div>

      {/* Continue with Google */}
      <button
        type="button"
        onClick={handleGoogleAuth}
        disabled={loading || googleLoading}
        className="flex w-full items-center justify-center gap-3 rounded-xl border border-slate-700 bg-white py-3 text-sm font-semibold text-slate-900 hover:bg-slate-100 disabled:opacity-60 transition shadow-sm"
      >
        <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
          />
          <path
            fill="#FBBC05"
            d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.91 6.72-4.91Z"
          />
        </svg>
        <span>{googleLoading ? "Connecting to Google..." : "Continue with Google"}</span>
      </button>

      {error && (
        <div className="rounded-xl border border-rose-500/50 bg-rose-500/15 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      {notice && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
          {notice}
        </div>
      )}

      <div className="relative flex items-center py-0.5">
        <div className="flex-grow border-t border-slate-800" />
        <span className="mx-3 shrink-0 text-[11px] uppercase tracking-wider text-slate-500">
          or with WhatsApp &amp; Email
        </span>
        <div className="flex-grow border-t border-slate-800" />
      </div>

      {/* Mode Switcher */}
      <div className="grid grid-cols-2 rounded-xl border border-slate-800 bg-slate-900 p-1">
        <button
          type="button"
          onClick={() => {
            setMode("signup");
            setError(null);
          }}
          className={`rounded-lg py-2 text-sm font-semibold transition ${
            mode === "signup"
              ? "bg-emerald-600 text-white shadow"
              : "text-slate-400 hover:text-white"
          }`}
        >
          Create Account
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("login");
            setError(null);
          }}
          className={`rounded-lg py-2 text-sm font-semibold transition ${
            mode === "login"
              ? "bg-emerald-600 text-white shadow"
              : "text-slate-400 hover:text-white"
          }`}
        >
          Sign In
        </button>
      </div>

      {mode === "signup" ? (
        <form
          onSubmit={handleSignup}
          className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-5"
        >
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Your Name
            </label>
            <div className="relative">
              <User className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
              <input
                type="text"
                required
                placeholder="e.g. Hamza Tariq"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              YouTube Channel Name (Optional)
            </label>
            <div className="relative">
              <Tv className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
              <input
                type="text"
                placeholder="e.g. Tech With Hamza PK"
                value={channelName}
                onChange={(e) => setChannelName(e.target.value)}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              WhatsApp Number (Pakistan)
            </label>
            <div className="relative">
              <Phone className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
              <input
                type="tel"
                required
                placeholder="0300 1234567 or +923001234567"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
              <input
                type="email"
                required
                placeholder="creator@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
              <input
                type="password"
                required
                minLength={6}
                placeholder="Minimum 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Invite / Referral Code (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. CH8A2F1B"
              value={referralInput}
              onChange={(e) => setReferralInput(e.target.value.toUpperCase())}
              className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm font-mono text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-50 transition"
          >
            <span>{loading ? "Creating Account..." : "Sign Up & Claim 100 Coins"}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      ) : (
        <form
          onSubmit={handleLogin}
          className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-5"
        >
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              WhatsApp Number or Email
            </label>
            <div className="relative">
              <Phone className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
              <input
                type="text"
                required
                placeholder="03001234567 or creator@gmail.com"
                value={loginIdentifier}
                onChange={(e) => setLoginIdentifier(e.target.value)}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
              <input
                type="password"
                required
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-50 transition"
          >
            <span>{loading ? "Signing In..." : "Sign In"}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      )}
    </div>
  );
}

export default function AuthPage() {
  return (
    <AppShell>
      <Suspense
        fallback={
          <div className="mx-auto max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 text-center text-sm text-slate-400">
            Loading Creators Hub...
          </div>
        }
      >
        <AuthFormContent />
      </Suspense>
    </AppShell>
  );
}
