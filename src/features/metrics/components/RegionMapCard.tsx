"use client";

import dynamic from "next/dynamic";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/card";
import { Skeleton } from "@/core/ui/skeleton";

import type { RegionDemand } from "../season";

const RegionMap = dynamic(() => import("./RegionMap"), {
  ssr: false,
  loading: () => <Skeleton className="h-full w-full rounded-lg" />,
});

export function RegionMapCard({ regions, selectedId }: { regions: RegionDemand[]; selectedId: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Demand by region</CardTitle>
        <CardDescription>Circle size = open requests · click a region to switch</CardDescription>
      </CardHeader>
      <CardContent>
        {/* isolate keeps Leaflet's high z-index panes below the app's popovers. */}
        <div className="isolate h-64">
          <RegionMap regions={regions} selectedId={selectedId} />
        </div>
      </CardContent>
    </Card>
  );
}
