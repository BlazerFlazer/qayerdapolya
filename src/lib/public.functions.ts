import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export type PublicVenue = {
  id: string;
  category: "football" | "basketball";
  name: string;
  city: string;
  address: string;
  phone: string;
  price: string;
  description: string | null;
  cover_image_url: string | null;
  latitude: number | null;
  longitude: number | null;
  features: string[];
  owner_contact: string | null;
};

const VENUE_COLUMNS =
  "id,category,name,city,address,phone,price,description,cover_image_url,latitude,longitude,features,owner_contact";

async function anonClient() {
  const { createClient } = await import("@supabase/supabase-js");
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export const listPublishedVenues = createServerFn({ method: "GET" })
  .inputValidator(
    (data: unknown) =>
      z
        .object({
          category: z.enum(["football", "basketball"]).optional(),
          city: z.string().max(80).optional(),
        })
        .optional()
        .parse(data ?? {}) ?? {},
  )
  .handler(async ({ data }) => {
    const sb = await anonClient();
    let q = sb.from("venues").select(VENUE_COLUMNS).eq("is_published", true).order("name");
    if (data?.category) q = q.eq("category", data.category);
    if (data?.city) q = q.eq("city", data.city);
    const { data: rows, error } = await q;
    if (error) throw new Error(error.message);
    return (rows ?? []) as PublicVenue[];
  });

export const getVenue = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ data }) => {
    const sb = await anonClient();
    const { data: venue, error } = await sb
      .from("venues")
      .select(VENUE_COLUMNS)
      .eq("id", data.id)
      .eq("is_published", true)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!venue) return null;

    const v = venue as unknown as PublicVenue;
    const [{ data: similar }, { data: matches }] = await Promise.all([
      sb
        .from("venues")
        .select(VENUE_COLUMNS)
        .eq("is_published", true)
        .eq("category", v.category)
        .neq("id", v.id)
        .eq("city", v.city)
        .limit(4),
      sb
        .from("matches")
        .select("id,category,city,scheduled_at,players_needed,host_name,match_participants(id)")
        .eq("status", "open")
        .eq("city", v.city)
        .eq("category", v.category)
        .gt("scheduled_at", new Date().toISOString())
        .order("scheduled_at", { ascending: true })
        .limit(5),
    ]);
    return {
      venue: v,
      similar: (similar ?? []) as PublicVenue[],
      openMatches: (
        (matches ?? []) as {
          id: string;
          category: "football" | "basketball";
          city: string;
          scheduled_at: string;
          players_needed: number;
          host_name: string;
          match_participants: { id: string }[] | null;
        }[]
      ).map((m) => ({
        id: m.id,
        category: m.category,
        city: m.city,
        scheduled_at: m.scheduled_at,
        players_needed: m.players_needed,
        host_name: m.host_name,
        participants_count: m.match_participants?.length ?? 0,
      })),
    };
  });

export const getPublicStats = createServerFn({ method: "GET" }).handler(async () => {
  const sb = await anonClient();
  const [venuesRes, matchesRes, citiesRes] = await Promise.all([
    sb.from("venues").select("id", { count: "exact", head: true }).eq("is_published", true),
    sb
      .from("matches")
      .select("id", { count: "exact", head: true })
      .eq("status", "open")
      .gt("scheduled_at", new Date().toISOString()),
    sb.from("venues").select("city").eq("is_published", true),
  ]);
  const cities = new Set(((citiesRes.data as { city: string }[]) ?? []).map((r) => r.city));
  return {
    venues: venuesRes.count ?? 0,
    openMatches: matchesRes.count ?? 0,
    cities: cities.size,
  };
});
