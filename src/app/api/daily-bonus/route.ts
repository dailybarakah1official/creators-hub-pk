import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import { createAdminClient, isAdminConfigured } from "@/lib/supabase/admin";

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
      return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
    }

    const { action } = await req.json();
    const admin = createAdminClient();
    const { data: profile } = await admin
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();

    if (!profile) {
      return NextResponse.json({ error: "Profile not found." }, { status: 404 });
    }
    if (profile.is_banned) {
      return NextResponse.json({ error: "Your account is suspended." }, { status: 403 });
    }

    const todayStr = new Date().toISOString().slice(0, 10);

    if (action === "checkin") {
      if (profile.last_daily_checkin === todayStr) {
        return NextResponse.json(
          { error: "Today's check-in bonus has already been claimed!" },
          { status: 400 }
        );
      }

      const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
      const nextStreak =
        profile.last_daily_checkin === yesterday ? (profile.daily_streak || 0) + 1 : 1;
      const bonus = Math.min(50, 10 + (nextStreak - 1) * 5);
      const newCoins = (profile.coins || 0) + bonus;

      const { data: updated, error } = await admin
        .from("profiles")
        .update({
          coins: newCoins,
          last_daily_checkin: todayStr,
          daily_streak: nextStreak,
        })
        .eq("id", user.id)
        .select("*")
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }

      await admin.from("coin_transactions").insert({
        user_id: user.id,
        amount: bonus,
        type: "daily_bonus",
        description: `Daily Check-in (Day ${nextStreak} streak): +${bonus} coins`,
      });

      return NextResponse.json({
        profile: updated,
        awarded: bonus,
        message: `Day ${nextStreak} Check-in! +${bonus} bonus coins added.`,
      });
    }

    if (action === "today_quest") {
      const startOfDay = `${todayStr}T00:00:00.000Z`;
      const [{ count: todayWatches }, { data: alreadyQuest }] = await Promise.all([
        admin
          .from("watch_logs")
          .select("id", { count: "exact", head: true })
          .eq("watcher_id", user.id)
          .gte("watched_at", startOfDay),
        admin
          .from("coin_transactions")
          .select("id")
          .eq("user_id", user.id)
          .eq("type", "daily_bonus")
          .ilike("description", "%Today's Bonus Quest%")
          .gte("created_at", startOfDay)
          .limit(1),
      ]);

      if (alreadyQuest && alreadyQuest.length > 0) {
        return NextResponse.json(
          { error: "Today's Bonus Quest already claimed today." },
          { status: 400 }
        );
      }

      if ((todayWatches || 0) < 10) {
        return NextResponse.json(
          {
            error: `Watch at least 10 videos today to unlock (+${todayWatches || 0}/10 done).`,
          },
          { status: 400 }
        );
      }

      const questBonus = 50;
      const newCoins = (profile.coins || 0) + questBonus;

      const { data: updated, error } = await admin
        .from("profiles")
        .update({ coins: newCoins })
        .eq("id", user.id)
        .select("*")
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }

      await admin.from("coin_transactions").insert({
        user_id: user.id,
        amount: questBonus,
        type: "daily_bonus",
        description: "Today's Bonus Quest (10 videos watched): +50 coins",
      });

      return NextResponse.json({
        profile: updated,
        awarded: questBonus,
        message: "Today's Bonus Quest completed! +50 coins added.",
      });
    }

    return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Bonus claim failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
