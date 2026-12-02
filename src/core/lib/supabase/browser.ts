"use client";

import { createBrowserClient } from "@supabase/ssr";

import { publicSupabaseEnv } from "./env";
import type { Database } from "./types";

let client: ReturnType<typeof createBrowserClient<Database>> | undefined;

/** Publishable-key singleton for client components (read-only via RLS; used for Realtime). */
export function getBrowserSupabase() {
  if (!client) {
    const { url, publishableKey } = publicSupabaseEnv();
    client = createBrowserClient<Database>(url, publishableKey);
  }
  return client;
}
