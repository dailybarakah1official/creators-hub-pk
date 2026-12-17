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
    const [{ data: profile }, { data: transactions }, { count: referralsCount }] =
      await Promise.all([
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
      ]);

    return NextResponse.json({
      configured: true,
      profile,
      transactions: transactions || [],
      referralsCount: referralsCount || 0,
    });
  } catch {
    return NextResponse.json({ configured: true, profile: null }, { status: 500 });
  }
}
