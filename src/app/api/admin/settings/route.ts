import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import { createAdminClient, isAdminConfigured } from "@/lib/supabase/admin";
import { isAdminEmail } from "@/lib/adminAuth";
import { WELCOME_CHANNEL_URL, WELCOME_VIDEO_URL } from "@/lib/welcomeTask";

const DEFAULT_SETTINGS = {
  id: 1,
  welcome_channel_url: WELCOME_CHANNEL_URL,
  welcome_video_url: WELCOME_VIDEO_URL,
  welcome_bonus_coins: 100,
  min_view_coins: 2,
  view_coins_per_20s: 10,
  like_coins: 100,
  subscribe_coins: 200,
  comment_coins: 100,
};

export async function GET() {
  if (!isSupabaseServerConfigured() || !isAdminConfigured()) {
    return NextResponse.json({ error: "Supabase not configured." }, { status: 503 });
  }

  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user || !isAdminEmail(user.email)) {
      return NextResponse.json({ error: "Forbidden: Admin access only." }, { status: 403 });
    }

    const admin = createAdminClient();
    const fifteenMinAgo = new Date(Date.now() - 15 * 60 * 1000).toISOString();
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

    const [
      { data: settings },
      { count: totalUsers },
      { count: activeNowCount },
      { count: activeTodayCount },
      { data: activeCampaignsList },
      { data: positiveTx },
    ] = await Promise.all([
      admin.from("app_settings").select("*").eq("id", 1).maybeSingle(),
      admin.from("profiles").select("id", { count: "exact", head: true }),
      admin
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .gte("last_seen_at", fifteenMinAgo),
      admin
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .gte("last_seen_at", oneDayAgo),
      admin
        .from("campaigns")
        .select("id, title, type, url, coins_per_action, completed_actions, target_actions, created_at")
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(20),
      admin.from("coin_transactions").select("amount").gt("amount", 0),
    ]);

    const totalCoinsClaimed = (positiveTx || []).reduce(
      (sum, row) => sum + (row.amount || 0),
      0
    );

    return NextResponse.json({
      settings: { ...DEFAULT_SETTINGS, ...(settings || {}) },
      stats: {
        totalUsers: totalUsers || 0,
        activeNowCount: activeNowCount || 0,
        activeTodayCount: activeTodayCount || 0,
        activeCampaigns: (activeCampaignsList || []).length,
        totalCoinsClaimed,
      },
      activeCampaignsList: activeCampaignsList || [],
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load admin data";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!isSupabaseServerConfigured() || !isAdminConfigured()) {
    return NextResponse.json({ error: "Supabase not configured." }, { status: 503 });
  }

  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user || !isAdminEmail(user.email)) {
      return NextResponse.json({ error: "Forbidden: Admin access only." }, { status: 403 });
    }

    const body = await req.json();
    const welcomeChannelUrl = String(body.welcomeChannelUrl || "").trim();
    const welcomeVideoUrl = String(body.welcomeVideoUrl || "").trim();
    const welcomeBonusCoins = Number(body.welcomeBonusCoins ?? 100);
    const minViewCoins = Number(body.minViewCoins ?? 2);
    const viewCoinsPer20s = Number(body.viewCoinsPer20s ?? 10);
    const likeCoins = Number(body.likeCoins ?? 100);
    const subscribeCoins = Number(body.subscribeCoins ?? 200);
    const commentCoins = Number(body.commentCoins ?? 100);

    if (!welcomeChannelUrl.startsWith("http") || !welcomeVideoUrl.startsWith("http")) {
      return NextResponse.json(
        { error: "Please enter valid URLs starting with https:// for Channel and Video." },
        { status: 400 }
      );
    }

    const nums = [
      welcomeBonusCoins,
      minViewCoins,
      viewCoinsPer20s,
      likeCoins,
      subscribeCoins,
      commentCoins,
    ];
    if (nums.some((n) => !Number.isInteger(n) || n < 0 || n > 10000)) {
      return NextResponse.json(
        { error: "All coin values must be whole numbers between 0 and 10000." },
        { status: 400 }
      );
    }

    const admin = createAdminClient();
    const { data: updated, error } = await admin
      .from("app_settings")
      .upsert(
        {
          id: 1,
          welcome_channel_url: welcomeChannelUrl,
          welcome_video_url: welcomeVideoUrl,
          welcome_bonus_coins: welcomeBonusCoins,
          min_view_coins: minViewCoins,
          view_coins_per_20s: viewCoinsPer20s,
          like_coins: likeCoins,
          subscribe_coins: subscribeCoins,
          comment_coins: commentCoins,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      )
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({
      settings: updated,
      message: "All Welcome Task & Coin Rate settings saved!",
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to save settings";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
