import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import { isAdminConfigured } from "@/lib/supabase/admin";
import { normalizePakistaniWhatsApp } from "@/lib/youtube";
import { onboardUser } from "@/lib/onboard";

export async function POST(req: NextRequest) {
  if (!isSupabaseServerConfigured() || !isAdminConfigured()) {
    return NextResponse.json(
      { error: "Supabase environment variables are not configured." },
      { status: 503 }
    );
  }

  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const rawWhatsapp = String(body.whatsappNumber || "");
    const fullName = String(body.fullName || "").trim();
    const channelName = String(body.channelName || "").trim();
    const referralCode = String(body.referralCode || "").trim();

    const normalizedWhatsapp = normalizePakistaniWhatsApp(rawWhatsapp);
    if (!normalizedWhatsapp) {
      return NextResponse.json(
        {
          error:
            "Please enter a valid Pakistani WhatsApp number (e.g. 03001234567 or +923001234567).",
        },
        { status: 400 }
      );
    }

    const result = await onboardUser({
      userId: user.id,
      email: user.email || "",
      whatsappNumber: normalizedWhatsapp,
      fullName,
      channelName,
      referralCode,
    });

    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Onboarding failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
