import type { Request } from "@/core/lib/supabase/types";

import { isOpen } from "@/features/requests/queue";

export type RegionStats = {
  open: number;
  needsReview: number;
  /** Mean time from arrival to approval, over resolved requests. Null if none resolved. */
  avgResponseMs: number | null;
  /** Share of resolved requests approved within 24h, 0–1. Null if none resolved. */
  resolvedWithin24h: number | null;
  resolved: number;
};

const DAY_MS = 24 * 60 * 60 * 1000;

export function computeStats(requests: Request[]): RegionStats {
  const open = requests.filter(isOpen);
  const responseTimes = requests
    .filter((r) => r.approved_at)
    .map((r) => Date.parse(r.approved_at!) - Date.parse(r.created_at));

  return {
    open: open.length,
    needsReview: open.filter((r) => r.needs_review).length,
    resolved: responseTimes.length,
    avgResponseMs: responseTimes.length ? responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length : null,
    resolvedWithin24h: responseTimes.length
      ? responseTimes.filter((ms) => ms <= DAY_MS).length / responseTimes.length
      : null,
  };
}
