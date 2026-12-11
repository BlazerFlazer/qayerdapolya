import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { getVenue, type PublicVenue } from "@/lib/public.functions";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { VenueCard } from "@/components/site/VenueCard";
import { VenueMap } from "@/components/site/VenueMap";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { MapPin, Phone, Navigation, Users, ChevronRight, Check } from "lucide-react";

export const Route = createFileRoute("/fields/$fieldId")({
  loader: async ({ params }) => {
    const data = await getVenue({ data: { id: params.fieldId } });
    if (!data) throw notFound();
    return data;
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.venue.name} — ${loaderData.venue.city} | QayerdaPolya` },
          {
            name: "description",
            content: `${loaderData.venue.name} in ${loaderData.venue.city}. ${loaderData.venue.price}. Address: ${loaderData.venue.address}.`,
          },
          { property: "og:title", content: `${loaderData.venue.name} — QayerdaPolya` },
          ...(loaderData.venue.cover_image_url
            ? [{ property: "og:image", content: loaderData.venue.cover_image_url }]
            : []),
        ]
      : [{ title: "Field — QayerdaPolya" }],
  }),
  notFoundComponent: () => (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <div className="flex-1 grid place-items-center text-center p-8">
        <div>
          <div className="text-5xl mb-4">🥅</div>
          <p className="font-semibold text-lg">This field doesn't exist or was unpublished.</p>
          <Button asChild className="mt-4">
            <Link to="/fields">Browse all fields</Link>
          </Button>
        </div>
      </div>
    </div>
  ),
  component: FieldDetailPage,
});

function formatWhen(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  const tomorrow = new Date(now.getTime() + 86400000).toDateString() === d.toDateString();
  const time = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  if (sameDay) return `Today · ${time}`;
  if (tomorrow) return `Tomorrow · ${time}`;
  return `${d.toLocaleDateString([], { month: "short", day: "numeric" })} · ${time}`;
}

function FieldDetailPage() {
  const { venue, similar, openMatches } = Route.useLoaderData();
  const v = venue as PublicVenue;
  const hasCoords = v.latitude != null && v.longitude != null;
  const mapsQuery = encodeURIComponent(`${v.name}, ${v.address}, ${v.city}`);
  const gmaps = hasCoords
    ? `https://www.google.com/maps/dir/?api=1&destination=${v.latitude},${v.longitude}`
    : `https://www.google.com/maps/search/?api=1&query=${mapsQuery}`;
  const ymaps = hasCoords
    ? `https://yandex.com/maps/?rtext=~${v.latitude},${v.longitude}&rtt=auto`
    : `https://yandex.com/maps/?text=${mapsQuery}`;

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <SiteHeader />
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6">
        <nav className="text-sm text-muted-foreground flex items-center gap-1 mb-4">
          <Link to="/fields" className="hover:text-foreground">
            Fields
          </Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-foreground font-medium line-clamp-1">{v.name}</span>
        </nav>

        {/* Hero */}
        <div className="rounded-3xl overflow-hidden border bg-muted aspect-[16/7] relative mb-6">
          {v.cover_image_url ? (
            <img src={v.cover_image_url} alt={v.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full grid place-items-center text-7xl bg-gradient-to-br from-emerald-100 to-sky-100">
              {v.category === "football" ? "⚽" : "🏀"}
            </div>
          )}
          <Badge className="absolute top-4 left-4 bg-white/90 text-foreground hover:bg-white/90 shadow">
            {v.category === "football" ? "⚽ Football" : "🏀 Basketball"}
          </Badge>
        </div>

        <div className="grid lg:grid-cols-[1fr_360px] gap-8">
          <div className="space-y-8 min-w-0">
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">{v.name}</h1>
              <p className="text-muted-foreground mt-2 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 shrink-0" />
                {v.city}, {v.address}
              </p>
            </div>

            {v.description && (
              <p className="text-[15px] leading-relaxed whitespace-pre-wrap">{v.description}</p>
            )}

            {v.features.length > 0 && (
              <section>
                <h2 className="font-semibold text-lg mb-3">Amenities</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {v.features.map((f) => (
                    <div key={f} className="flex items-center gap-2 text-sm">
                      <span className="grid place-items-center w-6 h-6 rounded-full bg-emerald-50 text-emerald-700">
                        <Check className="w-3.5 h-3.5" />
                      </span>
                      {f}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {hasCoords && (
              <section>
                <h2 className="font-semibold text-lg mb-3">Location</h2>
                <div className="rounded-2xl overflow-hidden border h-72">
                  <VenueMap
                    venues={[v]}
                    center={[v.latitude!, v.longitude!]}
                    zoom={15}
                    interactivePopups={false}
                  />
                </div>
              </section>
            )}

            {openMatches.length > 0 && (
              <section>
                <h2 className="font-semibold text-lg mb-3">Open matches in {v.city}</h2>
                <div className="space-y-2">
                  {openMatches.map((m) => (
                    <Link
                      key={m.id}
                      to="/matches"
                      className="flex items-center justify-between gap-3 p-3.5 rounded-xl border hover:bg-muted/40 transition"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="text-xl">{m.category === "football" ? "⚽" : "🏀"}</span>
                        <div className="min-w-0">
                          <p className="font-medium text-sm">{formatWhen(m.scheduled_at)}</p>
                          <p className="text-xs text-muted-foreground truncate">
                            Hosted by {m.host_name}
                          </p>
                        </div>
                      </div>
                      <Badge variant="secondary" className="shrink-0 gap-1">
                        <Users className="w-3 h-3" />
                        {Math.max(0, m.players_needed - m.participants_count)} spots
                      </Badge>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* Booking / contact card */}
          <aside className="lg:sticky lg:top-20 h-fit">
            <Card className="p-5 space-y-4 shadow-sm">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Price</p>
                <p className="text-2xl font-bold">{v.price}</p>
              </div>
              <div className="space-y-2">
                <Button
                  asChild
                  className="w-full gap-2 bg-emerald-600 hover:bg-emerald-700"
                  size="lg"
                >
                  <a href={`tel:${v.phone.replace(/[^+\d]/g, "")}`}>
                    <Phone className="w-4 h-4" /> {v.phone}
                  </a>
                </Button>
                <div className="grid grid-cols-2 gap-2">
                  <Button asChild variant="outline" className="gap-1.5">
                    <a href={gmaps} target="_blank" rel="noreferrer">
                      <Navigation className="w-4 h-4" /> Google
                    </a>
                  </Button>
                  <Button asChild variant="outline" className="gap-1.5">
                    <a href={ymaps} target="_blank" rel="noreferrer">
                      <Navigation className="w-4 h-4" /> Yandex
                    </a>
                  </Button>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                Call to check availability and book. Online booking is coming soon.
              </p>
            </Card>
          </aside>
        </div>

        {similar.length > 0 && (
          <section className="mt-14">
            <h2 className="font-semibold text-xl mb-4">Similar fields in {v.city}</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {similar.map((s) => (
                <VenueCard key={s.id} venue={s} />
              ))}
            </div>
          </section>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
