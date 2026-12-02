import "server-only";

import { createServerSupabase } from "@/core/lib/supabase/server";
import type { Farmer, Request } from "@/core/lib/supabase/types";
import { runTriage } from "@/features/triage/triage";

export class FarmerNotFoundError extends Error {
  constructor(lookup: string) {
    super(`No farmer found for ${lookup}`);
    this.name = "FarmerNotFoundError";
  }
}

type Db = ReturnType<typeof createServerSupabase>;
type InboundSms = { text: string } & ({ farmerId: string } | { phone: string });
type IngestResult = { request: Request; triageError?: string };

const normalisePhone = (p: string) => p.replace(/[^\d+]/g, "");

async function regionName(db: Db, regionId: string) {
  const { data, error } = await db.from("regions").select("name").eq("id", regionId).single();
  if (error) throw new Error(`regions: ${error.message}`);
  return data.name;
}

/** Runs AI triage on a stored request and writes the result back as `ai_drafted`. */
async function triageStored(db: Db, request: Request, farmer: Farmer): Promise<IngestResult> {
  try {
    const t = await runTriage(request.raw_text, {
      name: farmer.name,
      region: await regionName(db, farmer.region_id),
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
      .eq("id", request.id)
      .select()
      .single();
    if (updated.error) throw new Error(`update request: ${updated.error.message}`);
    return { request: updated.data };
  } catch (err) {
    const triageError = err instanceof Error ? err.message : String(err);
    console.error("[triage] failed, request left as 'new'", { id: request.id, triageError });
    return { request, triageError };
  }
}

/**
 * The single inbound pipeline used by both the Simulate page and /api/inbound:
 *   1. insert as `new`        → Realtime INSERT (card appears on the After screen)
 *   2. run AI triage           (drafts only, never sends)
 *   3. update as `ai_drafted` → Realtime UPDATE (card fills in with tags and draft)
 * If triage fails the request stays `new` so an officer can still handle it.
 */
export async function ingestInboundSms(sms: InboundSms): Promise<IngestResult> {
  const db = createServerSupabase();

  const farmers = await db.from("farmers").select("*");
  if (farmers.error) throw new Error(`farmers: ${farmers.error.message}`);
  const farmer =
    "farmerId" in sms
      ? farmers.data.find((f) => f.id === sms.farmerId)
      : farmers.data.find((f) => normalisePhone(f.phone) === normalisePhone(sms.phone));
  if (!farmer) throw new FarmerNotFoundError("farmerId" in sms ? `id ${sms.farmerId}` : `phone ${sms.phone}`);

  const inserted = await db
    .from("requests")
    .insert({ farmer_id: farmer.id, region_id: farmer.region_id, raw_text: sms.text })
    .select()
    .single();
  if (inserted.error) throw new Error(`insert request: ${inserted.error.message}`);

  return triageStored(db, inserted.data, farmer);
}

/** Re-runs triage for a request that is still `new` (seeded, or triage failed earlier). */
export async function retriageStoredRequest(requestId: string): Promise<IngestResult> {
  const db = createServerSupabase();
  const request = await db.from("requests").select("*").eq("id", requestId).single();
  if (request.error) throw new Error(`request: ${request.error.message}`);
  const farmer = await db.from("farmers").select("*").eq("id", request.data.farmer_id).single();
  if (farmer.error) throw new Error(`farmer: ${farmer.error.message}`);
  return triageStored(db, request.data, farmer.data);
}
