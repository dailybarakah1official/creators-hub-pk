import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import { createAdminClient, isAdminConfigured } from "@/lib/supabase/admin";
import { isAdminEmail } from "@/lib/adminAuth";
import { WELCOME_CHANNEL_URL, WELCOME_VIDEO_URL } from "@/lib/welcomeTask";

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
    const [
      { data: settings },
      { count: totalUsers },
      { data: activeCampaignsList },
      { data: positiveTx },
    ] = await Promise.all([
      admin.from("app_settings").select("*").eq("id", 1).maybeSingle(),
      admin.from("profiles").select("id", { count: "exact", head: true }),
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
      settings: settings || {
        id: 1,
        welcome_channel_url: WELCOME_CHANNEL_URL,
        welcome_video_url: WELCOME_VIDEO_URL,
        welcome_bonus_coins: 100,
      },
      stats: {
        totalUsers: totalUsers || 0,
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

    if (!welcomeChannelUrl.startsWith("http") || !welcomeVideoUrl.startsWith("http")) {
      return NextResponse.json(
        { error: "Please enter valid URLs starting with https:// for Channel and Video." },
        { status: 400 }
      );
    }

    if (!Number.isInteger(welcomeBonusCoins) || welcomeBonusCoins < 0 || welcomeBonusCoins > 10000) {
      return NextResponse.json(
        { error: "Welcome Bonus Coins must be between 0 and 10000." },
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
      message: "Welcome Task settings saved!",
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to save settings";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
