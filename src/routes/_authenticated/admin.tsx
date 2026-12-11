import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  listVenues,
  saveVenue,
  deleteVenue,
  checkIsAdmin,
  grantSelfAdmin,
  type VenueInputType,
} from "@/lib/venues.functions";
import {
  listAllSuggestions,
  updateSuggestionStatus,
  type SuggestionRow,
} from "@/lib/suggestions.functions";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Pencil, Trash2, Plus, LogOut, Upload } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({ meta: [{ title: "Admin — Sport Venues UZ" }] }),
  component: AdminPage,
});

type Venue = VenueInputType & { id: string; created_at?: string };

const emptyForm: VenueInputType = {
  category: "football",
  name: "",
  city: "",
  address: "",
  phone: "",
  price: "",
  description: "",
  cover_image_url: "",
  latitude: null,
  longitude: null,
  features: [],
  owner_contact: "",
  is_published: true,
};

function AdminPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const checkAdminFn = useServerFn(checkIsAdmin);
  const grantAdminFn = useServerFn(grantSelfAdmin);
  const listFn = useServerFn(listVenues);
  const saveFn = useServerFn(saveVenue);
  const deleteFn = useServerFn(deleteVenue);
  const suggestionsFn = useServerFn(listAllSuggestions);
  const updateSuggestionFn = useServerFn(updateSuggestionStatus);

  const adminQ = useQuery({ queryKey: ["is-admin"], queryFn: () => checkAdminFn() });
  const isAdmin = adminQ.data?.isAdmin;

  const venuesQ = useQuery({
    queryKey: ["venues"],
    queryFn: () => listFn(),
    enabled: !!isAdmin,
  });

  const suggestionsQ = useQuery({
    queryKey: ["all-suggestions"],
    queryFn: () => suggestionsFn(),
    enabled: !!isAdmin,
  });

  const updateSuggestionMut = useMutation({
    mutationFn: (input: { id: string; status: SuggestionRow["status"]; admin_notes?: string | null }) =>
      updateSuggestionFn({ data: input }),
    onSuccess: () => {
      toast.success("Suggestion updated");
      qc.invalidateQueries({ queryKey: ["all-suggestions"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Venue | null>(null);
  const [form, setForm] = useState<VenueInputType>(emptyForm);
  const [featuresText, setFeaturesText] = useState("");
  const [uploading, setUploading] = useState(false);

  const saveMut = useMutation({
    mutationFn: (data: VenueInputType) => saveFn({ data }),
    onSuccess: () => {
      toast.success("Saved");
      setOpen(false);
      qc.invalidateQueries({ queryKey: ["venues"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const delMut = useMutation({
    mutationFn: (id: string) => deleteFn({ data: { id } }),
    onSuccess: () => {
      toast.success("Deleted");
      qc.invalidateQueries({ queryKey: ["venues"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const grantMut = useMutation({
    mutationFn: () => grantAdminFn(),
    onSuccess: () => {
      toast.success("You are now admin");
      qc.invalidateQueries({ queryKey: ["is-admin"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  function openNew() {
    setEditing(null);
    setForm(emptyForm);
    setFeaturesText("");
    setOpen(true);
  }
  function openEdit(v: Venue) {
    setEditing(v);
    setForm({
      id: v.id,
      category: v.category,
      name: v.name,
      city: v.city,
      address: v.address,
      phone: v.phone,
      price: v.price,
      description: v.description ?? "",
      cover_image_url: v.cover_image_url ?? "",
      latitude: v.latitude ?? null,
      longitude: v.longitude ?? null,
      features: v.features ?? [],
      owner_contact: v.owner_contact ?? "",
      is_published: v.is_published,
    });
    setFeaturesText((v.features ?? []).join(", "));
    setOpen(true);
  }

  async function handleUpload(file: File) {
    setUploading(true);
    try {
      const ext = file.name.split(".").pop() ?? "jpg";
      const path = `${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from("venue-images").upload(path, file, { upsert: false });
      if (error) throw error;
      const { data: signed } = await supabase.storage.from("venue-images").createSignedUrl(path, 60 * 60 * 24 * 365 * 5);
      if (!signed) throw new Error("Could not get URL");
      setForm((f) => ({ ...f, cover_image_url: signed.signedUrl }));
      toast.success("Image uploaded");
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setUploading(false);
    }
  }

  function onSave() {
    const payload: VenueInputType = {
      ...form,
      features: featuresText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      cover_image_url: form.cover_image_url || null,
      description: form.description || null,
      owner_contact: form.owner_contact || null,
    };
    saveMut.mutate(payload);
  }

  async function signOut() {
    await supabase.auth.signOut();
    navigate({ to: "/auth" });
  }

  const venues = (venuesQ.data ?? []) as Venue[];
  const grouped = useMemo(() => {
    return {
      football: venues.filter((v) => v.category === "football"),
      basketball: venues.filter((v) => v.category === "basketball"),
    };
  }, [venues]);

  if (adminQ.isLoading) return <div className="p-8">Loading…</div>;

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="max-w-md p-8 space-y-4 text-center">
          <h1 className="text-2xl font-bold">Admin access required</h1>
          <p className="text-sm text-muted-foreground">
            You are signed in but you don't have the admin role yet. If no admin exists, you can claim it now.
          </p>
          <Button onClick={() => grantMut.mutate()} disabled={grantMut.isPending} className="w-full">
            Claim admin (first user only)
          </Button>
          <Button variant="outline" onClick={signOut} className="w-full">Sign out</Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="border-b bg-card">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">Sport Venues UZ — Admin</h1>
            <p className="text-xs text-muted-foreground">Manage football & basketball venues shown in the Telegram bot</p>
          </div>
          <div className="flex gap-2">
            <Button onClick={openNew}><Plus className="w-4 h-4 mr-2" />New venue</Button>
            <Button variant="outline" onClick={signOut}><LogOut className="w-4 h-4 mr-2" />Sign out</Button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8 space-y-10">
        {(["football", "basketball"] as const).map((cat) => (
          <section key={cat}>
            <h2 className="text-lg font-semibold mb-3">
              {cat === "football" ? "⚽ Football fields" : "🏀 Basketball courts"}
              <span className="text-sm text-muted-foreground font-normal ml-2">({grouped[cat].length})</span>
            </h2>
            {grouped[cat].length === 0 ? (
              <p className="text-sm text-muted-foreground">No venues yet. Click "New venue" to add one.</p>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {grouped[cat].map((v) => (
                  <Card key={v.id} className="p-4 space-y-2">
                    {v.cover_image_url && (
                      <img src={v.cover_image_url} alt={v.name} className="w-full h-32 object-cover rounded" />
                    )}
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-semibold truncate">{v.name}</div>
                        <div className="text-xs text-muted-foreground truncate">{v.city} · {v.address}</div>
                      </div>
                      {!v.is_published && <Badge variant="secondary">Draft</Badge>}
                    </div>
                    <div className="text-sm">💰 {v.price} · 📞 {v.phone}</div>
                    <div className="flex gap-2 pt-2">
                      <Button size="sm" variant="outline" onClick={() => openEdit(v)}><Pencil className="w-3 h-3 mr-1" />Edit</Button>
                      <Button size="sm" variant="outline" onClick={() => confirm(`Delete "${v.name}"?`) && delMut.mutate(v.id)}>
                        <Trash2 className="w-3 h-3 mr-1" />Delete
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </section>
        ))}

        <section>
          <h2 className="text-lg font-semibold mb-3">
            💡 User suggestions
            <span className="text-sm text-muted-foreground font-normal ml-2">
              ({(suggestionsQ.data ?? []).length})
            </span>
          </h2>
          {suggestionsQ.isLoading ? (
            <p className="text-sm text-muted-foreground">Loading…</p>
          ) : (suggestionsQ.data ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">No suggestions yet.</p>
          ) : (
            <div className="space-y-3">
              {(suggestionsQ.data ?? []).map((s) => (
                <SuggestionCard
                  key={s.id}
                  s={s}
                  onUpdate={(status, admin_notes) => updateSuggestionMut.mutate({ id: s.id, status, admin_notes })}
                  busy={updateSuggestionMut.isPending}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit venue" : "New venue"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Category">
                <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v as any })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="football">⚽ Football</SelectItem>
                    <SelectItem value="basketball">🏀 Basketball</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field label="City">
                <Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="Tashkent" />
              </Field>
            </div>
            <Field label="Name">
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Yunusabad Arena" />
            </Field>
            <Field label="Address">
              <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Amir Temur ko'chasi 12" />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Phone">
                <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+998 90 123 45 67" />
              </Field>
              <Field label="Price">
                <Input value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="200 000 so'm / soat" />
              </Field>
            </div>
            <Field label="Description">
              <Textarea value={form.description ?? ""} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} />
            </Field>
            <Field label="Cover image">
              <div className="space-y-2">
                {form.cover_image_url && <img src={form.cover_image_url} alt="cover" className="h-32 rounded object-cover" />}
                <div className="flex gap-2">
                  <Input value={form.cover_image_url ?? ""} onChange={(e) => setForm({ ...form, cover_image_url: e.target.value })} placeholder="https://…" />
                  <label className="inline-flex items-center gap-2 px-3 rounded-md border cursor-pointer hover:bg-accent text-sm">
                    <Upload className="w-3 h-3" /> {uploading ? "…" : "Upload"}
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0])} />
                  </label>
                </div>
              </div>
            </Field>
            <Field label="Features (comma separated)">
              <Input value={featuresText} onChange={(e) => setFeaturesText(e.target.value)} placeholder="Yorug'lik, Dush, Parking, Sun'iy maydon" />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Latitude">
                <Input type="number" step="any" value={form.latitude ?? ""} onChange={(e) => setForm({ ...form, latitude: e.target.value === "" ? null : Number(e.target.value) })} />
              </Field>
              <Field label="Longitude">
                <Input type="number" step="any" value={form.longitude ?? ""} onChange={(e) => setForm({ ...form, longitude: e.target.value === "" ? null : Number(e.target.value) })} />
              </Field>
            </div>
            <Field label="Owner contact (phone, @username, or URL)">
              <Input value={form.owner_contact ?? ""} onChange={(e) => setForm({ ...form, owner_contact: e.target.value })} placeholder="@arena_owner or +998…" />
            </Field>
            <div className="flex items-center gap-3">
              <Switch checked={form.is_published} onCheckedChange={(v) => setForm({ ...form, is_published: v })} />
              <span className="text-sm">Published (visible in bot)</span>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={onSave} disabled={saveMut.isPending}>{saveMut.isPending ? "Saving…" : "Save"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs">{label}</Label>
      {children}
    </div>
  );
}

function SuggestionCard({
  s,
  onUpdate,
  busy,
}: {
  s: SuggestionRow;
  onUpdate: (status: SuggestionRow["status"], admin_notes: string | null) => void;
  busy: boolean;
}) {
  const [notes, setNotes] = useState(s.admin_notes ?? "");
  const [status, setStatus] = useState<SuggestionRow["status"]>(s.status);
  const statusColor: Record<SuggestionRow["status"], string> = {
    pending: "bg-muted text-foreground",
    in_progress: "bg-sky-500 text-white",
    accepted: "bg-emerald-600 text-white",
    declined: "bg-destructive text-destructive-foreground",
  };
  return (
    <Card className="p-4 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span>{s.category === "football" ? "⚽" : "🏀"}</span>
            <span className="font-semibold truncate">{s.name}</span>
          </div>
          <div className="text-xs text-muted-foreground mt-0.5">
            {s.city} · {s.address}
          </div>
          <div className="text-xs text-muted-foreground">
            📞 {s.phone}{s.price ? ` · 💰 ${s.price}` : ""}
          </div>
          {s.description && <p className="text-sm mt-2">{s.description}</p>}
          <div className="text-[11px] text-muted-foreground mt-1">
            Sent {new Date(s.created_at).toLocaleString()}
          </div>
        </div>
        <Badge className={statusColor[s.status]}>{s.status.replace("_", " ")}</Badge>
      </div>
      <div className="grid sm:grid-cols-[180px_1fr_auto] gap-2 items-start">
        <Select value={status} onValueChange={(v) => setStatus(v as SuggestionRow["status"])}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="in_progress">In progress</SelectItem>
            <SelectItem value="accepted">Accepted</SelectItem>
            <SelectItem value="declined">Declined</SelectItem>
          </SelectContent>
        </Select>
        <Textarea
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Note visible to the user (optional)"
          maxLength={2000}
        />
        <Button size="sm" disabled={busy} onClick={() => onUpdate(status, notes || null)}>
          Save
        </Button>
      </div>
    </Card>
  );
}