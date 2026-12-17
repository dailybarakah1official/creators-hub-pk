import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import { isAdminConfigured } from "@/lib/supabase/admin";
import { onboardUser } from "@/lib/onboard";

export async function POST(req: NextRequest) {
  if (!isSupabaseServerConfigured() || !isAdminConfigured()) {
    return NextResponse.json({ error: "Supabase not configured." }, { status: 503 });
  }

  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const referralCode = String(body?.referralCode || "").trim();
    const meta = user.user_metadata || {};

    const result = await onboardUser({
      userId: user.id,
      email: user.email || "",
      whatsappNumber: meta.whatsapp_number || "",
      fullName: meta.full_name || meta.name || "Creator",
      channelName: meta.channel_name || "",
      referralCode,
    });

    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to ensure profile";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
