"use client";

import { useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, type TooltipContentProps, XAxis, YAxis } from "recharts";

import type { NameType, ValueType } from "recharts/types/component/DefaultTooltipContent";

import { CATEGORIES, type Category } from "@/core/lib/domain";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/card";

import type { SeasonRow } from "../season";

// Fixed order = fixed colour slot; never re-assigned by rank. Values live in globals.css.
const SERIES: Record<Category, { label: string; color: string }> = {
  pest: { label: "Pest", color: "var(--cat-pest)" },
  seed: { label: "Seed", color: "var(--cat-seed)" },
  advice: { label: "Advice", color: "var(--cat-advice)" },
  other: { label: "Other", color: "var(--cat-other)" },
};

function Swatch({ color }: { color: string }) {
  return <span className="inline-block size-2.5 shrink-0 rounded-[3px]" style={{ background: color }} />;
}

function ChartTooltip({ active, payload, label }: TooltipContentProps<ValueType, NameType>) {
  if (!active || !payload?.length) return null;
  const row = payload[0]!.payload as SeasonRow;
  return (
    <div className="min-w-36 rounded-lg border bg-popover px-3 py-2 text-xs shadow-md">
      <p className="mb-1 font-medium">
        Fortnight from {label} · {row.total}
      </p>
      {[...CATEGORIES].reverse().map((c) => (
        <div key={c} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <Swatch color={SERIES[c].color} />
            {SERIES[c].label}
          </span>
          <span className="tabular-nums">{row[c]}</span>
        </div>
      ))}
    </div>
  );
}

/** Requests by category over the season. */
export function CategoryChart({ rows }: { rows: SeasonRow[] }) {
  const [asTable, setAsTable] = useState(false);
  const total = rows.reduce((n, r) => n + r.total, 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Requests by category</CardTitle>
        <CardDescription>All regions · this season, per fortnight · {total} triaged</CardDescription>
        <CardAction>
          <button
            type="button"
            onClick={() => setAsTable((v) => !v)}
            className="text-xs text-muted-foreground underline-offset-4 hover:underline"
          >
            {asTable ? "Show chart" : "Show as table"}
          </button>
        </CardAction>
      </CardHeader>
      <CardContent>
        <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground" aria-label="Legend">
          {CATEGORIES.map((c) => (
            <li key={c} className="flex items-center gap-1.5">
              <Swatch color={SERIES[c].color} />
              {SERIES[c].label}
            </li>
          ))}
        </ul>

        {asTable ? (
          <table className="w-full text-xs tabular-nums">
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 text-left font-normal">Fortnight from</th>
                {CATEGORIES.map((c) => (
                  <th key={c} className="py-1 text-right font-normal">
                    {SERIES[c].label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.label} className="border-t">
                  <td className="py-1">{r.label}</td>
                  {CATEGORIES.map((c) => (
                    <td key={c} className="py-1 text-right">
                      {r[c]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="h-52" role="img" aria-label={`Stacked bar chart of ${total} requests by category per fortnight`}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rows} margin={{ top: 4, right: 4, bottom: 0, left: -24 }} barCategoryGap="28%">
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                  interval={1}
                />
                <YAxis
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                />
                <Tooltip content={ChartTooltip} cursor={{ fill: "var(--muted)", opacity: 0.6 }} />
                {CATEGORIES.map((c, i) => (
                  <Bar
                    key={c}
                    dataKey={c}
                    name={SERIES[c].label}
                    stackId="season"
                    fill={SERIES[c].color}
                    // 2px surface gap between stacked segments; rounded data-end on the top segment.
                    stroke="var(--card)"
                    strokeWidth={2}
                    radius={i === CATEGORIES.length - 1 ? [4, 4, 0, 0] : 0}
                    isAnimationActive={false}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
