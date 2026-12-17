import { NextRequest, NextResponse } from "next/server";
import { createAdminClient, isAdminConfigured } from "@/lib/supabase/admin";
import { normalizePakistaniWhatsApp } from "@/lib/youtube";

export async function POST(req: NextRequest) {
  if (!isAdminConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured yet." },
      { status: 503 }
    );
  }

  try {
    const { identifier } = await req.json();
    const raw = String(identifier || "").trim();

    if (!raw) {
      return NextResponse.json({ error: "Email or WhatsApp number is required." }, { status: 400 });
    }

    if (raw.includes("@")) {
      return NextResponse.json({ email: raw.toLowerCase() });
    }

    const normalized = normalizePakistaniWhatsApp(raw);
    if (!normalized) {
      return NextResponse.json(
        { error: "Enter a valid Email or Pakistani WhatsApp number (e.g. 03001234567)." },
        { status: 400 }
      );
    }

    const admin = createAdminClient();
    const { data: profile } = await admin
      .from("profiles")
      .select("email")
      .eq("whatsapp_number", normalized)
      .maybeSingle();

    if (!profile?.email) {
      return NextResponse.json(
        { error: "No account found with this WhatsApp number." },
        { status: 404 }
      );
    }

    return NextResponse.json({ email: profile.email });
  } catch {
    return NextResponse.json({ error: "Could not resolve login identifier." }, { status: 500 });
  }
}
