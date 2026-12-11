import { Link } from "@tanstack/react-router";
import { Badge } from "@/components/ui/badge";
import { MapPin } from "lucide-react";
import type { PublicVenue } from "@/lib/public.functions";

export function VenueCard({ venue }: { venue: PublicVenue }) {
  return (
    <Link
      to="/fields/$fieldId"
      params={{ fieldId: venue.id }}
      className="group rounded-2xl overflow-hidden border bg-card hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200"
    >
      <div className="aspect-[4/3] bg-muted relative overflow-hidden">
        {venue.cover_image_url ? (
          <img
            src={venue.cover_image_url}
            alt={venue.name}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full grid place-items-center text-5xl bg-gradient-to-br from-emerald-100 to-sky-100">
            {venue.category === "football" ? "⚽" : "🏀"}
          </div>
        )}
        <Badge className="absolute top-3 left-3 bg-white/90 text-foreground hover:bg-white/90 shadow-sm">
          {venue.category === "football" ? "⚽ Football" : "🏀 Basketball"}
        </Badge>
      </div>
      <div className="p-4 space-y-1.5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold leading-snug line-clamp-1">{venue.name}</h3>
        </div>
        <p className="text-sm text-muted-foreground flex items-center gap-1 line-clamp-1">
          <MapPin className="w-3.5 h-3.5 shrink-0" />
          {venue.city} · {venue.address}
        </p>
        <p className="text-sm font-medium pt-0.5">{venue.price}</p>
      </div>
    </Link>
  );
}
