import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import { createAdminClient, isAdminConfigured } from "@/lib/supabase/admin";
import { getClientIp } from "@/lib/ip";
import { isAdminEmail } from "@/lib/adminAuth";

export async function POST(req: NextRequest) {
  if (!isSupabaseServerConfigured() || !isAdminConfigured()) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
  }

  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Please sign in to earn coins." }, { status: 401 });
    }

    const body = await req.json();
    const campaignId = String(body.campaignId || "");
    const secondsWatched = Math.floor(Number(body.secondsWatched || 0));
    const durationSeconds = Math.floor(Number(body.durationSeconds || 0));

    if (!campaignId || durationSeconds <= 0) {
      return NextResponse.json(
        { error: "Invalid watch session data." },
        { status: 400 }
      );
    }

    const requiredSeconds = Math.max(1, Math.ceil(durationSeconds * 0.7));
    if (secondsWatched < requiredSeconds) {
      return NextResponse.json(
        {
          error: `Watch at least 70% of the video (${requiredSeconds}s) to earn coins. Currently watched: ${secondsWatched}s.`,
        },
        { status: 400 }
      );
    }

    const admin = createAdminClient();
    const { data: campaign } = await admin
      .from("campaigns")
      .select("*")
      .eq("id", campaignId)
      .single();

    if (!campaign || campaign.type !== "video" || !campaign.is_active) {
      return NextResponse.json(
        { error: "This video campaign is no longer active." },
        { status: 404 }
      );
    }

    const isAdmin = isAdminEmail(user.email);

    if (campaign.user_id === user.id) {
      return NextResponse.json(
        { error: "You cannot earn coins from your own video." },
        { status: 403 }
      );
    }

    if (campaign.completed_actions >= campaign.target_actions) {
      return NextResponse.json(
        { error: "This campaign has already reached its target views." },
        { status: 400 }
      );
    }

    // Anti-cheat: 3-day IP-limit check (bypassed for Admin testing/running)
    const ip = await getClientIp();
    const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();

    if (!isAdmin) {
      const { data: existingIpWatch } = await admin
        .from("watch_logs")
        .select("id, watched_at")
        .eq("campaign_id", campaignId)
        .eq("ip_address", ip)
        .gte("watched_at", threeDaysAgo)
        .limit(1);

      if (existingIpWatch && existingIpWatch.length > 0) {
        return NextResponse.json(
          {
            error:
              "Anti-cheat limit: This IP address has already watched this video within the last 3 days.",
          },
          { status: 429 }
        );
      }

      const { data: existingUserWatch } = await admin
        .from("watch_logs")
        .select("id")
        .eq("campaign_id", campaignId)
        .eq("watcher_id", user.id)
        .gte("watched_at", threeDaysAgo)
        .limit(1);

      if (existingUserWatch && existingUserWatch.length > 0) {
        return NextResponse.json(
          { error: "You have already earned coins for this video within the last 3 days." },
          { status: 429 }
        );
      }
    }

    const { data: settings } = await admin
      .from("app_settings")
      .select("min_view_coins, view_coins_per_20s")
      .eq("id", 1)
      .maybeSingle();

    const minViewCoins = settings?.min_view_coins ?? 2;
    const viewCoinsPer20s = settings?.view_coins_per_20s ?? 10;
    const awardedCoins = Math.max(
      minViewCoins,
      Math.floor((secondsWatched / 20) * viewCoinsPer20s)
    );

    // Record watch log
    const { error: logErr } = await admin.from("watch_logs").insert({
      campaign_id: campaignId,
      watcher_id: user.id,
      ip_address: ip,
      seconds_watched: secondsWatched,
      duration_seconds: durationSeconds,
      coins_awarded: awardedCoins,
    });

    if (logErr) {
      return NextResponse.json({ error: logErr.message }, { status: 400 });
    }

    const nextCompleted = campaign.completed_actions + 1;
    await admin
      .from("campaigns")
      .update({
        completed_actions: nextCompleted,
        is_active: nextCompleted < campaign.target_actions,
      })
      .eq("id", campaignId);

    const { data: profile } = await admin
      .from("profiles")
      .select("coins, is_banned")
      .eq("id", user.id)
      .single();

    if (profile?.is_banned) {
      return NextResponse.json({ error: "Your account is suspended." }, { status: 403 });
    }

    const newCoins = (profile?.coins || 0) + awardedCoins;
    await admin.from("profiles").update({ coins: newCoins }).eq("id", user.id);

    await admin.from("coin_transactions").insert({
      user_id: user.id,
      amount: awardedCoins,
      type: "watch_earn",
      description: `Watched ${secondsWatched}s (70%+) of "${campaign.title}"`,
    });

    return NextResponse.json({
      awarded: awardedCoins,
      newCoins,
      message: `+${awardedCoins} coins added to your wallet!`,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not verify watch";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
