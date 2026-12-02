// Pure helpers shared by the server page and the client queue (and Phase 4 Realtime merges).
import type { Status, Urgency } from "@/core/lib/domain";
import type { Farmer, Request } from "@/core/lib/supabase/types";

export type QueueItem = Request & { farmer: Pick<Farmer, "name" | "phone"> };

export const OPEN_STATUSES: readonly Status[] = ["new", "ai_drafted"];
export const isOpen = (r: Pick<Request, "status">) => OPEN_STATUSES.includes(r.status);

// Untriaged requests rank with "high": urgency is unknown until someone looks.
const URGENCY_RANK: Record<Urgency | "untriaged", number> = { high: 0, untriaged: 0, medium: 1, low: 2 };

/** Most urgent first; within the same urgency, longest waiting first. */
export function compareQueue(a: Request, b: Request) {
  const ua = URGENCY_RANK[a.urgency ?? "untriaged"];
  const ub = URGENCY_RANK[b.urgency ?? "untriaged"];
  if (ua !== ub) return ua - ub;
  return Date.parse(a.created_at) - Date.parse(b.created_at);
}

export function formatDuration(ms: number) {
  const mins = Math.max(0, Math.round(ms / 60_000));
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ${mins % 60}m`;
  return `${Math.floor(hours / 24)}d ${hours % 24}h`;
}
