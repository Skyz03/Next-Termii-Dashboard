"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { SMS_MAX_CHARS } from "@/core/lib/domain";
import { createServerSupabase } from "@/core/lib/supabase/server";

import { retriageStoredRequest } from "./ingest";

export type ActionResult = { ok: true } | { ok: false; message: string };

const approveInput = z.object({
  requestId: z.uuid(),
  reply: z
    .string()
    .trim()
    .min(1, "Reply can't be empty")
    .max(SMS_MAX_CHARS, `Reply must fit in one SMS (${SMS_MAX_CHARS} characters)`),
});

/**
 * Human-in-the-loop step: the officer approves the (possibly edited) draft.
 * Real SMS delivery is out of scope, so "send" is simulated and logged.
 */
export async function approveAndSend(requestId: string, reply: string): Promise<ActionResult> {
  const parsed = approveInput.safeParse({ requestId, reply });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]!.message };

  const db = createServerSupabase();
  const request = await db.from("requests").select("id, region_id, status, farmer_id").eq("id", requestId).single();
  if (request.error) return { ok: false, message: "Request not found" };
  if (request.data.status === "sent") return { ok: false, message: "Already sent" };

  // No auth in the demo: the approver is the region's officer.
  const officer = await db.from("officers").select("id, name").eq("region_id", request.data.region_id).limit(1).maybeSingle();

  const { error } = await db
    .from("requests")
    .update({
      draft_reply: parsed.data.reply,
      status: "sent",
      approved_at: new Date().toISOString(),
      approved_by: officer.data?.id ?? null,
    })
    .eq("id", requestId);
  if (error) return { ok: false, message: error.message };

  console.log("[sms] simulated send (no real SMS)", {
    requestId,
    approvedBy: officer.data?.name,
    reply: parsed.data.reply,
  });
  revalidatePath("/after");
  return { ok: true };
}

export async function retriage(requestId: string): Promise<ActionResult> {
  if (!z.uuid().safeParse(requestId).success) return { ok: false, message: "Invalid request" };
  const { triageError } = await retriageStoredRequest(requestId);
  revalidatePath("/after");
  return triageError ? { ok: false, message: `Triage failed: ${triageError}` } : { ok: true };
}
