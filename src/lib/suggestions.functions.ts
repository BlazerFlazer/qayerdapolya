import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

const SuggestionInput = z.object({
  category: z.enum(["football", "basketball"]),
  name: z.string().trim().min(2).max(120),
  city: z.string().trim().min(2).max(80),
  address: z.string().trim().min(4).max(240),
  phone: z.string().trim().min(5).max(40),
  price: z.string().trim().max(80).optional().nullable(),
  description: z.string().trim().max(2000).optional().nullable(),
  // honeypot: bots fill this; humans never see it
  website: z.string().max(0).optional().nullable(),
});

export type SuggestionInputType = z.infer<typeof SuggestionInput>;

const StatusUpdate = z.object({
  id: z.string().uuid(),
  status: z.enum(["pending", "in_progress", "accepted", "declined"]),
  admin_notes: z.string().max(2000).optional().nullable(),
});

export type SuggestionRow = {
  id: string;
  submitted_by: string;
  category: "football" | "basketball";
  name: string;
  city: string;
  address: string;
  phone: string;
  price: string | null;
  description: string | null;
  status: "pending" | "in_progress" | "accepted" | "declined";
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
};

async function isAdmin(context: { supabase: any; userId: string }) {
  const { data } = await context.supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", context.userId)
    .eq("role", "admin")
    .maybeSingle();
  return !!data;
}

export const submitSuggestion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => SuggestionInput.parse(data))
  .handler(async ({ data, context }) => {
    // Honeypot: silently accept without inserting to avoid tipping off bots
    if (data.website && data.website.length > 0) {
      return { ok: true, id: null as string | null };
    }
    const payload = {
      submitted_by: context.userId,
      category: data.category,
      name: data.name,
      city: data.city,
      address: data.address,
      phone: data.phone,
      price: data.price || null,
      description: data.description || null,
    };
    const { data: inserted, error } = await context.supabase
      .from("venue_suggestions")
      .insert(payload)
      .select("id")
      .single();
    if (error) {
      // surface friendly message for rate-limit trigger
      if (String(error.message).includes("Rate limit")) {
        throw new Error("You've reached the limit of 5 suggestions per hour. Please try again later.");
      }
      throw new Error(error.message);
    }
    return { ok: true, id: inserted.id as string };
  });

export const listMySuggestions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("venue_suggestions")
      .select("*")
      .eq("submitted_by", context.userId)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as SuggestionRow[];
  });

export const listAllSuggestions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    if (!(await isAdmin(context))) throw new Error("Forbidden");
    const { data, error } = await context.supabase
      .from("venue_suggestions")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as SuggestionRow[];
  });

export const updateSuggestionStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => StatusUpdate.parse(data))
  .handler(async ({ data, context }) => {
    if (!(await isAdmin(context))) throw new Error("Forbidden");
    // Load current suggestion so we can promote it to a venue on acceptance
    const { data: current, error: loadErr } = await context.supabase
      .from("venue_suggestions")
      .select("*")
      .eq("id", data.id)
      .maybeSingle();
    if (loadErr) throw new Error(loadErr.message);
    if (!current) throw new Error("Suggestion not found");

    const { error } = await context.supabase
      .from("venue_suggestions")
      .update({ status: data.status, admin_notes: data.admin_notes ?? null })
      .eq("id", data.id);
    if (error) throw new Error(error.message);

    // When accepted (and not already promoted), create the actual venue
    let created_venue_id: string | null = null;
    if (data.status === "accepted" && current.status !== "accepted") {
      const { data: inserted, error: insErr } = await context.supabase
        .from("venues")
        .insert({
          category: current.category,
          name: current.name,
          city: (current.city ?? "").trim(),
          address: current.address,
          phone: current.phone,
          price: current.price?.trim() || "—",
          description: current.description,
          features: [],
          is_published: true,
          created_by: context.userId,
        })
        .select("id")
        .single();
      if (insErr) throw new Error(`Suggestion accepted but venue create failed: ${insErr.message}`);
      created_venue_id = inserted.id as string;
    }
    return { ok: true, created_venue_id };
  });