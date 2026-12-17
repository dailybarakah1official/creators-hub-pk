import { NextResponse } from "next/server";
import { createAdminClient, isAdminConfigured } from "@/lib/supabase/admin";

const DEFAULT_SETTINGS = {
  welcome_channel_url: "https://www.youtube.com/@CreatorsHubPK",
  welcome_video_url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
  welcome_bonus_coins: 100,
  min_view_coins: 2,
  view_coins_per_20s: 10,
  like_coins: 100,
  subscribe_coins: 200,
  comment_coins: 100,
};

export async function GET() {
  if (!isAdminConfigured()) {
    return NextResponse.json(DEFAULT_SETTINGS);
  }

  try {
    const admin = createAdminClient();
    const { data } = await admin
      .from("app_settings")
      .select(
        "welcome_channel_url, welcome_video_url, welcome_bonus_coins, min_view_coins, view_coins_per_20s, like_coins, subscribe_coins, comment_coins"
      )
      .eq("id", 1)
      .maybeSingle();

    return NextResponse.json({ ...DEFAULT_SETTINGS, ...(data || {}) });
  } catch {
    return NextResponse.json(DEFAULT_SETTINGS);
  }
}
