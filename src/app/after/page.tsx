import type { Metadata } from "next";
import Link from "next/link";

import { cn } from "@/core/lib/utils";
import { Button } from "@/core/ui/button";
import { SetupNotice } from "@/core/ui/setup-notice";
import { StatCards } from "@/features/metrics/components/StatCards";
import { computeStats } from "@/features/metrics/stats";
import { RequestQueue } from "@/features/requests/components/RequestQueue";
import { getRegionDashboard, getRegions } from "@/features/requests/queries";

export const metadata: Metadata = { title: "Officer Dashboard · Termi" };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ region?: string }> };

export default async function AfterPage({ searchParams }: Props) {
  const { region: regionParam } = await searchParams;

  let data;
  try {
    const regions = await getRegions();
    const region = regions.find((r) => r.id === regionParam) ?? regions[0];
    if (!region) throw new Error("No regions found. Run npm run db:seed.");
    data = { regions, region, dashboard: await getRegionDashboard(region.id) };
  } catch (error) {
    return (
      <main className="p-6">
        <SetupNotice error={error} />
      </main>
    );
  }

  const { regions, region, dashboard } = data;
  const stats = computeStats(dashboard.all);

  return (
    <main className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">Officer dashboard</p>
          <h1 className="text-2xl font-semibold tracking-tight">
            {region.name}
            {dashboard.officer && (
              <span className="font-normal text-muted-foreground"> · {dashboard.officer.name}</span>
            )}
          </h1>
        </div>
        <Button variant="outline" size="sm" render={<Link href="/simulate" />}>
          Simulate SMS
        </Button>
      </header>

      <nav aria-label="Region" className="flex flex-wrap gap-1 rounded-xl bg-muted p-1">
        {regions.map((r) => (
          <Link
            key={r.id}
            href={`/after?region=${r.id}`}
            aria-current={r.id === region.id ? "page" : undefined}
            className={cn(
              "rounded-lg px-3 py-1.5 text-sm transition-colors",
              r.id === region.id ? "bg-background font-medium shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {r.name}
          </Link>
        ))}
      </nav>

      <StatCards stats={stats} />

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">
          Request queue <span className="font-normal text-muted-foreground">({dashboard.queue.length})</span>
        </h2>
        <p className="text-sm text-muted-foreground">
          Sorted by urgency, then waiting time. The AI drafts; you approve every reply.
        </p>
        <RequestQueue items={dashboard.queue} serverNow={Date.now()} />
      </section>
    </main>
  );
}
