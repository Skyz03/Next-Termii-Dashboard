import "server-only";

import { createServerSupabase } from "@/core/lib/supabase/server";
import type { Request } from "@/core/lib/supabase/types";
import { runTriage } from "@/features/triage/triage";

export class FarmerNotFoundError extends Error {
  constructor(lookup: string) {
    super(`No farmer found for ${lookup}`);
    this.name = "FarmerNotFoundError";
  }
}

type InboundSms = { text: string } & ({ farmerId: string } | { phone: string });

const normalisePhone = (p: string) => p.replace(/[^\d+]/g, "");

/**
 * The single inbound pipeline used by both the Simulate page and /api/inbound:
 *   1. insert as `new`        → Realtime INSERT (card appears on the After screen)
 *   2. run AI triage           (drafts only, never sends)
 *   3. update as `ai_drafted` → Realtime UPDATE (card fills in with tags and draft)
 * If triage fails the request stays `new` so an officer can still handle it.
 */
export async function ingestInboundSms(sms: InboundSms): Promise<{ request: Request; triageError?: string }> {
  const db = createServerSupabase();

  const farmers = await db.from("farmers").select("*");
  if (farmers.error) throw new Error(`farmers: ${farmers.error.message}`);
  const farmer =
    "farmerId" in sms
      ? farmers.data.find((f) => f.id === sms.farmerId)
      : farmers.data.find((f) => normalisePhone(f.phone) === normalisePhone(sms.phone));
  if (!farmer) throw new FarmerNotFoundError("farmerId" in sms ? `id ${sms.farmerId}` : `phone ${sms.phone}`);

  const region = await db.from("regions").select("name").eq("id", farmer.region_id).single();
  if (region.error) throw new Error(`regions: ${region.error.message}`);

  const inserted = await db
    .from("requests")
    .insert({ farmer_id: farmer.id, region_id: farmer.region_id, raw_text: sms.text })
    .select()
    .single();
  if (inserted.error) throw new Error(`insert request: ${inserted.error.message}`);

  try {
    const t = await runTriage(sms.text, {
      name: farmer.name,
      region: region.data.name,
      language: farmer.language,
    });
    const updated = await db
      .from("requests")
      .update({
        language: t.language,
        category: t.category,
        urgency: t.urgency,
        summary_en: t.summary_en,
        draft_reply: t.draft_reply,
        confidence: t.confidence,
        needs_review: t.needs_review,
        status: "ai_drafted",
      })
      .eq("id", inserted.data.id)
      .select()
      .single();
    if (updated.error) throw new Error(`update request: ${updated.error.message}`);
    return { request: updated.data };
  } catch (err) {
    const triageError = err instanceof Error ? err.message : String(err);
    console.error("[triage] failed, request left as 'new'", { id: inserted.data.id, triageError });
    return { request: inserted.data, triageError };
  }
}
