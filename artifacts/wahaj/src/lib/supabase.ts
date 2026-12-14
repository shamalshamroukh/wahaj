import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { GoldWealthCategory } from "./gold-wealth";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey);

export type UserProfile = {
  id: string;
  email: string;
  full_name: string | null;
  preferred_language: "ar" | "en";
  created_at: string;
  updated_at: string;
};

export type GoldGoalRow = {
  id: string;
  user_id: string;
  monthly_income_kwd: number;
  monthly_obligations_kwd: number;
  target_weight_grams: number;
  target_karat: 24 | 22 | 21 | 18;
  duration_months: number;
  created_at: string;
  updated_at: string;
};

export type GoldGoalContributionRow = {
  id: string;
  goal_id: string;
  user_id: string;
  amount_kwd: number;
  created_at: string;
};

export type GoldWealthItemRow = {
  id: string;
  user_id: string;
  name: string;
  category: GoldWealthCategory;
  net_weight_grams: number;
  karat: 24 | 22 | 21 | 18;
  purchase_price_kwd: number;
  purchase_date: string;
  shop_name: string | null;
  notes: string | null;
  photo_path: string | null;
  receipt_path: string | null;
  created_at: string;
  updated_at: string;
};

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: UserProfile;
        Insert: {
          id: string;
          email: string;
          full_name?: string | null;
          preferred_language?: "ar" | "en";
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          email?: string;
          full_name?: string | null;
          preferred_language?: "ar" | "en";
          updated_at?: string;
        };
        Relationships: [];
      };
      gold_goals: {
        Row: GoldGoalRow;
        Insert: {
          id?: string;
          user_id?: string;
          monthly_income_kwd: number;
          monthly_obligations_kwd: number;
          target_weight_grams: number;
          target_karat: 24 | 22 | 21 | 18;
          duration_months: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          monthly_income_kwd?: number;
          monthly_obligations_kwd?: number;
          target_weight_grams?: number;
          target_karat?: 24 | 22 | 21 | 18;
          duration_months?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      gold_goal_contributions: {
        Row: GoldGoalContributionRow;
        Insert: {
          id?: string;
          goal_id: string;
          user_id?: string;
          amount_kwd: number;
          created_at?: string;
        };
        Update: {
          amount_kwd?: number;
        };
        Relationships: [];
      };
      gold_wealth_items: {
        Row: GoldWealthItemRow;
        Insert: {
          id?: string;
          user_id?: string;
          name: string;
          category: GoldWealthCategory;
          net_weight_grams: number;
          karat: 24 | 22 | 21 | 18;
          purchase_price_kwd: number;
          purchase_date: string;
          shop_name?: string | null;
          notes?: string | null;
          photo_path?: string | null;
          receipt_path?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          category?: GoldWealthCategory;
          net_weight_grams?: number;
          karat?: 24 | 22 | 21 | 18;
          purchase_price_kwd?: number;
          purchase_date?: string;
          shop_name?: string | null;
          notes?: string | null;
          photo_path?: string | null;
          receipt_path?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};

let supabaseClient: SupabaseClient<Database> | null = null;

export function getSupabase() {
  if (!supabaseUrl || !supabasePublishableKey) {
    throw new Error("Supabase environment variables are not configured.");
  }

  if (!supabaseClient) {
    supabaseClient = createClient<Database>(supabaseUrl, supabasePublishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
  return supabaseClient;
}
