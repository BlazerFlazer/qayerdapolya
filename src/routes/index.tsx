import { createFileRoute, Link } from "@tanstack/react-router";
import { listPublishedVenues, getPublicStats, type PublicVenue } from "@/lib/public.functions";
import { SiteHeader, TELEGRAM_BOT_URL } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { VenueCard } from "@/components/site/VenueCard";
import { Button } from "@/components/ui/button";
import { ArrowRight, MapPin, Users, Send, Search, CalendarCheck, Trophy } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "QayerdaPolya — Find sports fields & pickup games in Uzbekistan" },
      {
        name: "description",
        content:
          "Discover football fields and basketball courts across Uzbekistan, join pickup matches tonight, and meet players near you. Free, on web and Telegram.",
      },
      { property: "og:title", content: "QayerdaPolya — Find your field. Find your game." },
      {
        property: "og:description",
        content:
          "Sports fields, pickup matches and players across Uzbekistan — on web and Telegram.",
      },
    ],
  }),
  loader: async () => {
    const [venues, stats] = await Promise.all([listPublishedVenues(), getPublicStats()]);
    return { popular: venues.slice(0, 6), stats };
  },
  component: Landing,
});

function Landing() {
  const { popular, stats } = Route.useLoaderData() as {
    popular: PublicVenue[];
    stats: { venues: number; openMatches: number; cities: number };
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <SiteHeader />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-50 via-white to-sky-50 -z-10" />
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-emerald-100/60 blur-3xl -z-10" />
        <div className="absolute -bottom-32 -left-24 w-96 h-96 rounded-full bg-sky-100/60 blur-3xl -z-10" />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-16 pb-14 sm:pt-24 sm:pb-20 text-center">
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-full px-3 py-1 mb-6">
            🇺🇿 Made for Uzbekistan
          </p>
          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-[1.05]">
            Find your field.
            <br />
            <span className="text-emerald-600">Find your game.</span>
          </h1>
          <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto mt-5">
            Every football field and basketball court in one place — with prices, phones and
            directions. Short on players? Join a pickup match tonight.
          </p>
          <div className="flex flex-wrap gap-3 justify-center mt-8">
            <Button
              asChild
              size="lg"
              className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-base h-12 px-6"
            >
              <Link to="/fields">
                Explore fields <ArrowRight className="w-4 h-4" />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="gap-2 text-base h-12 px-6 bg-white"
            >
              <Link to="/matches">
                <Users className="w-4 h-4" /> Find a match
              </Link>
            </Button>
          </div>

          {/* Live stats */}
          <div className="grid grid-cols-3 max-w-lg mx-auto mt-12 divide-x rounded-2xl border bg-white/70 backdrop-blur shadow-sm">
            {[
              { n: stats.venues, label: "Fields listed" },
              { n: stats.cities, label: "Cities" },
              { n: stats.openMatches, label: "Open matches" },
            ].map((s) => (
              <div key={s.label} className="py-4 px-2">
                <div className="text-2xl sm:text-3xl font-bold">{s.n}</div>
                <div className="text-xs text-muted-foreground mt-0.5">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Popular fields */}
      {popular.length > 0 && (
        <section className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-14">
          <div className="flex items-end justify-between mb-6">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Popular fields</h2>
              <p className="text-muted-foreground mt-1">
                Hand-checked venues with real prices and contacts.
              </p>
            </div>
            <Button asChild variant="ghost" className="gap-1 shrink-0">
              <Link to="/fields">
                View all <ArrowRight className="w-4 h-4" />
              </Link>
            </Button>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {popular.map((v) => (
              <VenueCard key={v.id} venue={v} />
            ))}
          </div>
        </section>
      )}

      {/* How it works */}
      <section className="bg-gradient-to-b from-white to-emerald-50/40 py-14">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-center mb-10">
            How it works
          </h2>
          <div className="grid sm:grid-cols-3 gap-6">
            {[
              {
                icon: <Search className="w-5 h-5" />,
                t: "1 · Discover",
                d: "Browse fields by city, sport and price — on the map or in the list.",
              },
              {
                icon: <CalendarCheck className="w-5 h-5" />,
                t: "2 · Organize",
                d: "Call to book the field, then post a match if you're short on players.",
              },
              {
                icon: <Trophy className="w-5 h-5" />,
                t: "3 · Play",
                d: "Players in your city join in one tap — on the web or in Telegram.",
              },
            ].map((f) => (
              <div key={f.t} className="p-6 rounded-2xl bg-white border shadow-sm">
                <div className="grid place-items-center w-10 h-10 rounded-xl bg-emerald-600 text-white mb-4">
                  {f.icon}
                </div>
                <h3 className="font-semibold text-lg">{f.t}</h3>
                <p className="text-sm text-muted-foreground mt-1.5 leading-relaxed">{f.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Telegram CTA */}
      <section className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-14">
        <div className="rounded-3xl bg-gradient-to-br from-emerald-600 to-emerald-700 text-white p-8 sm:p-12 relative overflow-hidden">
          <div className="absolute -right-10 -bottom-14 text-[180px] opacity-10 select-none">
            ⚽
          </div>
          <div className="max-w-xl relative">
            <h2 className="text-2xl sm:text-3xl font-bold">Take it with you on Telegram</h2>
            <p className="mt-3 text-emerald-50/90 leading-relaxed">
              The QayerdaPolya bot puts every field in your pocket — search by city, save favorites,
              get directions, and create matches without leaving Telegram. In Uzbek, Russian and
              English.
            </p>
            <Button
              asChild
              size="lg"
              variant="secondary"
              className="mt-6 gap-2 text-base h-12 px-6"
            >
              <a href={TELEGRAM_BOT_URL} target="_blank" rel="noreferrer">
                <Send className="w-4 h-4" /> Open the bot
              </a>
            </Button>
          </div>
        </div>
      </section>

      {/* Suggest CTA */}
      <section className="max-w-6xl w-full mx-auto px-4 sm:px-6 pb-16 text-center">
        <div className="inline-flex flex-col items-center gap-3">
          <MapPin className="w-8 h-8 text-emerald-600" />
          <h2 className="text-xl sm:text-2xl font-bold">Know a field we're missing?</h2>
          <p className="text-muted-foreground max-w-md">
            Help your city play more — suggest a venue and we'll verify and add it.
          </p>
          <Button asChild variant="outline" className="mt-1 gap-2">
            <Link to="/suggest">
              Suggest a venue <ArrowRight className="w-4 h-4" />
            </Link>
          </Button>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
