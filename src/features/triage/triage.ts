import { generateText, Output } from "ai";

import { triageModel } from "@/core/lib/ai";
import { LANGUAGES, SMS_MAX_CHARS } from "@/core/lib/domain";

import {
  type FarmerContext,
  needsReview,
  type TriageResult,
  triageOutputSchema,
  triageResultSchema,
} from "./schema";

const MAX_ATTEMPTS = 2;

const SYSTEM = `You triage SMS support requests from smallholder farmers for Termi, an agriculture programme in Africa.
Regional awareness officers review every result. You only DRAFT replies; a human approves and sends them.

Rules for draft_reply:
- Write in the same language the farmer used (Swahili, Hausa, French, English, ...).
- Hard limit: ${SMS_MAX_CHARS} characters, so it fits in one SMS. Short, plain words, no emojis.
- Be practical and kind. Do not name specific pesticide brands or doses; say "approved" products.
- For high urgency, say the regional officer will call today.
- Never claim anything has already been sent, delivered or done.

summary_en: English, 25 words or fewer, factual, for the officer.
confidence: honest. Below 0.6 if the message is vague, garbled, or the category or urgency is unclear.`;

function buildPrompt(rawText: string, farmer: FarmerContext, feedback?: string) {
  const profileLang = LANGUAGES[farmer.language as keyof typeof LANGUAGES] ?? farmer.language;
  return [
    `Farmer: ${farmer.name} (region: ${farmer.region}, profile language: ${profileLang})`,
    `Message: """${rawText}"""`,
    feedback ? `\nYour previous answer was rejected: ${feedback}. Fix it.` : "",
  ].join("\n");
}

/** Last resort if the model keeps overrunning the SMS limit: cut at a word boundary. */
function clampSms(text: string) {
  if (text.length <= SMS_MAX_CHARS) return text;
  const cut = text.slice(0, SMS_MAX_CHARS - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")).trimEnd()}…`;
}

/**
 * Classifies a farmer SMS and drafts a reply. Never sends anything.
 * Every input and output is logged to the console for the demo.
 */
export async function runTriage(rawText: string, farmer: FarmerContext): Promise<TriageResult> {
  const started = Date.now();
  console.log("[triage] input", { rawText, farmer });

  let feedback: string | undefined;
  let last: ReturnType<typeof triageOutputSchema.parse> | undefined;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const { output } = await generateText({
      model: triageModel(),
      system: SYSTEM,
      prompt: buildPrompt(rawText, farmer, feedback),
      output: Output.object({ schema: triageOutputSchema }),
      temperature: 0.2,
    });
    last = output;

    const checked = triageResultSchema.safeParse(output);
    if (checked.success) {
      const result = { ...checked.data, needs_review: needsReview(checked.data.confidence) };
      console.log("[triage] output", { attempt, ms: Date.now() - started, result });
      return result;
    }
    feedback = checked.error.issues.map((i) => i.message).join("; ");
    console.warn("[triage] rule check failed", { attempt, feedback, output });
  }

  // Still breaking the rules after retries: repair it and force human review.
  const repaired: TriageResult = {
    ...last!,
    summary_en: last!.summary_en.split(/\s+/).slice(0, 25).join(" "),
    draft_reply: clampSms(last!.draft_reply),
    needs_review: true,
  };
  console.log("[triage] output (repaired)", { ms: Date.now() - started, result: repaired });
  return repaired;
}
