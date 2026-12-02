"use server";

import { z } from "zod";

import { MissingEnvError } from "@/core/lib/supabase/env";
import type { Request } from "@/core/lib/supabase/types";
import { FarmerNotFoundError, ingestInboundSms } from "@/features/requests/ingest";

import type { FarmerContext, TriageResult } from "./schema";
import { runTriage } from "./triage";

/** Classify a farmer SMS and draft a reply. Drafts only; never sends. */
export async function triageRequest(rawText: string, farmerContext: FarmerContext): Promise<TriageResult> {
  return runTriage(rawText, farmerContext);
}

export type SimulateState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "done"; request: Request; triageError?: string };

const simulateInput = z.object({
  farmerId: z.uuid({ message: "Pick a farmer" }),
  text: z.string().trim().min(2, "Type a message").max(480, "Keep it to a few SMS (480 chars)"),
});

/** Simulate page: insert a fake inbound SMS, triage it, and let Realtime push it to /after. */
export async function submitSimulatedSms(_prev: SimulateState, form: FormData): Promise<SimulateState> {
  const parsed = simulateInput.safeParse({ farmerId: form.get("farmerId"), text: form.get("text") });
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0]!.message };

  try {
    const result = await ingestInboundSms(parsed.data);
    return { status: "done", ...result };
  } catch (err) {
    if (err instanceof FarmerNotFoundError || err instanceof MissingEnvError) {
      return { status: "error", message: err.message };
    }
    console.error("[simulate] failed", err);
    return { status: "error", message: err instanceof Error ? err.message : "Something went wrong" };
  }
}
