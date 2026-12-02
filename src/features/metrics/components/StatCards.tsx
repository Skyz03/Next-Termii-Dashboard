import { Card, CardContent } from "@/core/ui/card";
import { formatDuration } from "@/features/requests/queue";

import type { RegionStats } from "../stats";

export function StatCards({ stats }: { stats: RegionStats }) {
  const cards = [
    {
      label: "Open requests",
      value: String(stats.open),
      hint: stats.needsReview ? `${stats.needsReview} need review` : "none flagged for review",
    },
    {
      label: "Avg response time",
      value: stats.avgResponseMs === null ? "–" : formatDuration(stats.avgResponseMs),
      hint: `across ${stats.resolved} resolved`,
    },
    {
      label: "Resolved within 24h",
      value: stats.resolvedWithin24h === null ? "–" : `${Math.round(stats.resolvedWithin24h * 100)}%`,
      hint: "of resolved requests",
    },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {cards.map((c) => (
        <Card key={c.label} size="sm">
          <CardContent>
            <p className="text-sm text-muted-foreground">{c.label}</p>
            <p className="text-3xl font-semibold tabular-nums">{c.value}</p>
            <p className="text-xs text-muted-foreground">{c.hint}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
