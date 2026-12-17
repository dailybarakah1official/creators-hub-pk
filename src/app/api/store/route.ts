import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import { createAdminClient, isAdminConfigured } from "@/lib/supabase/admin";

export const STORE_PACKAGES = [
  {
    id: "starter",
    name: "Starter Coin Pack",
    amountPkr: 250,
    coinsAmount: 500,
    grantsPro: false,
  },
  {
    id: "creator",
    name: "Creator Growth Pack",
    amountPkr: 600,
    coinsAmount: 1500,
    grantsPro: false,
  },
  {
    id: "pro_vip",
    name: "Pro Creator VIP (6x Auto-Watch)",
    amountPkr: 1200,
    coinsAmount: 2500,
    grantsPro: true,
  },
] as const;

export async function GET() {
  if (!isSupabaseServerConfigured() || !isAdminConfigured()) {
    return NextResponse.json({ packages: STORE_PACKAGES, orders: [] });
  }

  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ packages: STORE_PACKAGES, orders: [] });
    }

    const admin = createAdminClient();
    const { data: orders } = await admin
      .from("store_orders")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(15);

    return NextResponse.json({
      packages: STORE_PACKAGES,
      orders: orders || [],
    });
  } catch {
    return NextResponse.json({ packages: STORE_PACKAGES, orders: [] });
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

    if (!user) {
      return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
    }

    const body = await req.json();
    const packageId = String(body.packageId || "");
    const paymentMethod = body.paymentMethod === "Easypaisa" ? "Easypaisa" : "JazzCash";
    const trxId = String(body.trxId || "").trim();

    const pkg = STORE_PACKAGES.find((p) => p.id === packageId);
    if (!pkg) {
      return NextResponse.json({ error: "Invalid package selected." }, { status: 400 });
    }

    if (trxId.length < 4) {
      return NextResponse.json(
        { error: "Please enter a valid JazzCash/Easypaisa Transaction ID (TID)." },
        { status: 400 }
      );
    }

    const admin = createAdminClient();
    const { data: order, error } = await admin
      .from("store_orders")
      .insert({
        user_id: user.id,
        package_name: pkg.name,
        amount_pkr: pkg.amountPkr,
        coins_amount: pkg.coinsAmount,
        grants_pro: pkg.grantsPro,
        payment_method: paymentMethod,
        trx_id: trxId,
        status: "pending",
      })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({
      order,
      message:
        "Order submitted! Admin will verify your TID and credit your coins shortly.",
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not submit order";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
