import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import { createAdminClient, isAdminConfigured } from "@/lib/supabase/admin";
import { isAdminEmail } from "@/lib/adminAuth";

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
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const admin = createAdminClient();
    const { data: users } = await admin
      .from("profiles")
      .select(
        "id, full_name, email, whatsapp_number, coins, membership_tier, is_banned, last_seen_at, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(50);

    return NextResponse.json({ users: users || [] });
  } catch {
    return NextResponse.json({ error: "Failed to load users." }, { status: 500 });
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
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const targetUserId = String(body.userId || "");
    const action = String(body.action || "");

    if (!targetUserId) {
      return NextResponse.json({ error: "User ID required." }, { status: 400 });
    }

    const admin = createAdminClient();
    const { data: target } = await admin
      .from("profiles")
      .select("*")
      .eq("id", targetUserId)
      .single();

    if (!target) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    if (action === "toggle_ban") {
      const nextBan = !target.is_banned;
      const { data: updated, error } = await admin
        .from("profiles")
        .update({ is_banned: nextBan })
        .eq("id", targetUserId)
        .select("*")
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({
        user: updated,
        message: nextBan ? `Banned ${target.email}` : `Unbanned ${target.email}`,
      });
    }

    if (action === "toggle_pro") {
      const nextTier = target.membership_tier === "pro" ? "free" : "pro";
      const { data: updated, error } = await admin
        .from("profiles")
        .update({ membership_tier: nextTier })
        .eq("id", targetUserId)
        .select("*")
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({
        user: updated,
        message: `${target.email} set to ${nextTier.toUpperCase()} tier.`,
      });
    }

    if (action === "send_coins") {
      const amount = Number(body.amount || 0);
      if (!Number.isInteger(amount) || amount < 1 || amount > 50000) {
        return NextResponse.json(
          { error: "Amount must be between 1 and 50000." },
          { status: 400 }
        );
      }

      const newCoins = (target.coins || 0) + amount;
      const { data: updated, error } = await admin
        .from("profiles")
        .update({ coins: newCoins })
        .eq("id", targetUserId)
        .select("*")
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 400 });

      await admin.from("coin_transactions").insert({
        user_id: targetUserId,
        amount,
        type: "admin_gift",
        description: `Admin Bonus Gift: +${amount} coins`,
      });

      return NextResponse.json({
        user: updated,
        message: `Sent +${amount} coins to ${target.email}.`,
      });
    }

    return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Admin user action failed." }, { status: 500 });
  }
}
