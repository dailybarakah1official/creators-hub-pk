import { NextResponse } from "next/server";
import { createServerSupabaseClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import { createAdminClient, isAdminConfigured } from "@/lib/supabase/admin";

export async function POST() {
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
      return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
    }

    const admin = createAdminClient();
    const [{ data: profile, error: fetchErr }, { data: settings }] = await Promise.all([
      admin.from("profiles").select("*").eq("id", user.id).single(),
      admin
        .from("app_settings")
        .select("welcome_bonus_coins")
        .eq("id", 1)
        .maybeSingle(),
    ]);

    if (fetchErr || !profile) {
      return NextResponse.json(
        { error: fetchErr?.message || "Profile not found." },
        { status: 404 }
      );
    }

    if (profile.welcome_task_completed) {
      return NextResponse.json(
        { error: "Welcome Task already completed." },
        { status: 400 }
      );
    }

    const bonusCoins = settings?.welcome_bonus_coins ?? 100;
    const updatedCoins = (profile.coins || 0) + bonusCoins;

    const { data: updatedProfile, error: updateErr } = await admin
      .from("profiles")
      .update({
        coins: updatedCoins,
        welcome_task_completed: true,
      })
      .eq("id", user.id)
      .select("*")
      .single();

    if (updateErr) {
      return NextResponse.json({ error: updateErr.message }, { status: 400 });
    }

    await admin.from("coin_transactions").insert({
      user_id: user.id,
      amount: bonusCoins,
      type: "signup_bonus",
      description: `Welcome Task completed: +${bonusCoins} free coins unlocked!`,
    });

    return NextResponse.json({
      profile: updatedProfile,
      message: `${bonusCoins} Free Coins unlocked! Your Add Link page is now active.`,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not claim welcome coins";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
