import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  submitSuggestion,
  listMySuggestions,
  type SuggestionInputType,
  type SuggestionRow,
} from "@/lib/suggestions.functions";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

export const Route = createFileRoute("/suggest")({
  head: () => ({
    meta: [
      { title: "Suggest a venue — Sport Venues UZ" },
      { name: "description", content: "Know a football field or basketball court that isn't listed? Suggest it and track its status." },
      { property: "og:title", content: "Suggest a venue — Sport Venues UZ" },
      { property: "og:description", content: "Suggest a football or basketball venue and track review status." },
    ],
  }),
  component: SuggestPage,
});

const empty: SuggestionInputType = {
  category: "football",
  name: "",
  city: "",
  address: "",
  phone: "",
  price: "",
  description: "",
  website: "",
};

const STATUS_META: Record<SuggestionRow["status"], { label: string; variant: "secondary" | "default" | "destructive" | "outline"; className?: string }> = {
  pending: { label: "Pending review", variant: "secondary" },
  in_progress: { label: "In progress", variant: "default", className: "bg-sky-500 hover:bg-sky-500" },
  accepted: { label: "Accepted", variant: "default", className: "bg-emerald-600 hover:bg-emerald-600" },
  declined: { label: "Declined", variant: "destructive" },
};

function SuggestPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [session, setSession] = useState<null | { userId: string; email: string | null }>(null);
  const [checking, setChecking] = useState(true);
  const [form, setForm] = useState<SuggestionInputType>(empty);

  useEffect(() => {
    let mounted = true;
    supabase.auth.getUser().then(({ data }) => {
      if (!mounted) return;
      setSession(data.user ? { userId: data.user.id, email: data.user.email ?? null } : null);
      setChecking(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s?.user ? { userId: s.user.id, email: s.user.email ?? null } : null);
    });
    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const listFn = useServerFn(listMySuggestions);
  const submitFn = useServerFn(submitSuggestion);

  const mineQ = useQuery({
    queryKey: ["my-suggestions"],
    queryFn: () => listFn(),
    enabled: !!session,
  });

  const submitMut = useMutation({
    mutationFn: (data: SuggestionInputType) => submitFn({ data }),
    onSuccess: () => {
      toast.success("Thanks! Your suggestion is pending review.");
      setForm(empty);
      qc.invalidateQueries({ queryKey: ["my-suggestions"] });
    },
    onError: (e: any) => toast.error(e.message ?? "Could not submit"),
  });

  async function onGoogle() {
    const res = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin + "/suggest",
    });
    if (res.error) toast.error((res.error as any).message ?? "Sign-in failed");
  }

  async function signOut() {
    await supabase.auth.signOut();
    qc.clear();
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    submitMut.mutate(form);
  }

  if (checking) return <div className="min-h-screen flex items-center justify-center text-sm text-muted-foreground">Loading…</div>;

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-sky-50">
      <header className="border-b bg-card/60 backdrop-blur">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link to="/" className="font-semibold">⚽ 🏀 Sport Venues UZ</Link>
          {session ? (
            <div className="flex items-center gap-3 text-sm">
              <span className="text-muted-foreground hidden sm:inline">{session.email}</span>
              <Button variant="outline" size="sm" onClick={signOut}>Sign out</Button>
            </div>
          ) : null}
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-10 space-y-10">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold">Suggest a venue</h1>
          <p className="text-muted-foreground">
            Know a football field or basketball court that isn't listed? Send us the details. Our team reviews every suggestion
            and you can track the status right on this page.
          </p>
        </div>

        {!session ? (
          <Card className="p-8 text-center space-y-4">
            <div className="text-4xl">🔐</div>
            <h2 className="text-xl font-semibold">Sign in to submit a suggestion</h2>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              We ask you to sign in so you can track your suggestion's status — <b>Pending</b>,
              <b> In progress</b>, <b>Accepted</b>, or <b>Declined</b>.
            </p>
            <Button onClick={onGoogle} size="lg">Continue with Google</Button>
          </Card>
        ) : (
          <Card className="p-6">
            <form onSubmit={onSubmit} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Category</Label>
                  <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v as any })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="football">⚽ Football field</SelectItem>
                      <SelectItem value="basketball">🏀 Basketball court</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>City</Label>
                  <Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="Tashkent" required minLength={2} maxLength={80} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Venue name</Label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Yunusabad Arena" required minLength={2} maxLength={120} />
              </div>
              <div className="space-y-1.5">
                <Label>Address</Label>
                <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Amir Temur ko'chasi 12" required minLength={4} maxLength={240} />
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Phone</Label>
                  <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+998 90 123 45 67" required minLength={5} maxLength={40} />
                </div>
                <div className="space-y-1.5">
                  <Label>Price (optional)</Label>
                  <Input value={form.price ?? ""} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="200 000 so'm / soat" maxLength={80} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Anything else? (optional)</Label>
                <Textarea value={form.description ?? ""} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} maxLength={2000} placeholder="Opening hours, features, why it's a great place…" />
              </div>
              {/* Honeypot — hidden from real users */}
              <div aria-hidden className="absolute -left-[9999px] w-px h-px overflow-hidden" style={{ position: "absolute" }}>
                <label>Website</label>
                <input tabIndex={-1} autoComplete="off" value={form.website ?? ""} onChange={(e) => setForm({ ...form, website: e.target.value })} />
              </div>
              <div className="flex items-center justify-between pt-2">
                <p className="text-xs text-muted-foreground">Limit: 5 suggestions per hour.</p>
                <Button type="submit" disabled={submitMut.isPending}>
                  {submitMut.isPending ? "Sending…" : "Send suggestion"}
                </Button>
              </div>
            </form>
          </Card>
        )}

        {session && (
          <section className="space-y-4">
            <h2 className="text-xl font-semibold">Your suggestions</h2>
            {mineQ.isLoading ? (
              <p className="text-sm text-muted-foreground">Loading…</p>
            ) : (mineQ.data ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">No suggestions yet. Send your first one above 👆</p>
            ) : (
              <div className="space-y-3">
                {(mineQ.data ?? []).map((s) => {
                  const meta = STATUS_META[s.status];
                  return (
                    <Card key={s.id} className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span>{s.category === "football" ? "⚽" : "🏀"}</span>
                            <span className="font-semibold truncate">{s.name}</span>
                          </div>
                          <div className="text-xs text-muted-foreground mt-0.5">
                            {s.city} · {s.address} · 📞 {s.phone}
                          </div>
                          <div className="text-[11px] text-muted-foreground mt-1">
                            Sent {new Date(s.created_at).toLocaleString()}
                          </div>
                        </div>
                        <Badge variant={meta.variant} className={meta.className}>{meta.label}</Badge>
                      </div>
                      {s.admin_notes && (
                        <div className="mt-3 p-3 rounded-md bg-muted text-sm">
                          <div className="text-xs font-medium text-muted-foreground mb-1">Reviewer note</div>
                          {s.admin_notes}
                        </div>
                      )}
                    </Card>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}