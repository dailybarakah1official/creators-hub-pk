import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { isSupabaseServerConfigured } from "@/lib/supabase/server";
import { isAdminConfigured } from "@/lib/supabase/admin";
import { onboardUser } from "@/lib/onboard";

export async function GET(req: NextRequest) {
  const { searchParams, origin } = new URL(req.url);
  const code = searchParams.get("code");
  const ref = searchParams.get("ref") || "";
  const oauthErrorParam =
    searchParams.get("error_description") || searchParams.get("error");

  if (oauthErrorParam) {
    return NextResponse.redirect(
      `${origin}/auth?error=${encodeURIComponent(oauthErrorParam)}`
    );
  }

  if (!code) {
    return NextResponse.redirect(
      `${origin}/auth?error=${encodeURIComponent("Missing OAuth code in callback URL.")}`
    );
  }

  if (!isSupabaseServerConfigured()) {
    return NextResponse.redirect(
      `${origin}/auth?error=${encodeURIComponent("Supabase environment variables are not configured.")}`
    );
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

  const response = NextResponse.redirect(`${origin}/`);

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return req.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  try {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (error) {
      return NextResponse.redirect(
        `${origin}/auth?error=${encodeURIComponent(`exchangeCodeForSession: ${error.message}`)}`
      );
    }

    if (!data.user) {
      return NextResponse.redirect(
        `${origin}/auth?error=${encodeURIComponent("No user returned after OAuth exchange.")}`
      );
    }

    if (isAdminConfigured()) {
      const meta = data.user.user_metadata || {};
      await onboardUser({
        userId: data.user.id,
        email: data.user.email || "",
        whatsappNumber: "",
        fullName: meta.full_name || meta.name || "Creator",
        channelName: "",
        referralCode: ref,
      });
    }

    return response;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown callback error";
    return NextResponse.redirect(
      `${origin}/auth?error=${encodeURIComponent(message)}`
    );
  }
}
