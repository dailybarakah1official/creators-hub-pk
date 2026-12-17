export interface Profile {
  id: string;
  email: string;
  whatsapp_number: string;
  full_name: string;
  channel_name: string;
  coins: number;
  welcome_task_completed?: boolean;
  last_seen_at?: string;
  last_daily_checkin?: string | null;
  daily_streak?: number;
  is_banned?: boolean;
  membership_tier?: "free" | "pro";
  referral_code: string;
  referred_by: string | null;
  created_at: string;
}

export type CampaignType = "video" | "channel";

export interface Campaign {
  id: string;
  user_id: string;
  type: CampaignType;
  title: string;
  url: string;
  youtube_id: string;
  coins_per_action: number;
  target_actions: number;
  completed_actions: number;
  is_active: boolean;
  created_at: string;
  owner_channel?: string;
}

export interface AppSettings {
  id?: number;
  welcome_channel_url: string;
  welcome_video_url: string;
  welcome_bonus_coins: number;
  min_view_coins: number;
  view_coins_per_20s: number;
  like_coins: number;
  subscribe_coins: number;
  comment_coins: number;
}

export interface CoinTransaction {
  id: string;
  user_id: string;
  amount: number;
  type:
    | "signup_bonus"
    | "referral_bonus"
    | "watch_earn"
    | "subscribe_earn"
    | "campaign_spend"
    | "campaign_refund"
    | "daily_bonus"
    | "admin_gift"
    | "store_purchase";
  description: string;
  created_at: string;
}

export interface StoreOrder {
  id: string;
  user_id: string;
  package_name: string;
  amount_pkr: number;
  coins_amount: number;
  grants_pro: boolean;
  payment_method: "JazzCash" | "Easypaisa";
  trx_id: string;
  status: "pending" | "approved" | "rejected";
  created_at: string;
  user_email?: string;
}
