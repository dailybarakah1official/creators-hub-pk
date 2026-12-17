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
    const openedAt = Number(body.openedAt || 0);
    const confirmedAction = Boolean(body.confirmedAction);

    if (!campaignId || !confirmedAction) {
      return NextResponse.json(
        { error: "Please open the YouTube channel and confirm Subscribe & Like first." },
        { status: 400 }
      );
    }

    const isAdmin = isAdminEmail(user.email);

    if (!isAdmin && (!openedAt || Date.now() - openedAt < 5000)) {
      return NextResponse.json(
        {
          error:
            "Verification failed: Please spend at least 5 seconds on the YouTube page subscribing & liking before verifying.",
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

    if (!campaign || campaign.type !== "channel" || !campaign.is_active) {
      return NextResponse.json(
        { error: "This channel campaign is no longer active." },
        { status: 404 }
      );
    }

    if (campaign.user_id === user.id) {
      return NextResponse.json(
        { error: "You cannot earn coins from your own channel." },
        { status: 403 }
      );
    }

    if (campaign.completed_actions >= campaign.target_actions) {
      return NextResponse.json(
        { error: "This campaign has already reached its target subscribers." },
        { status: 400 }
      );
    }

    const [{ data: existingSub }, { data: settings }] = await Promise.all([
      admin
        .from("subscribe_logs")
        .select("id")
        .eq("campaign_id", campaignId)
        .eq("subscriber_id", user.id)
        .maybeSingle(),
      admin
        .from("app_settings")
        .select("subscribe_coins")
        .eq("id", 1)
        .maybeSingle(),
    ]);

    if (existingSub && !isAdmin) {
      return NextResponse.json(
        { error: "This Email ID has already subscribed & claimed coins for this channel." },
        { status: 409 }
      );
    }

    // Also block if any profile sharing this email already claimed this channel
    if (user.email && !isAdmin) {
      const { data: sameEmailProfiles } = await admin
        .from("profiles")
        .select("id")
        .ilike("email", user.email);
      const ids = (sameEmailProfiles || []).map((p) => p.id);
      if (ids.length > 0) {
        const { data: emailClaim } = await admin
          .from("subscribe_logs")
          .select("id")
          .eq("campaign_id", campaignId)
          .in("subscriber_id", ids)
          .limit(1);
        if (emailClaim && emailClaim.length > 0) {
          return NextResponse.json(
            { error: "This Email ID has already claimed coins for this channel." },
            { status: 409 }
          );
        }
      }
    }

    const ip = await getClientIp();
    const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();
    const { data: existingIpSub } = await admin
      .from("subscribe_logs")
      .select("id")
      .eq("campaign_id", campaignId)
      .eq("ip_address", ip)
      .gte("created_at", threeDaysAgo)
      .limit(1);

    if (existingIpSub && existingIpSub.length > 0 && !isAdmin) {
      return NextResponse.json(
        {
          error:
            "Anti-cheat limit: This IP address already claimed this channel within 3 days.",
        },
        { status: 429 }
      );
    }

    const awardedCoins = settings?.subscribe_coins ?? campaign.coins_per_action ?? 200;

    const { error: insertErr } = await admin.from("subscribe_logs").insert({
      campaign_id: campaignId,
      subscriber_id: user.id,
      ip_address: ip,
      coins_awarded: awardedCoins,
    });

    if (insertErr) {
      return NextResponse.json({ error: insertErr.message }, { status: 400 });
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
      type: "subscribe_earn",
      description: `Subscribed & liked "${campaign.title}"`,
    });

    return NextResponse.json({
      awarded: awardedCoins,
      newCoins,
      message: `+${awardedCoins} coins awarded for Subscribe & Like!`,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Verification failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
