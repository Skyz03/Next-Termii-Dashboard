"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import { CATEGORIES, type Category } from "@/core/lib/domain";
import { getBrowserSupabase } from "@/core/lib/supabase/browser";
import type { Request } from "@/core/lib/supabase/types";
import { cn } from "@/core/lib/utils";
import { Button } from "@/core/ui/button";

import { compareQueue, isOpen, type QueueItem } from "../queue";
import { RequestCard } from "./RequestCard";

type Props = {
  items: QueueItem[];
  serverNow: number;
  regionId: string;
  farmers: Record<string, QueueItem["farmer"]>;
};

type LiveStatus = "connecting" | "live" | "offline";

const UNKNOWN_FARMER = { name: "Unknown farmer", phone: "" };

type Filter = "all" | "high" | "review" | Category;

const FILTER_LABELS: Record<Filter, string> = {
  all: "All",
  high: "High urgency",
  review: "Needs review",
  pest: "Pest",
  seed: "Seed",
  advice: "Advice",
  other: "Other",
};

function matches(item: QueueItem, filter: Filter) {
  if (filter === "all") return true;
  if (filter === "high") return item.urgency === "high";
  if (filter === "review") return item.needs_review;
  return item.category === filter;
}

/**
 * Open requests for one region, kept live with Supabase Realtime:
 * rows are merged in instantly, then a debounced router.refresh() brings
 * the server-rendered stats, map and chart up to date.
 */
export function RequestQueue({ items, serverNow, regionId, farmers }: Props) {
  const router = useRouter();

  // Start from the server's clock to avoid hydration mismatches, then tick so waiting times stay live.
  const [now, setNow] = useState(serverNow);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  // Rows received over Realtime since the last server render. A fresh server render supersedes them.
  const [live, setLive] = useState<Map<string, Request>>(() => new Map());
  const [renderedItems, setRenderedItems] = useState(items);
  if (items !== renderedItems) {
    setRenderedItems(items);
    setLive(new Map());
  }
  // Ids that arrived live during this visit, highlighted as "New".
  const [arrived, setArrived] = useState<Set<string>>(() => new Set());
  const [status, setStatus] = useState<LiveStatus>("connecting");

  const refreshTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // Ids already on screen, read inside the Realtime callback without resubscribing.
  const knownIds = useRef(new Set<string>());
  useEffect(() => {
    knownIds.current = new Set([...items.map((i) => i.id), ...live.keys()]);
  }, [items, live]);

  useEffect(() => {
    const supabase = getBrowserSupabase();
    const channel = supabase
      .channel(`requests:${regionId}`)
      .on<Request>(
        "postgres_changes",
        { event: "*", schema: "public", table: "requests", filter: `region_id=eq.${regionId}` },
        (payload) => {
          if (payload.eventType === "DELETE") return;
          const row = payload.new;
          setLive((m) => new Map(m).set(row.id, row));
          // An UPDATE for an unseen id also counts as an arrival: Realtime can miss the INSERT
          // in the first second or two after subscribing.
          if (payload.eventType === "INSERT" || !knownIds.current.has(row.id)) {
            setArrived((s) => new Set(s).add(row.id));
          }
          clearTimeout(refreshTimer.current);
          refreshTimer.current = setTimeout(() => router.refresh(), 600);
        },
      )
      .subscribe((s) => setStatus(s === "SUBSCRIBED" ? "live" : "offline"));

    return () => {
      clearTimeout(refreshTimer.current);
      void supabase.removeChannel(channel);
    };
  }, [regionId, router]);

  const queue = useMemo(() => {
    const byId = new Map<string, QueueItem>(items.map((i) => [i.id, i]));
    for (const row of live.values()) {
      const farmer = farmers[row.farmer_id] ?? byId.get(row.id)?.farmer ?? UNKNOWN_FARMER;
      byId.set(row.id, { ...row, farmer });
    }
    return [...byId.values()].filter(isOpen).sort(compareQueue);
  }, [items, live, farmers]);

  const [filter, setFilter] = useState<Filter>("all");
  // Live arrivals always show, so a filter can never hide the Realtime moment in the demo.
  const visible = queue.filter((i) => matches(i, filter) || arrived.has(i.id));
  const chips = (["all", "high", "review", ...CATEGORIES] as Filter[])
    .map((f) => ({ f, count: queue.filter((i) => matches(i, f)).length }))
    .filter(({ f, count }) => count > 0 || f === "all" || f === filter);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-sm">
        <h2 className="text-lg font-semibold">
          Request queue{" "}
          <span className="font-normal text-muted-foreground">
            ({filter === "all" ? queue.length : `${visible.length} of ${queue.length}`})
          </span>
        </h2>
        <LiveIndicator status={status} />
      </div>
      <p className="text-sm text-muted-foreground">
        Sorted by urgency, then waiting time. The AI drafts; you approve every reply.
      </p>

      {queue.length > 0 && (
        <div role="group" aria-label="Filter queue" className="flex flex-wrap gap-1 rounded-xl bg-muted p-1">
          {chips.map(({ f, count }) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className={cn(
                "rounded-lg px-2.5 py-1 text-sm transition-colors",
                filter === f ? "bg-background font-medium shadow-sm" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {FILTER_LABELS[f]} <span className="tabular-nums text-muted-foreground">{count}</span>
            </button>
          ))}
        </div>
      )}

      {queue.length === 0 ? (
        <div className="rounded-xl border border-dashed p-10 text-center text-muted-foreground">
          All caught up. No open requests in this region.
        </div>
      ) : visible.length === 0 ? (
        <div className="space-y-3 rounded-xl border border-dashed p-10 text-center text-muted-foreground">
          <p>No requests match this filter.</p>
          <Button variant="outline" onClick={() => setFilter("all")}>
            Show all
          </Button>
        </div>
      ) : (
        visible.map((item) => <RequestCard key={item.id} item={item} now={now} isNew={arrived.has(item.id)} />)
      )}
    </div>
  );
}

function LiveIndicator({ status }: { status: LiveStatus }) {
  const label = { connecting: "Connecting…", live: "Live", offline: "Offline: refresh to update" }[status];
  return (
    <span className="flex items-center gap-1.5 text-xs text-muted-foreground" aria-live="polite">
      <span
        className={cn(
          "size-2 rounded-full",
          status === "live" && "animate-pulse bg-emerald-500",
          status === "connecting" && "bg-amber-400",
          status === "offline" && "bg-muted-foreground",
        )}
      />
      {label}
    </span>
  );
}
