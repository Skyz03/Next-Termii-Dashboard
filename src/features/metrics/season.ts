import type { Category } from "@/core/lib/domain";
import type { Region, Request } from "@/core/lib/supabase/types";

import { isOpen } from "@/features/requests/queue";

export type SeasonRow = { label: string; total: number } & Record<Category, number>;

const DAY = 86_400_000;
const BUCKET_DAYS = 14;
const MAX_BUCKETS = 9; // about 18 weeks, the length of the seeded season

/** Triaged requests per category in two-week buckets, oldest first, ending today. */
export function requestsBySeason(requests: Pick<Request, "category" | "created_at">[], now = Date.now()): SeasonRow[] {
  const fmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
  const end = now;
  const rows: SeasonRow[] = Array.from({ length: MAX_BUCKETS }, (_, i) => {
    const start = end - (MAX_BUCKETS - i) * BUCKET_DAYS * DAY;
    return { label: fmt.format(start), total: 0, pest: 0, seed: 0, advice: 0, other: 0 };
  });

  for (const r of requests) {
    if (!r.category) continue; // untriaged: no category yet
    const ageBuckets = Math.floor((end - Date.parse(r.created_at)) / (BUCKET_DAYS * DAY));
    const row = rows[MAX_BUCKETS - 1 - ageBuckets];
    if (!row) continue; // older than the window
    row[r.category] += 1;
    row.total += 1;
  }
  return rows;
}

export type RegionDemand = Pick<Region, "id" | "name" | "lat" | "lng"> & { open: number; high: number };

export function demandByRegion(
  regions: Region[],
  requests: Pick<Request, "region_id" | "status" | "urgency">[],
): RegionDemand[] {
  return regions.map((region) => {
    const open = requests.filter((r) => r.region_id === region.id && isOpen(r));
    return { ...region, open: open.length, high: open.filter((r) => r.urgency === "high").length };
  });
}

