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
    const { data: orders } = await admin
      .from("store_orders")
      .select("*, profiles!store_orders_user_id_fkey(email, full_name)")
      .order("created_at", { ascending: false })
      .limit(30);

    const formatted = (orders || []).map((o) => {
      const p = o.profiles as { email?: string; full_name?: string } | null;
      return {
        ...o,
        user_email: p?.email || "",
      };
    });

    return NextResponse.json({ orders: formatted });
  } catch {
    return NextResponse.json({ error: "Failed to load orders." }, { status: 500 });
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

    const { orderId, decision } = await req.json();
    const admin = createAdminClient();

    const { data: order } = await admin
      .from("store_orders")
      .select("*")
      .eq("id", orderId)
      .single();

    if (!order || order.status !== "pending") {
      return NextResponse.json(
        { error: "Order not found or already processed." },
        { status: 400 }
      );
    }

    if (decision === "reject") {
      const { data: updated } = await admin
        .from("store_orders")
        .update({ status: "rejected" })
        .eq("id", orderId)
        .select("*")
        .single();
      return NextResponse.json({ order: updated, message: "Order rejected." });
    }

    if (decision === "approve") {
      const { data: buyer } = await admin
        .from("profiles")
        .select("coins, membership_tier")
        .eq("id", order.user_id)
        .single();

      if (buyer) {
        await admin
          .from("profiles")
          .update({
            coins: (buyer.coins || 0) + order.coins_amount,
            membership_tier: order.grants_pro ? "pro" : buyer.membership_tier,
          })
          .eq("id", order.user_id);

        await admin.from("coin_transactions").insert({
          user_id: order.user_id,
          amount: order.coins_amount,
          type: "store_purchase",
          description: `Store Order Approved (${order.package_name}): +${order.coins_amount} coins`,
        });
      }

      const { data: updated } = await admin
        .from("store_orders")
        .update({ status: "approved" })
        .eq("id", orderId)
        .select("*")
        .single();

      return NextResponse.json({
        order: updated,
        message: `Approved! +${order.coins_amount} coins credited.`,
      });
    }

    return NextResponse.json({ error: "Invalid decision." }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Order update failed." }, { status: 500 });
  }
}
