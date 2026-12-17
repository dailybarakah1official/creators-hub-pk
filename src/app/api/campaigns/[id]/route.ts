import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import { createAdminClient, isAdminConfigured } from "@/lib/supabase/admin";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSupabaseServerConfigured() || !isAdminConfigured()) {
    return NextResponse.json({ error: "Supabase not configured." }, { status: 503 });
  }

  try {
    const { id } = await context.params;
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { isActive } = await req.json();
    const admin = createAdminClient();
    const { data: campaign } = await admin
      .from("campaigns")
      .select("*")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (!campaign) {
      return NextResponse.json({ error: "Campaign not found." }, { status: 404 });
    }

    if (isActive && campaign.completed_actions >= campaign.target_actions) {
      return NextResponse.json(
        { error: "Completed campaigns cannot be resumed." },
        { status: 400 }
      );
    }

    const { data: updated, error } = await admin
      .from("campaigns")
      .update({ is_active: Boolean(isActive) })
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ campaign: updated });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update campaign";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSupabaseServerConfigured() || !isAdminConfigured()) {
    return NextResponse.json({ error: "Supabase not configured." }, { status: 503 });
  }

  try {
    const { id } = await context.params;
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const admin = createAdminClient();
    const { data: campaign } = await admin
      .from("campaigns")
      .select("*")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (!campaign) {
      return NextResponse.json({ error: "Campaign not found." }, { status: 404 });
    }

    const remainingActions = Math.max(
      0,
      campaign.target_actions - campaign.completed_actions
    );
    const refundCoins = remainingActions * campaign.coins_per_action;

    const { error: delErr } = await admin
      .from("campaigns")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (delErr) {
      return NextResponse.json({ error: delErr.message }, { status: 400 });
    }

    let newCoins: number | undefined;
    if (refundCoins > 0) {
      const { data: profile } = await admin
        .from("profiles")
        .select("coins")
        .eq("id", user.id)
        .single();

      newCoins = (profile?.coins || 0) + refundCoins;
      await admin.from("profiles").update({ coins: newCoins }).eq("id", user.id);
      await admin.from("coin_transactions").insert({
        user_id: user.id,
        amount: refundCoins,
        type: "campaign_refund",
        description: `Cancelled "${campaign.title}": refunded ${refundCoins} unused coins`,
      });
    }

    return NextResponse.json({
      refunded: refundCoins,
      newCoins,
      message:
        refundCoins > 0
          ? `Campaign cancelled and ${refundCoins} coins refunded!`
          : "Campaign removed.",
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to cancel campaign";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
