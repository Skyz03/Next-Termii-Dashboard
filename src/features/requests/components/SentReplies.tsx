import { CheckCheckIcon } from "lucide-react";

import type { Request } from "@/core/lib/supabase/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/card";

import { formatDuration, type QueueItem } from "../queue";

type Props = {
  items: Request[];
  farmers: Record<string, QueueItem["farmer"]>;
  officerName?: string;
};

/** Replies an officer approved: closes the loop after Approve & Send. */
export function SentReplies({ items, farmers, officerName }: Props) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CheckCheckIcon className="size-4 text-emerald-600" />
          Recently sent
        </CardTitle>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing sent yet.</p>
        ) : (
          <ul className="divide-y">
            {items.map((r) => (
              <li key={r.id} className="space-y-0.5 py-2 first:pt-0 last:pb-0">
                <p className="text-sm font-medium">{farmers[r.farmer_id]?.name ?? "Unknown farmer"}</p>
                <p className="line-clamp-2 text-sm text-muted-foreground">{r.draft_reply}</p>
                <p className="text-xs text-muted-foreground">
                  {officerName ? `by ${officerName} · ` : ""}replied in{" "}
                  {formatDuration(Date.parse(r.approved_at!) - Date.parse(r.created_at))}
                </p>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
