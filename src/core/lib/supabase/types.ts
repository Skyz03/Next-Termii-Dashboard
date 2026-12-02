// Hand-written to mirror supabase/migrations/0001_init.sql.
// Can be replaced with `supabase gen types typescript` output later.

import type { Category, Status, Urgency } from "@/core/lib/domain";

type Table<Row, Insert> = {
  Row: Row;
  Insert: Insert;
  Update: Partial<Insert>;
  Relationships: [];
};

export type Region = { id: string; name: string; lat: number; lng: number };

export type Officer = { id: string; name: string; region_id: string };

export type Farmer = {
  id: string;
  name: string;
  phone: string;
  region_id: string;
  language: string;
};

export type Request = {
  id: string;
  farmer_id: string;
  region_id: string;
  raw_text: string;
  language: string | null;
  category: Category | null;
  urgency: Urgency | null;
  summary_en: string | null;
  draft_reply: string | null;
  confidence: number | null;
  needs_review: boolean;
  status: Status;
  created_at: string;
  approved_at: string | null;
  approved_by: string | null;
};

export type CampaignMessage = {
  id: string;
  region_id: string;
  body: string;
  sent_count: number;
  delivered_count: number;
  failed_count: number;
  sent_at: string;
};

type WithOptional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;

export type Database = {
  public: {
    Tables: {
      regions: Table<Region, WithOptional<Region, "id">>;
      officers: Table<Officer, WithOptional<Officer, "id">>;
      farmers: Table<Farmer, WithOptional<Farmer, "id">>;
      requests: Table<
        Request,
        WithOptional<
          Request,
          | "id"
          | "language"
          | "category"
          | "urgency"
          | "summary_en"
          | "draft_reply"
          | "confidence"
          | "needs_review"
          | "status"
          | "created_at"
          | "approved_at"
          | "approved_by"
        >
      >;
      campaign_messages: Table<
        CampaignMessage,
        WithOptional<
          CampaignMessage,
          "id" | "sent_count" | "delivered_count" | "failed_count" | "sent_at"
        >
      >;
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: {
      request_category: Category;
      request_urgency: Urgency;
      request_status: Status;
    };
    CompositeTypes: { [_ in never]: never };
  };
};
