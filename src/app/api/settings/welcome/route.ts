import { NextResponse } from "next/server";
import { createAdminClient, isAdminConfigured } from "@/lib/supabase/admin";

const DEFAULT_SETTINGS = {
  welcome_channel_url: "https://www.youtube.com/@CreatorsHubPK",
  welcome_video_url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
  welcome_bonus_coins: 100,
};

export async function GET() {
  if (!isAdminConfigured()) {
    return NextResponse.json(DEFAULT_SETTINGS);
  }

  try {
    const admin = createAdminClient();
    const { data } = await admin
      .from("app_settings")
      .select("welcome_channel_url, welcome_video_url, welcome_bonus_coins")
      .eq("id", 1)
      .maybeSingle();

    return NextResponse.json(data || DEFAULT_SETTINGS);
  } catch {
    return NextResponse.json(DEFAULT_SETTINGS);
  }
}
