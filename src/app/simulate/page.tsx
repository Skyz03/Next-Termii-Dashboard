import type { Metadata } from "next";

import { createServerSupabase } from "@/core/lib/supabase/server";
import { SetupNotice } from "@/core/ui/setup-notice";
import { type FarmerOption, SimulateForm } from "@/features/triage/components/SimulateForm";

export const metadata: Metadata = { title: "Simulate SMS · Termi" };
export const dynamic = "force-dynamic";

async function getFarmerOptions(): Promise<FarmerOption[]> {
  const db = createServerSupabase();
  const [farmers, regions] = await Promise.all([
    db.from("farmers").select("id, name, phone, language, region_id").order("name"),
    db.from("regions").select("id, name").order("name"),
  ]);
  if (farmers.error) throw new Error(`farmers: ${farmers.error.message}`);
  if (regions.error) throw new Error(`regions: ${regions.error.message}`);

  const regionName = new Map(regions.data.map((r) => [r.id, r.name]));
  return farmers.data
    .map(({ region_id, ...f }) => ({ ...f, region: regionName.get(region_id) ?? "Unknown" }))
    .sort((a, b) => a.region.localeCompare(b.region));
}

export default async function SimulatePage() {
  let farmers: FarmerOption[];
  try {
    farmers = await getFarmerOptions();
  } catch (error) {
    return (
      <main className="p-6">
        <SetupNotice error={error} />
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Simulate an incoming SMS</h1>
        <p className="text-muted-foreground">
          Pretend to be a farmer. The message is saved, triaged by AI, and pushed live to the officer dashboard.
        </p>
      </div>
      <SimulateForm farmers={farmers} />
    </main>
  );
}
