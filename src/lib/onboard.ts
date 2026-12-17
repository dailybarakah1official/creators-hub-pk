import crypto from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";

function generateReferralCode(): string {
  return "CH" + crypto.randomBytes(3).toString("hex").toUpperCase();
}

export interface OnboardParams {
  userId: string;
  email: string;
  whatsappNumber?: string | null;
  fullName?: string;
  channelName?: string;
  referralCode?: string;
}

export async function onboardUser(params: OnboardParams) {
  const admin = createAdminClient();

  const { data: existingProfile, error: selectError } = await admin
    .from("profiles")
    .select("*")
    .eq("id", params.userId)
    .maybeSingle();

  if (selectError) {
    throw new Error(`Profile lookup failed: ${selectError.message}`);
  }

  if (existingProfile) {
    return { profile: existingProfile, created: false };
  }

  const refCodeInput = (params.referralCode || "").trim().toUpperCase();
  let referrerId: string | null = null;

  if (refCodeInput) {
    const { data: referrer } = await admin
      .from("profiles")
      .select("id, coins")
      .eq("referral_code", refCodeInput)
      .maybeSingle();

    if (referrer && referrer.id !== params.userId) {
      referrerId = referrer.id;
    }
  }

  let referralCode = generateReferralCode();
  for (let i = 0; i < 5; i++) {
    const { data: clash } = await admin
      .from("profiles")
      .select("id")
      .eq("referral_code", referralCode)
      .maybeSingle();
    if (!clash) break;
    referralCode = generateReferralCode();
  }

  const fullName = (params.fullName || "").trim().slice(0, 80) || "Creator";
  const channelName = (params.channelName || "").trim().slice(0, 80);

  const { data: newProfile, error: upsertError } = await admin
    .from("profiles")
    .upsert(
      {
        id: params.userId,
        email: params.email,
        whatsapp_number: params.whatsappNumber ?? "",
        full_name: fullName,
        channel_name: channelName,
        coins: 100,
        referral_code: referralCode,
        referred_by: referrerId,
      },
      { onConflict: "id" }
    )
    .select("*")
    .single();

  if (upsertError) {
    throw new Error(`Profile upsert failed: ${upsertError.message}`);
  }

  await admin.from("coin_transactions").insert({
    user_id: params.userId,
    amount: 100,
    type: "signup_bonus",
    description: "Welcome bonus: 100 starting coins for joining Creators Hub",
  });

  if (referrerId) {
    const { data: refProfile } = await admin
      .from("profiles")
      .select("coins")
      .eq("id", referrerId)
      .single();

    if (refProfile) {
      await admin
        .from("profiles")
        .update({ coins: refProfile.coins + 50 })
        .eq("id", referrerId);

      await admin.from("coin_transactions").insert({
        user_id: referrerId,
        amount: 50,
        type: "referral_bonus",
        description: `Referral bonus: ${fullName} joined using your invite link`,
      });
    }
  }

  return { profile: newProfile, created: true };
}
