import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  listOpenMatches,
  createMatch,
  joinMatch,
  leaveMatch,
  cancelMatch,
} from "@/lib/matches.functions";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";

export const Route = createFileRoute("/matches")({
  head: () => ({
    meta: [
      { title: "Find a match — Sport Venues UZ" },
      {
        name: "description",
        content:
          "Need players for football or basketball tonight? Post your match or join one in your city across Uzbekistan.",
      },
      { property: "og:title", content: "Find a match — Sport Venues UZ" },
      {
        property: "og:description",
        content: "Post or join pickup football and basketball matches in Uzbekistan.",
      },
    ],
  }),
  errorComponent: ({ error, reset }) => (
    <div className="p-8 text-center">
      <p className="text-destructive mb-4">{error.message}</p>
      <Button onClick={reset}>Retry</Button>
    </div>
  ),
  notFoundComponent: () => <div className="p-8">Not found.</div>,
  component: MatchesPage,
});

const CITIES = [
  "Tashkent",
  "Samarkand",
  "Bukhara",
  "Andijan",
  "Namangan",
  "Fergana",
  "Nukus",
  "Termez",
  "Qarshi",
  "Jizzakh",
  "Urgench",
  "Navoi",
];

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

function MatchesPage() {
  const qc = useQueryClient();
  const [session, setSession] = useState<null | {
    userId: string;
    email: string | null;
    name: string;
  }>(null);
  const [checking, setChecking] = useState(true);
  const [filterCat, setFilterCat] = useState<"all" | "football" | "basketball">("all");
  const [filterCity, setFilterCity] = useState<string>("all");
  const [createOpen, setCreateOpen] = useState(false);

  useEffect(() => {
    let mounted = true;
    supabase.auth.getUser().then(({ data }) => {
      if (!mounted) return;
      const u = data.user;
      setSession(
        u
          ? {
              userId: u.id,
              email: u.email ?? null,
              name:
                (u.user_metadata?.full_name as string) ||
                (u.user_metadata?.name as string) ||
                (u.email?.split("@")[0] ?? "Player"),
            }
          : null,
      );
      setChecking(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      const u = s?.user;
      setSession(
        u
          ? {
              userId: u.id,
              email: u.email ?? null,
              name:
                (u.user_metadata?.full_name as string) ||
                (u.user_metadata?.name as string) ||
                (u.email?.split("@")[0] ?? "Player"),
            }
          : null,
      );
    });
    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const listFn = useServerFn(listOpenMatches);
  const joinFn = useServerFn(joinMatch);
  const leaveFn = useServerFn(leaveMatch);
  const cancelFn = useServerFn(cancelMatch);
  const createFn = useServerFn(createMatch);

  const args = useMemo(
    () => ({
      ...(filterCat !== "all" ? { category: filterCat } : {}),
      ...(filterCity !== "all" ? { city: filterCity } : {}),
    }),
    [filterCat, filterCity],
  );

  const matchesQ = useQuery({
    queryKey: ["matches", args],
    queryFn: () => listFn({ data: args as any }),
    refetchInterval: 30_000,
  });

  const joinM = useMutation({
    mutationFn: (m: { match_id: string }) =>
      joinFn({ data: { match_id: m.match_id, display_name: session!.name } }),
    onSuccess: () => {
      toast.success("You're in! Good luck.");
      qc.invalidateQueries({ queryKey: ["matches"] });
    },
    onError: (e: any) => toast.error(e.message ?? "Could not join"),
  });
  const leaveM = useMutation({
    mutationFn: (m: { match_id: string }) => leaveFn({ data: m }),
    onSuccess: () => {
      toast.success("Left the match.");
      qc.invalidateQueries({ queryKey: ["matches"] });
    },
    onError: (e: any) => toast.error(e.message ?? "Could not leave"),
  });
  const cancelM = useMutation({
    mutationFn: (m: { match_id: string }) => cancelFn({ data: m }),
    onSuccess: () => {
      toast.success("Match cancelled.");
      qc.invalidateQueries({ queryKey: ["matches"] });
    },
    onError: (e: any) => toast.error(e.message ?? "Could not cancel"),
  });

  const signIn = async () => {
    try {
      await lovable.auth.signInWithOAuth("google", {
        redirect_uri: window.location.origin + "/matches",
      });
    } catch (e: any) {
      toast.error(e.message ?? "Sign-in failed");
    }
  };

  const rows = matchesQ.data ?? [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-sky-50">
      <header className="border-b bg-white/60 backdrop-blur">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/" className="font-semibold text-lg">
              ⚽ 🏀 Sport Venues UZ
            </Link>
            <span className="text-muted-foreground hidden sm:inline">/ Find a match</span>
          </div>
          <nav className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm">
              <Link to="/suggest">Suggest venue</Link>
            </Button>
            {session ? (
              <span className="text-sm text-muted-foreground hidden sm:inline">
                {session.email}
              </span>
            ) : (
              <Button size="sm" onClick={signIn} disabled={checking}>
                Sign in with Google
              </Button>
            )}
          </nav>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-8">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight">Find your next match</h1>
            <p className="text-muted-foreground mt-2 max-w-2xl">
              Post that you're short on players — or jump into a match happening tonight in your
              city.
            </p>
          </div>
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button
                size="lg"
                onClick={(e) => {
                  if (!session) {
                    e.preventDefault();
                    signIn();
                  }
                }}
              >
                + Post a match
              </Button>
            </DialogTrigger>
            {session && (
              <CreateMatchDialog
                defaultName={session.name}
                onClose={() => setCreateOpen(false)}
                onSubmit={async (payload) => {
                  try {
                    await createFn({ data: payload });
                    toast.success("Match posted!");
                    setCreateOpen(false);
                    qc.invalidateQueries({ queryKey: ["matches"] });
                  } catch (e: any) {
                    toast.error(e.message ?? "Failed to post");
                  }
                }}
              />
            )}
          </Dialog>
        </div>

        <div className="flex flex-wrap gap-3 mb-6">
          <Select value={filterCat} onValueChange={(v) => setFilterCat(v as any)}>
            <SelectTrigger className="w-40 bg-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All sports</SelectItem>
              <SelectItem value="football">⚽ Football</SelectItem>
              <SelectItem value="basketball">🏀 Basketball</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterCity} onValueChange={setFilterCity}>
            <SelectTrigger className="w-48 bg-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All cities</SelectItem>
              {CITIES.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {matchesQ.isLoading ? (
          <p className="text-muted-foreground">Loading matches…</p>
        ) : rows.length === 0 ? (
          <Card className="p-10 text-center">
            <div className="text-4xl mb-3">🎯</div>
            <p className="font-semibold">No open matches right now.</p>
            <p className="text-sm text-muted-foreground mt-1">
              Be the first — post one and players will find you.
            </p>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {rows.map((m: any) => {
              const isHost = session?.userId === m.host_user_id;
              const joined =
                !!session && (m.participants ?? []).some((p: any) => p.user_id === session.userId);
              const currentPlayers = m.participants_count ?? 0;
              const spotsLeft = Math.max(0, m.players_needed - currentPlayers);
              return (
                <Card key={m.id} className="p-5 flex flex-col gap-3 hover:shadow-md transition">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant={m.category === "football" ? "default" : "secondary"}>
                          {m.category === "football" ? "⚽ Football" : "🏀 Basketball"}
                        </Badge>
                        <Badge variant="outline">{m.city}</Badge>
                      </div>
                      <p className="font-semibold text-lg">{formatWhen(m.scheduled_at)}</p>
                      <p className="text-sm text-muted-foreground">Hosted by {m.host_name}</p>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold">{spotsLeft}</div>
                      <div className="text-xs text-muted-foreground">spots left</div>
                    </div>
                  </div>
                  {m.notes && (
                    <p className="text-sm bg-muted/50 rounded p-2 whitespace-pre-wrap">{m.notes}</p>
                  )}
                  {(m.participants ?? []).length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {m.participants.slice(0, 6).map((p: any) => (
                        <Badge key={p.id} variant="outline" className="text-xs">
                          {p.display_name}
                        </Badge>
                      ))}
                    </div>
                  )}
                  <div className="flex gap-2 mt-auto pt-2">
                    {!session ? (
                      <Button className="flex-1" onClick={signIn}>
                        Sign in to join
                      </Button>
                    ) : isHost ? (
                      <Button
                        variant="destructive"
                        className="flex-1"
                        onClick={() => cancelM.mutate({ match_id: m.id })}
                      >
                        Cancel match
                      </Button>
                    ) : joined ? (
                      <Button
                        variant="outline"
                        className="flex-1"
                        onClick={() => leaveM.mutate({ match_id: m.id })}
                      >
                        Leave
                      </Button>
                    ) : (
                      <Button
                        className="flex-1"
                        disabled={spotsLeft === 0 || joinM.isPending}
                        onClick={() => joinM.mutate({ match_id: m.id })}
                      >
                        {spotsLeft === 0 ? "Full" : "Join match"}
                      </Button>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

function CreateMatchDialog({
  defaultName,
  onSubmit,
  onClose,
}: {
  defaultName: string;
  onSubmit: (payload: any) => void | Promise<void>;
  onClose: () => void;
}) {
  const [category, setCategory] = useState<"football" | "basketball">("football");
  const [city, setCity] = useState("Tashkent");
  const [when, setWhen] = useState<string>(() => {
    const d = new Date(Date.now() + 3 * 3600 * 1000);
    d.setMinutes(0, 0, 0);
    // format YYYY-MM-DDTHH:MM for datetime-local
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  });
  const [players, setPlayers] = useState(4);
  const [name, setName] = useState(defaultName);
  const [notes, setNotes] = useState("");
  const [contact, setContact] = useState("");
  const [submitting, setSubmitting] = useState(false);

  return (
    <DialogContent className="max-w-md">
      <DialogHeader>
        <DialogTitle>Post a match</DialogTitle>
      </DialogHeader>
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Sport</Label>
            <Select value={category} onValueChange={(v) => setCategory(v as any)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="football">⚽ Football</SelectItem>
                <SelectItem value="basketball">🏀 Basketball</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>City</Label>
            <Select value={city} onValueChange={setCity}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CITIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div>
          <Label>When</Label>
          <Input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Players needed</Label>
            <Input
              type="number"
              min={1}
              max={20}
              value={players}
              onChange={(e) => setPlayers(Number(e.target.value))}
            />
          </div>
          <div>
            <Label>Your name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </div>
        </div>
        <div>
          <Label>Notes (optional)</Label>
          <Textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Venue name, skill level, etc."
            rows={2}
          />
        </div>
        <div>
          <Label>Contact (optional)</Label>
          <Input
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            placeholder="@telegram or phone"
          />
        </div>
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button
          disabled={submitting || !name.trim()}
          onClick={async () => {
            setSubmitting(true);
            try {
              await onSubmit({
                category,
                city,
                scheduled_at: new Date(when).toISOString(),
                players_needed: players,
                host_name: name.trim(),
                notes: notes.trim() || null,
                contact: contact.trim() || null,
              });
            } finally {
              setSubmitting(false);
            }
          }}
        >
          {submitting ? "Posting…" : "Post match"}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}
