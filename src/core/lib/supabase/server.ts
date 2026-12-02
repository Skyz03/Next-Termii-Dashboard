import "server-only";

import { createClient } from "@supabase/supabase-js";

import { publicSupabaseEnv, supabaseSecretKey } from "./env";
import type { Database } from "./types";

/**
 * Secret-key client for server components, server actions and route handlers.
 * Bypasses RLS, so it must never reach the browser (enforced by `server-only`).
 * The demo has no auth, so there is no per-user cookie session to forward.
 */
export function createServerSupabase() {
  const { url } = publicSupabaseEnv();
  return createClient<Database>(url, supabaseSecretKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
