import type { Metadata } from "next";
import Link from "next/link";

import { cn } from "@/core/lib/utils";
import { NextSteps } from "@/core/ui/next-steps";
import { SetupNotice } from "@/core/ui/setup-notice";
import { CategoryChart } from "@/features/metrics/components/CategoryChart";
import { RegionMapCard } from "@/features/metrics/components/RegionMapCard";
import { StatCards } from "@/features/metrics/components/StatCards";
import { demandByRegion, requestsBySeason } from "@/features/metrics/season";
import { computeStats } from "@/features/metrics/stats";
import { RequestQueue } from "@/features/requests/components/RequestQueue";
import { SentReplies } from "@/features/requests/components/SentReplies";
import { getProgrammeRequests, getRegionDashboard, getRegions } from "@/features/requests/queries";
import { recentlySent } from "@/features/requests/queue";

export const metadata: Metadata = { title: "Officer Dashboard · Termi" };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ region?: string }> };

export default async function AfterPage({ searchParams }: Props) {
  const { region: regionParam } = await searchParams;

  let data;
  try {
    const [regions, programme] = await Promise.all([getRegions(), getProgrammeRequests()]);
    const region = regions.find((r) => r.id === regionParam) ?? regions[0];
    if (!region) throw new Error("No regions found. Run npm run db:seed.");
    data = { regions, programme, region, dashboard: await getRegionDashboard(region.id) };
  } catch (error) {
    return (
      <main className="p-6">
        <SetupNotice error={error} />
      </main>
    );
  }

  const { regions, programme, region, dashboard } = data;
  const now = Date.now();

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
      </header>

      <StatCards stats={computeStats(dashboard.all)} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section>
          <RequestQueue items={dashboard.queue} serverNow={now} regionId={region.id} farmers={dashboard.farmers} />
        </section>
        <aside className="space-y-6">
          <SentReplies
            items={recentlySent(dashboard.all)}
            farmers={dashboard.farmers}
            officerName={dashboard.officer?.name}
          />
          <RegionMapCard regions={demandByRegion(regions, programme)} selectedId={region.id} />
          <CategoryChart rows={requestsBySeason(programme, now)} />
          <NextSteps />
        </aside>
      </div>
    </main>
  );
}
