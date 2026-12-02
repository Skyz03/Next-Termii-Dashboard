import { z } from "zod";

import { CATEGORIES, REVIEW_THRESHOLD, SMS_MAX_CHARS, URGENCIES } from "@/core/lib/domain";

const wordCount = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

/**
 * Shape the model is asked to produce. The descriptions become part of the JSON
 * schema sent to the model, so they double as instructions.
 */
export const triageOutputSchema = z.object({
  category: z
    .enum(CATEGORIES)
    .describe("pest = insects, disease, animals damaging crops; seed = buying, quality or germination of seed/planting material; advice = agronomy, weather, timing, fertilizer, storage; other = anything else"),
  urgency: z
    .enum(URGENCIES)
    .describe("high = active crop loss or time-critical (spreading pest, disaster, planting window closing); medium = needs an answer within days; low = general question or thanks"),
  language: z
    .string()
    .regex(/^[a-z]{2}$/)
    .describe("ISO 639-1 code of the language the farmer wrote in, e.g. sw, ha, fr, en"),
  summary_en: z
    .string()
    .min(1)
    .describe("Neutral English summary for the officer, 25 words or fewer"),
  draft_reply: z
    .string()
    .min(1)
    .describe(`SMS reply to the farmer in the farmer's language, at most ${SMS_MAX_CHARS} characters including spaces`),
  confidence: z
    .number()
    .min(0)
    .max(1)
    .describe("How confident you are in the category, urgency and reply, from 0 to 1. Use below 0.6 when the message is vague or ambiguous."),
});

/** Business rules applied after generation. Failing these triggers a retry. */
export const triageResultSchema = triageOutputSchema.extend({
  summary_en: triageOutputSchema.shape.summary_en.refine((s) => wordCount(s) <= 25, {
    message: "summary_en must be 25 words or fewer",
  }),
  draft_reply: triageOutputSchema.shape.draft_reply.max(SMS_MAX_CHARS, {
    message: `draft_reply must be at most ${SMS_MAX_CHARS} characters`,
  }),
});

export type TriageResult = z.infer<typeof triageResultSchema> & {
  /** True when confidence < REVIEW_THRESHOLD or the output had to be repaired. */
  needs_review: boolean;
};

export const needsReview = (confidence: number) => confidence < REVIEW_THRESHOLD;

export type FarmerContext = {
  name: string;
  region: string;
  /** Language on the farmer's profile, a hint only; the message itself wins. */
  language: string;
};
