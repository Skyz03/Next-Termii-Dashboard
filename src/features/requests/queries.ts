import "server-only";

import { createServerSupabase } from "@/core/lib/supabase/server";
import type { Officer, Region, Request } from "@/core/lib/supabase/types";

import { compareQueue, OPEN_STATUSES, type QueueItem } from "./queue";

export async function getRegions(): Promise<Region[]> {
  const { data, error } = await createServerSupabase().from("regions").select("*").order("name");
  if (error) throw new Error(`regions: ${error.message}`);
  return data;
}

/** Light projection of every request, for the programme-wide map and season chart. */
export async function getProgrammeRequests() {
  const { data, error } = await createServerSupabase()
    .from("requests")
    .select("region_id, status, urgency, category, created_at");
  if (error) throw new Error(`requests: ${error.message}`);
  return data;
}

export type RegionDashboard = {
  officer: Officer | null;
  queue: QueueItem[];
  /** Region farmers by id, so the client can label rows that arrive over Realtime. */
  farmers: Record<string, QueueItem["farmer"]>;
  /** Every request in the region (open and resolved), for stats and charts. */
  all: Request[];
};

export async function getRegionDashboard(regionId: string): Promise<RegionDashboard> {
  const db = createServerSupabase();
  const [requests, farmers, officer] = await Promise.all([
    db.from("requests").select("*").eq("region_id", regionId),
    db.from("farmers").select("id, name, phone").eq("region_id", regionId),
    db.from("officers").select("*").eq("region_id", regionId).limit(1).maybeSingle(),
  ]);
  if (requests.error) throw new Error(`requests: ${requests.error.message}`);
  if (farmers.error) throw new Error(`farmers: ${farmers.error.message}`);
  if (officer.error) throw new Error(`officers: ${officer.error.message}`);

  const farmerById = new Map(farmers.data.map((f) => [f.id, f]));
  const queue = requests.data
    .filter((r) => OPEN_STATUSES.includes(r.status))
    .sort(compareQueue)
    .map((r) => ({ ...r, farmer: farmerById.get(r.farmer_id) ?? { name: "Unknown farmer", phone: "" } }));

  return {
    officer: officer.data,
    queue,
    farmers: Object.fromEntries(farmers.data.map(({ id, name, phone }) => [id, { name, phone }])),
    all: requests.data,
  };
}
