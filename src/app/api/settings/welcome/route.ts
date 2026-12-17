import { NextResponse } from "next/server";
import { createAdminClient, isAdminConfigured } from "@/lib/supabase/admin";
import { WELCOME_CHANNEL_URL, WELCOME_VIDEO_URL } from "@/lib/welcomeTask";

export async function GET() {
  const fallback = {
    welcome_channel_url: WELCOME_CHANNEL_URL,
    welcome_video_url: WELCOME_VIDEO_URL,
    welcome_bonus_coins: 100,
  };

  if (!isAdminConfigured()) {
    return NextResponse.json(fallback);
  }

  try {
    const admin = createAdminClient();
    const { data } = await admin
      .from("app_settings")
      .select("welcome_channel_url, welcome_video_url, welcome_bonus_coins")
      .eq("id", 1)
      .maybeSingle();

    return NextResponse.json(data || fallback);
  } catch {
    return NextResponse.json(fallback);
  }
}
