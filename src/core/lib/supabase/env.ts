export class MissingEnvError extends Error {
  constructor(public readonly names: string[]) {
    super(`Missing environment variables: ${names.join(", ")}. Copy .env.example to .env.local.`);
    this.name = "MissingEnvError";
  }
}

// NEXT_PUBLIC_* must be referenced literally so Next.js can inline them in the browser bundle.
// Uses Supabase's new API keys: a publishable key (sb_publishable_…) replaces the legacy anon key.
export function publicSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const missing = [
    !url && "NEXT_PUBLIC_SUPABASE_URL",
    !publishableKey && "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  ].filter((n): n is string => Boolean(n));
  if (missing.length || !url || !publishableKey) throw new MissingEnvError(missing);
  return { url, publishableKey };
}

/**
 * Server-only secret key (sb_secret_…), which bypasses RLS. The legacy
 * service_role JWT is accepted as a fallback.
 */
export function supabaseSecretKey() {
  const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new MissingEnvError(["SUPABASE_SECRET_KEY"]);
  return key;
}
