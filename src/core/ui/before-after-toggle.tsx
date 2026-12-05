"use client";

import Link from "next/link";
import { useState } from "react";

import { cn } from "@/core/lib/utils";
import { Button } from "@/core/ui/button";

const VIEWS = {
  before: {
    title: "The campaign screen today",
    tagline: "Counts activity, not outcomes.",
    points: [
      "Totals for sent, delivered and failed SMS",
      "One flat inbox of raw replies in four languages",
      "No region filter, no urgency, no sorting",
      "Officers read every message to find the urgent ones",
    ],
    href: "/before",
    cta: "Open the Before screen",
  },
  after: {
    title: "The officer dashboard",
    tagline: "Every request routed, understood and answered.",
    points: [
      "Each officer sees only their own region",
      "AI tags category and urgency and summarises in English",
      "Drafts a reply in the farmer's language, within one SMS",
      "Officer edits and approves: a human is always in the loop",
    ],
    href: "/after",
    cta: "Open the After dashboard",
  },
} as const;

type View = keyof typeof VIEWS;

export function BeforeAfterToggle() {
  const [view, setView] = useState<View>("before");
  const v = VIEWS[view];

  return (
    <div className="space-y-4">
      <div role="tablist" aria-label="Compare" className="inline-flex rounded-lg bg-muted p-1">
        {(Object.keys(VIEWS) as View[]).map((key) => (
          <button
            key={key}
            role="tab"
            type="button"
            aria-selected={view === key}
            onClick={() => setView(key)}
            className={cn(
              "rounded-md px-4 py-1.5 text-sm capitalize transition-colors",
              view === key ? "bg-background font-medium shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {key}
          </button>
        ))}
      </div>

      <div
        role="tabpanel"
        className={cn(
          "rounded-xl border p-5 text-left",
          view === "before" ? "border-dashed bg-muted/40" : "border-sky-200 bg-sky-50/50 dark:border-sky-900 dark:bg-sky-950/30",
        )}
      >
        <p className="text-lg font-semibold">{v.title}</p>
        <p className="text-muted-foreground">{v.tagline}</p>
        <ul className="mt-3 space-y-1.5 text-sm">
          {v.points.map((p) => (
            <li key={p} className="flex gap-2">
              <span aria-hidden className="text-muted-foreground">
                {view === "before" ? "–" : "✓"}
              </span>
              {p}
            </li>
          ))}
        </ul>
        <Button className="mt-4" variant={view === "before" ? "outline" : "default"} nativeButton={false} render={<Link href={v.href} />}>
          {v.cta}
        </Button>
      </div>
    </div>
  );
}
