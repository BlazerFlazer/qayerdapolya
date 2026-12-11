import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { listPublishedVenues, type PublicVenue } from "@/lib/public.functions";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { VenueCard } from "@/components/site/VenueCard";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Map } from "lucide-react";

export const Route = createFileRoute("/fields/")({
  head: () => ({
    meta: [
      { title: "All fields — QayerdaPolya" },
      {
        name: "description",
        content:
          "Browse football fields and basketball courts across Uzbekistan — prices, photos, phone numbers and locations.",
      },
    ],
  }),
  loader: () => listPublishedVenues(),
  component: FieldsPage,
});

function FieldsPage() {
  const venues = Route.useLoaderData() as PublicVenue[];
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"all" | "football" | "basketball">("all");
  const [city, setCity] = useState<string>("all");

  const cities = useMemo(() => Array.from(new Set(venues.map((v) => v.city))).sort(), [venues]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return venues.filter((v) => {
      if (category !== "all" && v.category !== category) return false;
      if (city !== "all" && v.city !== city) return false;
      if (q && !`${v.name} ${v.city} ${v.address}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [venues, query, category, city]);

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-emerald-50/40 to-white">
      <SiteHeader />
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Fields & courts</h1>
            <p className="text-muted-foreground mt-1">
              {venues.length} venues across {cities.length} cities in Uzbekistan
            </p>
          </div>
          <Button asChild variant="outline" className="gap-2 self-start sm:self-auto">
            <Link to="/map">
              <Map className="w-4 h-4" /> View on map
            </Link>
          </Button>
        </div>

        <div className="flex flex-col gap-3 mb-8">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name, city or address…"
              className="pl-9 bg-white"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["all", "All sports"],
                ["football", "⚽ Football"],
                ["basketball", "🏀 Basketball"],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                onClick={() => setCategory(val)}
                className={`px-3.5 py-1.5 rounded-full text-sm font-medium border transition ${
                  category === val
                    ? "bg-emerald-600 text-white border-emerald-600"
                    : "bg-white hover:bg-muted border-border"
                }`}
              >
                {label}
              </button>
            ))}
            <span className="w-px bg-border mx-1 hidden sm:block" />
            <button
              onClick={() => setCity("all")}
              className={`px-3.5 py-1.5 rounded-full text-sm font-medium border transition ${
                city === "all"
                  ? "bg-foreground text-background border-foreground"
                  : "bg-white hover:bg-muted border-border"
              }`}
            >
              All cities
            </button>
            {cities.map((c) => (
              <button
                key={c}
                onClick={() => setCity(c)}
                className={`px-3.5 py-1.5 rounded-full text-sm font-medium border transition ${
                  city === c
                    ? "bg-foreground text-background border-foreground"
                    : "bg-white hover:bg-muted border-border"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="text-center py-24">
            <div className="text-5xl mb-4">🔍</div>
            <p className="font-semibold text-lg">No fields match your search.</p>
            <p className="text-muted-foreground text-sm mt-1">
              Know a field we're missing?{" "}
              <Link to="/suggest" className="text-emerald-700 underline underline-offset-2">
                Suggest it
              </Link>
            </p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((v) => (
              <VenueCard key={v.id} venue={v} />
            ))}
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
