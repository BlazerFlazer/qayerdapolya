import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { listPublishedVenues, type PublicVenue } from "@/lib/public.functions";
import { SiteHeader } from "@/components/site/SiteHeader";
import { VenueMap } from "@/components/site/VenueMap";
import { MapPin } from "lucide-react";

export const Route = createFileRoute("/map")({
  head: () => ({
    meta: [
      { title: "Map of fields — QayerdaPolya" },
      {
        name: "description",
        content:
          "Explore football fields and basketball courts across Uzbekistan on an interactive map.",
      },
    ],
  }),
  loader: () => listPublishedVenues(),
  component: MapPage,
});

function MapPage() {
  const venues = Route.useLoaderData() as PublicVenue[];
  const [category, setCategory] = useState<"all" | "football" | "basketball">("all");

  const filtered = useMemo(
    () =>
      venues.filter((v) => (category === "all" || v.category === category) && v.latitude != null),
    [venues, category],
  );
  const withoutCoords = venues.length - venues.filter((v) => v.latitude != null).length;

  return (
    <div className="h-screen flex flex-col">
      <SiteHeader />
      <div className="relative flex-1 min-h-0">
        <VenueMap venues={filtered} className="absolute inset-0 z-0" />
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-[1000] flex gap-2 bg-white rounded-full shadow-lg border p-1">
          {(
            [
              ["all", "All"],
              ["football", "⚽ Football"],
              ["basketball", "🏀 Basketball"],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              onClick={() => setCategory(val)}
              className={`px-3.5 py-1.5 rounded-full text-sm font-medium transition ${
                category === val ? "bg-emerald-600 text-white" : "hover:bg-muted"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="absolute bottom-4 left-4 z-[1000] bg-white/95 backdrop-blur rounded-xl shadow-lg border px-4 py-2.5 text-sm flex items-center gap-2">
          <MapPin className="w-4 h-4 text-emerald-600" />
          <span>
            <b>{filtered.length}</b> venues on map
            {withoutCoords > 0 && (
              <span className="text-muted-foreground"> · {withoutCoords} more in the </span>
            )}
            {withoutCoords > 0 && (
              <Link to="/fields" className="text-emerald-700 underline underline-offset-2">
                list
              </Link>
            )}
          </span>
        </div>
      </div>
    </div>
  );
}
