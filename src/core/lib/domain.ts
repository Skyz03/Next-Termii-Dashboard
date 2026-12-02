// Shared domain vocabulary. The Zod triage schema and the DB types build on these.

export const CATEGORIES = ["pest", "seed", "advice", "other"] as const;
export type Category = (typeof CATEGORIES)[number];

export const URGENCIES = ["low", "medium", "high"] as const;
export type Urgency = (typeof URGENCIES)[number];

export const STATUSES = ["new", "ai_drafted", "approved", "sent"] as const;
export type Status = (typeof STATUSES)[number];

export const LANGUAGES = {
  en: "English",
  sw: "Swahili",
  ha: "Hausa",
  fr: "French",
} as const;
export type LanguageCode = keyof typeof LANGUAGES;

/** Triage results below this confidence get a "needs review" flag. */
export const REVIEW_THRESHOLD = 0.6;

/** A single GSM SMS segment. Draft replies must fit inside it. */
export const SMS_MAX_CHARS = 160;
