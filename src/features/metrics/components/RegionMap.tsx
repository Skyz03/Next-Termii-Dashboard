"use client";

import "leaflet/dist/leaflet.css";

import { useRouter } from "next/navigation";
import { CircleMarker, MapContainer, TileLayer, Tooltip } from "react-leaflet";

import type { RegionDemand } from "../season";

// Single sequential hue (blue): the selected region takes the darker step.
const SELECTED = "#1c5cab";
const OTHER = "#6da7ec";

/** Leaflet touches `window`, so this is only ever loaded via next/dynamic with ssr: false. */
export default function RegionMap({ regions, selectedId }: { regions: RegionDemand[]; selectedId: string }) {
  const router = useRouter();
  const bounds = regions.map((r) => [r.lat, r.lng] as [number, number]);

  return (
    <MapContainer
      bounds={bounds}
      // West Africa and Kenya are far apart: fractional zoom + tight padding keeps the markers separable.
      boundsOptions={{ padding: [24, 24] }}
      zoomSnap={0.25}
      scrollWheelZoom={false}
      attributionControl
      className="h-full w-full rounded-lg"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {regions.map((r) => {
        const selected = r.id === selectedId;
        return (
          <CircleMarker
            key={r.id}
            center={[r.lat, r.lng]}
            // Area tracks open demand; a floor keeps empty regions visible and clickable.
            radius={6 + Math.sqrt(r.open) * 4}
            pathOptions={{
              color: "#ffffff",
              weight: 2,
              fillColor: selected ? SELECTED : OTHER,
              fillOpacity: 0.85,
            }}
            eventHandlers={{ click: () => router.push(`/after?region=${r.id}`) }}
          >
            <Tooltip direction="top" offset={[0, -6]} permanent={selected}>
              <span className="font-medium">{r.name}</span>: {r.open} open
              {r.high > 0 && ` · ${r.high} high`}
            </Tooltip>
          </CircleMarker>
        );
      })}
    </MapContainer>
  );
}
