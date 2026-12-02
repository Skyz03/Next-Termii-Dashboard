"use client";

import { useEffect, useState } from "react";

import type { QueueItem } from "../queue";
import { RequestCard } from "./RequestCard";

/** Items arrive pre-sorted (urgency, then waiting time). Phase 4 merges Realtime changes here. */
export function RequestQueue({ items, serverNow }: { items: QueueItem[]; serverNow: number }) {
  // Start from the server's clock to avoid hydration mismatches, then tick so waiting times stay live.
  const [now, setNow] = useState(serverNow);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-dashed p-10 text-center text-muted-foreground">
        All caught up. No open requests in this region.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {items.map((item) => (
        <RequestCard key={item.id} item={item} now={now} />
      ))}
    </div>
  );
}
