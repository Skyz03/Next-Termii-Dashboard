import { NextResponse } from "next/server";
import { z } from "zod";

import { MissingEnvError } from "@/core/lib/supabase/env";
import { FarmerNotFoundError, ingestInboundSms } from "@/features/requests/ingest";

/**
 * Webhook-style endpoint an SMS gateway would call for each inbound message.
 *
 *   curl -X POST localhost:3000/api/inbound \
 *     -H 'content-type: application/json' \
 *     -d '{"phone":"+254 712 345 678","text":"Viwavi jeshi wamevamia shamba"}'
 */
const body = z.object({
  phone: z.string().min(5),
  text: z.string().trim().min(1).max(480),
});

export async function POST(req: Request) {
  const json: unknown = await req.json().catch(() => null);
  const parsed = body.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Expected JSON { phone, text }", issues: parsed.error.issues }, { status: 400 });
  }

  try {
    const { request, triageError } = await ingestInboundSms(parsed.data);
    return NextResponse.json({ request, triageError }, { status: 201 });
  } catch (err) {
    if (err instanceof FarmerNotFoundError) return NextResponse.json({ error: err.message }, { status: 404 });
    if (err instanceof MissingEnvError) return NextResponse.json({ error: err.message }, { status: 503 });
    console.error("[inbound] failed", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
