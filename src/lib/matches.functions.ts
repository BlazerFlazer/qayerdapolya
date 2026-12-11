import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

export type MatchRow = {
  id: string;
  host_kind: "bot" | "web";
  host_telegram_id: number | null;
  host_user_id: string | null;
  host_name: string;
  venue_id: string | null;
  category: "football" | "basketball";
  city: string;
  scheduled_at: string;
  players_needed: number;
  notes: string | null;
  contact: string | null;
  status: "open" | "full" | "cancelled" | "done";
  created_at: string;
  participants_count?: number;
  joined?: boolean;
};

const CreateInput = z.object({
  category: z.enum(["football", "basketball"]),
  city: z.string().trim().min(2).max(80),
  scheduled_at: z.string().datetime(),
  players_needed: z.number().int().min(1).max(20),
  host_name: z.string().trim().min(1).max(80),
  notes: z.string().trim().max(500).optional().nullable(),
  contact: z.string().trim().max(120).optional().nullable(),
  venue_id: z.string().uuid().optional().nullable(),
});

export const listOpenMatches = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => {
    const s = z
      .object({
        category: z.enum(["football", "basketball"]).optional(),
        city: z.string().max(80).optional(),
      })
      .optional();
    return s.parse(data ?? {}) ?? {};
  })
  .handler(async ({ data }) => {
    const { createClient } = await import("@supabase/supabase-js");
    const sb = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    let q = sb
      .from("matches")
      .select("*, match_participants(id, display_name, user_id)")
      .eq("status", "open")
      .gt("scheduled_at", new Date().toISOString())
      .order("scheduled_at", { ascending: true })
      .limit(60);
    if (data?.category) q = q.eq("category", data.category);
    if (data?.city) q = q.eq("city", data.city);
    const { data: rows, error } = await q;
    if (error) throw new Error(error.message);
    return ((rows as any[]) ?? []).map((r) => ({
      ...r,
      participants_count: r.match_participants?.length ?? 0,
      participants: r.match_participants ?? [],
    })) as (MatchRow & { participants: { id: string; display_name: string }[] })[];
  });

export const createMatch = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => CreateInput.parse(data))
  .handler(async ({ data, context }) => {
    const scheduled = new Date(data.scheduled_at);
    if (scheduled.getTime() < Date.now() + 5 * 60 * 1000) {
      throw new Error("Pick a time at least 5 minutes in the future.");
    }
    // simple rate limit: max 5 open matches per user
    const { count } = await context.supabase
      .from("matches")
      .select("*", { count: "exact", head: true })
      .eq("host_user_id", context.userId)
      .eq("status", "open");
    if ((count ?? 0) >= 5) throw new Error("You already have 5 open matches. Close some first.");

    const { data: inserted, error } = await context.supabase
      .from("matches")
      .insert({
        host_kind: "web",
        host_user_id: context.userId,
        host_name: data.host_name,
        category: data.category,
        city: data.city,
        scheduled_at: data.scheduled_at,
        players_needed: data.players_needed,
        notes: data.notes || null,
        contact: data.contact || null,
        venue_id: data.venue_id || null,
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    // host auto-joins
    await context.supabase.from("match_participants").insert({
      match_id: inserted.id,
      participant_kind: "web",
      user_id: context.userId,
      display_name: data.host_name,
    });
    return { ok: true, id: inserted.id as string };
  });

export const joinMatch = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) =>
    z.object({ match_id: z.string().uuid(), display_name: z.string().trim().min(1).max(80) }).parse(data),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("match_participants").insert({
      match_id: data.match_id,
      participant_kind: "web",
      user_id: context.userId,
      display_name: data.display_name,
    });
    if (error && !String(error.message).includes("duplicate")) throw new Error(error.message);
    return { ok: true };
  });

export const leaveMatch = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => z.object({ match_id: z.string().uuid() }).parse(data))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("match_participants")
      .delete()
      .eq("match_id", data.match_id)
      .eq("user_id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const cancelMatch = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => z.object({ match_id: z.string().uuid() }).parse(data))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("matches")
      .update({ status: "cancelled" })
      .eq("id", data.match_id)
      .eq("host_user_id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const listMyMatches = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: hosted, error: e1 } = await context.supabase
      .from("matches")
      .select("*, match_participants(id, display_name)")
      .eq("host_user_id", context.userId)
      .order("scheduled_at", { ascending: false });
    if (e1) throw new Error(e1.message);
    const { data: joined, error: e2 } = await context.supabase
      .from("match_participants")
      .select("match:matches(*, match_participants(id, display_name))")
      .eq("user_id", context.userId);
    if (e2) throw new Error(e2.message);
    const joinedMatches = ((joined as any[]) ?? []).map((r) => r.match).filter(Boolean);
    return {
      hosted: (hosted as any[]) ?? [],
      joined: joinedMatches,
    };
  });