import { createGoogleGenerativeAI } from "@ai-sdk/google";
import type { LanguageModel } from "ai";

/**
 * Single place that decides which LLM the app uses. Swap the provider here
 * (e.g. @ai-sdk/anthropic, @ai-sdk/openai) without touching feature code.
 */
const DEFAULT_MODEL = "gemini-3.5-flash-lite";

export function triageModel(): LanguageModel {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("Missing GEMINI_API_KEY. Add it to .env.local.");

  const google = createGoogleGenerativeAI({ apiKey });
  return google(process.env.GEMINI_MODEL || DEFAULT_MODEL);
}
