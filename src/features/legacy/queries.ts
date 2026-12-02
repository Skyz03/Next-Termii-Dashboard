import "server-only";

import { createServerSupabase } from "@/core/lib/supabase/server";

export type DeliveryTotals = { sent: number; delivered: number; failed: number; campaigns: number };

export type RawReply = { id: string; phone: string; text: string; receivedAt: string };

export async function getDeliveryTotals(): Promise<DeliveryTotals> {
  const db = createServerSupabase();
  const { data, error } = await db
    .from("campaign_messages")
    .select("sent_count, delivered_count, failed_count");
  if (error) throw new Error(`campaign_messages: ${error.message}`);

  return data.reduce<DeliveryTotals>(
    (acc, m) => ({
      sent: acc.sent + m.sent_count,
      delivered: acc.delivered + m.delivered_count,
      failed: acc.failed + m.failed_count,
      campaigns: acc.campaigns + 1,
    }),
    { sent: 0, delivered: 0, failed: 0, campaigns: 0 },
  );
}

/** Replies exactly as the old system stored them: a phone number and raw text. Nothing else. */
export async function getRawReplies(): Promise<RawReply[]> {
  const db = createServerSupabase();
  const [requests, farmers] = await Promise.all([
    db.from("requests").select("id, farmer_id, raw_text, created_at"),
    db.from("farmers").select("id, phone"),
  ]);
  if (requests.error) throw new Error(`requests: ${requests.error.message}`);
  if (farmers.error) throw new Error(`farmers: ${farmers.error.message}`);

  const phoneById = new Map(farmers.data.map((f) => [f.id, f.phone]));
  // No ORDER BY on purpose: the legacy inbox just dumps rows in storage order.
  return requests.data.map((r) => ({
    id: r.id,
    phone: phoneById.get(r.farmer_id) ?? "unknown",
    text: r.raw_text,
    receivedAt: r.created_at,
  }));
}
