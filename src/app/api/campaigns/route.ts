import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import { createAdminClient, isAdminConfigured } from "@/lib/supabase/admin";
import { getClientIp } from "@/lib/ip";
import { isAdminEmail } from "@/lib/adminAuth";
import {
  extractYouTubeChannelIdentifier,
  extractYouTubeVideoId,
} from "@/lib/youtube";

export async function GET(req: NextRequest) {
  if (!isSupabaseServerConfigured() || !isAdminConfigured()) {
    return NextResponse.json({ campaigns: [], ipBlockedIds: [], subscribedIds: [] });
  }

  try {
    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type");
    const mine = searchParams.get("mine") === "true";

    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const admin = createAdminClient();

    if (mine) {
      if (!user) {
        return NextResponse.json({ campaigns: [] });
      }
      const { data: myCampaigns } = await admin
        .from("campaigns")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      return NextResponse.json({ campaigns: myCampaigns || [] });
    }

    let query = admin
      .from("campaigns")
      .select("*, profiles!campaigns_user_id_fkey(channel_name, full_name)")
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(40);

    if (type === "video" || type === "channel") {
      query = query.eq("type", type);
    }

    const { data: rawCampaigns, error } = await query;
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    const ip = await getClientIp();
    const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();

    const [{ data: recentIpWatches }, { data: userSubscribes }] = await Promise.all([
      admin
        .from("watch_logs")
        .select("campaign_id")
        .eq("ip_address", ip)
        .gte("watched_at", threeDaysAgo),
      user
        ? admin
            .from("subscribe_logs")
            .select("campaign_id")
            .eq("subscriber_id", user.id)
        : Promise.resolve({ data: [] as { campaign_id: string }[] }),
    ]);

    const isAdmin = isAdminEmail(user?.email);

    const ipBlockedIds = isAdmin
      ? []
      : Array.from(new Set((recentIpWatches || []).map((w) => w.campaign_id)));
    const subscribedIds = isAdmin
      ? []
      : Array.from(new Set((userSubscribes || []).map((s) => s.campaign_id)));

    const campaigns = (rawCampaigns || [])
      .filter((c) => c.completed_actions < c.target_actions)
      .filter((c) => (user ? c.user_id !== user.id : true))
      .map((c) => {
        const owner = c.profiles as { channel_name?: string; full_name?: string } | null;
        return {
          id: c.id,
          user_id: c.user_id,
          type: c.type,
          title: c.title,
          url: c.url,
          youtube_id: c.youtube_id,
          coins_per_action: c.coins_per_action,
          target_actions: c.target_actions,
          completed_actions: c.completed_actions,
          is_active: c.is_active,
          created_at: c.created_at,
          owner_channel: owner?.channel_name || owner?.full_name || "Pakistani Creator",
        };
      });

    return NextResponse.json({
      campaigns,
      ipBlockedIds,
      subscribedIds,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load campaigns";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!isSupabaseServerConfigured() || !isAdminConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured yet." },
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
      return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
    }

    const body = await req.json();
    const type = body.type === "channel" ? "channel" : "video";
    const title = String(body.title || "").trim().slice(0, 120);
    const url = String(body.url || "").trim();
    const coinsPerAction = Number(body.coinsPerAction);
    const targetActions = Number(body.targetActions);

    if (!title || title.length < 3) {
      return NextResponse.json(
        { error: "Please enter a title (at least 3 characters)." },
        { status: 400 }
      );
    }

    if (!Number.isInteger(coinsPerAction) || coinsPerAction < 2 || coinsPerAction > 5000) {
      return NextResponse.json(
        { error: "Coins per view/sub must be between 2 and 5000." },
        { status: 400 }
      );
    }

    if (!Number.isInteger(targetActions) || targetActions < 1 || targetActions > 1000) {
      return NextResponse.json(
        { error: "Target views/subscribers must be between 1 and 1000." },
        { status: 400 }
      );
    }

    const youtubeId =
      type === "video"
        ? extractYouTubeVideoId(url)
        : extractYouTubeChannelIdentifier(url);

    if (!youtubeId) {
      return NextResponse.json(
        {
          error:
            type === "video"
              ? "Invalid YouTube video URL. Paste a link like https://youtu.be/... or https://youtube.com/watch?v=..."
              : "Invalid YouTube channel URL. Paste a link like https://youtube.com/@YourHandle or https://youtube.com/channel/UC...",
        },
        { status: 400 }
      );
    }

    const totalCost = coinsPerAction * targetActions;
    const admin = createAdminClient();

    const { data: profile } = await admin
      .from("profiles")
      .select("id, coins, welcome_task_completed, is_banned")
      .eq("id", user.id)
      .single();

    if (!profile) {
      return NextResponse.json(
        { error: "Profile not found. Please complete onboarding." },
        { status: 404 }
      );
    }

    if (profile.is_banned) {
      return NextResponse.json(
        { error: "Your account is suspended." },
        { status: 403 }
      );
    }

    if (!profile.welcome_task_completed && !isAdminEmail(user.email)) {
      return NextResponse.json(
        {
          error:
            "Add Link is locked. Complete the Welcome Task on your Dashboard to unlock 100 free coins first.",
        },
        { status: 403 }
      );
    }

    if (profile.coins < totalCost) {
      return NextResponse.json(
        {
          error: `Insufficient coins. This campaign costs ${totalCost} coins, but you have ${profile.coins} coins.`,
        },
        { status: 400 }
      );
    }

    // Deduct coins from creator balance
    const { error: updateErr } = await admin
      .from("profiles")
      .update({ coins: profile.coins - totalCost })
      .eq("id", user.id);

    if (updateErr) {
      return NextResponse.json({ error: updateErr.message }, { status: 400 });
    }

    const { data: campaign, error: insertErr } = await admin
      .from("campaigns")
      .insert({
        user_id: user.id,
        type,
        title,
        url,
        youtube_id: youtubeId,
        coins_per_action: coinsPerAction,
        target_actions: targetActions,
      })
      .select("*")
      .single();

    if (insertErr) {
      // Rollback coins on failure
      await admin
        .from("profiles")
        .update({ coins: profile.coins })
        .eq("id", user.id);
      return NextResponse.json({ error: insertErr.message }, { status: 400 });
    }

    await admin.from("coin_transactions").insert({
      user_id: user.id,
      amount: -totalCost,
      type: "campaign_spend",
      description: `Created ${type} campaign "${title}" (${targetActions} × ${coinsPerAction} coins)`,
    });

    return NextResponse.json({
      campaign,
      remainingCoins: profile.coins - totalCost,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create campaign";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
