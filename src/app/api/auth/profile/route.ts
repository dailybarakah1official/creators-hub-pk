import { NextResponse } from "next/server";
import { createServerSupabaseClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import { createAdminClient, isAdminConfigured } from "@/lib/supabase/admin";

export async function GET() {
  if (!isSupabaseServerConfigured() || !isAdminConfigured()) {
    return NextResponse.json({ configured: false, profile: null }, { status: 200 });
  }

  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ configured: true, profile: null }, { status: 200 });
    }

    const admin = createAdminClient();
    // Touch last_seen_at so Admin Panel can track active/logged-in users
    await admin
      .from("profiles")
      .update({ last_seen_at: new Date().toISOString() })
      .eq("id", user.id);

    const [
      { data: profile },
      { data: transactions },
      { count: referralsCount },
      { data: myCampaigns },
      { count: watchCount },
      { count: subscribeCount },
    ] = await Promise.all([
      admin.from("profiles").select("*").eq("id", user.id).maybeSingle(),
      admin
        .from("coin_transactions")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(15),
      admin
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("referred_by", user.id),
      admin
        .from("campaigns")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(5),
      admin
        .from("watch_logs")
        .select("id", { count: "exact", head: true })
        .eq("watcher_id", user.id),
      admin
        .from("subscribe_logs")
        .select("id", { count: "exact", head: true })
        .eq("subscriber_id", user.id),
    ]);

    return NextResponse.json({
      configured: true,
      profile,
      transactions: transactions || [],
      referralsCount: referralsCount || 0,
      myCampaigns: myCampaigns || [],
      stats: {
        watchCount: watchCount || 0,
        subscribeCount: subscribeCount || 0,
      },
    });
  } catch {
    return NextResponse.json({ configured: true, profile: null }, { status: 500 });
  }
}
