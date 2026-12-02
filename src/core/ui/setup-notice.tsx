import { MissingEnvError } from "@/core/lib/supabase/env";

/** Shown instead of a crash when Supabase isn't configured yet. */
export function SetupNotice({ error }: { error: unknown }) {
  const message =
    error instanceof MissingEnvError
      ? error.message
      : `Could not load data: ${error instanceof Error ? error.message : String(error)}`;

  return (
    <div className="mx-auto max-w-xl rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
      <p className="font-medium">Demo data isn&apos;t available</p>
      <p className="mt-1">{message}</p>
      <p className="mt-2">
        Run <code>supabase/migrations/0001_init.sql</code> in your Supabase project, then{" "}
        <code>npm run db:seed</code>.
      </p>
    </div>
  );
}
