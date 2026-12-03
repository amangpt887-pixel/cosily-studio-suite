import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { toPng } from "html-to-image";
import { Phone, MessageCircle, Printer, Trash2, Plus, Image as ImageIcon } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Field, TextField } from "@/components/Field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useDB, setDB, money, balanceFor, uid, sizeProfiles } from "@/lib/store";
import { MEASUREMENT_FIELDS, type Client, type Measurements } from "@/lib/types";

export const Route = createFileRoute("/clients/$id")({
  head: () => ({
    meta: [
      { title: "Client Profile — Cosily Designer Studio" },
      { name: "description", content: "Client details, measurements and order history." },
      { property: "og:title", content: "Client Profile — Cosily Designer Studio" },
      { property: "og:description", content: "Client details, measurements and order history." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ClientProfile,
});

function ClientProfile() {
  const { id } = Route.useParams();
  const db = useDB();
  const navigate = useNavigate();
  const client = db.clients.find((c) => c.id === id);

  if (!client) {
    return (
      <AppShell title="Client not found">
        <p className="text-sm text-muted-foreground">
          This client no longer exists.{" "}
          <Link to="/clients" className="underline">
            Back to clients
          </Link>
        </p>
      </AppShell>
    );
  }

  const orders = db.orders.filter((o) => o.clientId === client.id);
  const wa = (client.whatsapp || client.phone).replace(/\D/g, "");

  return (
    <AppShell
      title={client.name}
      subtitle={[client.phone, client.city].filter(Boolean).join(" · ")}
      actions={
        <>
          {client.phone ? (
            <Button asChild variant="outline" className="rounded-xl">
              <a href={`tel:${client.phone}`}>
                <Phone className="mr-2 h-4 w-4" /> Call
              </a>
            </Button>
          ) : null}
          {wa ? (
            <Button asChild variant="outline" className="rounded-xl">
              <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer">
                <MessageCircle className="mr-2 h-4 w-4" /> WhatsApp
              </a>
            </Button>
          ) : null}
          <Button asChild className="rounded-xl">
            <Link to="/orders/new" search={{ client: client.id }}>
              New order
            </Link>
          </Button>
        </>
      }
    >
      <Tabs defaultValue="measurements">
        <TabsList className="rounded-xl">
          <TabsTrigger value="measurements">Measurements</TabsTrigger>
          <TabsTrigger value="orders">Orders ({orders.length})</TabsTrigger>
          <TabsTrigger value="details">Details</TabsTrigger>
        </TabsList>

        <TabsContent value="measurements" className="mt-5">
          <MeasurementForm client={client} />
        </TabsContent>

        <TabsContent value="orders" className="mt-5">
          {orders.length === 0 ? (
            <p className="text-sm text-muted-foreground">No orders for this client yet.</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {orders.map((o) => (
                <Link
                  key={o.id}
                  to="/orders/$id"
                  params={{ id: o.id }}
                  className="card-soft p-4 transition-colors hover:bg-accent/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-medium">{o.itemName || "Order"}</p>
                    <Badge variant="secondary" className="capitalize">
                      {o.status}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{o.orderNumber}</p>
                  <p className="mt-1 text-sm">
                    {money(o.price, db.settings.currency)} · balance{" "}
                    {money(balanceFor(db, o), db.settings.currency)}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="details" className="mt-5">
          <DetailsForm client={client} />
          <Button
            variant="outline"
            className="mt-4 rounded-xl text-destructive"
            onClick={() => {
              const saved = setDB((d) => ({ ...d, clients: d.clients.filter((c) => c.id !== client.id) }));
              if (!saved) {
                toast.error("Could not delete client because this browser's storage is full.");
                return;
              }
              toast.success("Client deleted");
              navigate({ to: "/clients" });
            }}
          >
            <Trash2 className="mr-2 h-4 w-4" /> Delete client
          </Button>
        </TabsContent>
      </Tabs>
    </AppShell>
  );
}

function DetailsForm({ client }: { client: Client }) {
  const [f, setF] = useState({ ...client });
  const set = (k: keyof Client) => (v: string) => setF((p) => ({ ...p, [k]: v }));

  function save() {
    const saved = setDB((db) => ({
      ...db,
      clients: db.clients.map((c) => (c.id === client.id ? { ...c, ...f } : c)),
    }));
    if (!saved) {
      toast.error("Could not save client changes because this browser's storage is full.");
      return;
    }
    toast.success("Client updated");
  }

  return (
    <div className="card-soft max-w-3xl p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Client Name" value={f.name} onChange={set("name")} />
        <TextField label="Phone Number" value={f.phone} onChange={set("phone")} inputMode="tel" />
        <TextField
          label="WhatsApp Number"
          value={f.whatsapp}
          onChange={set("whatsapp")}
          inputMode="tel"
        />
        <TextField label="City" value={f.city} onChange={set("city")} />
        <TextField label="State" value={f.state} onChange={set("state")} />
        <TextField label="Country" value={f.country} onChange={set("country")} />
        <TextField label="ZIP / PIN Code" value={f.zip} onChange={set("zip")} />
        <div className="sm:col-span-2">
          <Field label="Address">
            <Textarea
              rows={2}
              className="rounded-xl"
              value={f.address}
              onChange={(e) => set("address")(e.target.value)}
            />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Notes">
            <Textarea
              rows={2}
              className="rounded-xl"
              value={f.notes}
              onChange={(e) => set("notes")(e.target.value)}
            />
          </Field>
        </div>
      </div>
      <Button onClick={save} className="mt-5 h-11 rounded-xl px-8">
        Save changes
      </Button>
    </div>
  );
}

function MeasurementForm({ client }: { client: Client }) {
  const db = useDB();
  const pictureRef = useRef<HTMLDivElement>(null);
  const profiles = sizeProfiles(client);
  const [activeId, setActiveId] = useState(profiles[0]?.id ?? "self");
  const active = profiles.find((p) => p.id === activeId) ?? profiles[0];
  const [m, setM] = useState<Measurements>(active?.measurements ?? {});
  const [adding, setAdding] = useState(false);
  const [newLabel, setNewLabel] = useState("");

  async function savePicture() {
    if (!pictureRef.current) return;
    const originalStyle = pictureRef.current.getAttribute("style");
    try {
      Object.assign(pictureRef.current.style, {
        position: "absolute",
        left: "0",
        top: "0",
        zIndex: "auto",
      });
      const dataUrl = await toPng(pictureRef.current, {
        pixelRatio: 2,
        backgroundColor: "#ffffff",
      });
      if (originalStyle === null) pictureRef.current.removeAttribute("style");
      else pictureRef.current.setAttribute("style", originalStyle);
      const profileName = active?.label ?? client.name;
      const filename = `${profileName}-measurements.png`.replace(/[^a-z0-9-_.]/gi, "-");
      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = filename;
      link.click();
      toast.success("Measurement picture saved");
    } catch {
      if (originalStyle === null) pictureRef.current?.removeAttribute("style");
      else pictureRef.current?.setAttribute("style", originalStyle);
      toast.error("Could not save the measurement picture");
    }
  }

  function selectProfile(id: string) {
    const p = profiles.find((x) => x.id === id);
    setActiveId(id);
    setM(p?.measurements ?? {});
  }

  function save() {
    const data = { ...m, updatedAt: new Date().toISOString() };
    const saved = setDB((d) => ({
      ...d,
      clients: d.clients.map((c) => {
        if (c.id !== client.id) return c;
        if (!active || active.id === "self") return { ...c, measurements: data };
        return {
          ...c,
          profiles: (c.profiles ?? []).map((p) =>
            p.id === active?.id ? { ...p, measurements: data } : p,
          ),
        };
      }),
    }));
    if (!saved) {
      toast.error("Could not save measurements because this browser's storage is full.");
      return;
    }
    toast.success("Measurements saved");
  }

  function addProfile() {
    const label = newLabel.trim();
    if (!label) {
      toast.error("Enter a name, e.g. Daughter, Sister");
      return;
    }
    const id = uid();
    const saved = setDB((d) => ({
      ...d,
      clients: d.clients.map((c) =>
        c.id === client.id
          ? { ...c, profiles: [...(c.profiles ?? []), { id, label, measurements: {} }] }
          : c,
      ),
    }));
    if (!saved) {
      toast.error("Could not add size profile because this browser's storage is full.");
      return;
    }
    toast.success(`Size profile "${label}" added`);
    setNewLabel("");
    setAdding(false);
    setActiveId(id);
    setM({});
  }

  function deleteProfile() {
    if (!active || active.id === "self") return;
    if (!window.confirm(`Delete size profile "${active.label}"?`)) return;
    const saved = setDB((d) => ({
      ...d,
      clients: d.clients.map((c) =>
        c.id === client.id
          ? { ...c, profiles: (c.profiles ?? []).filter((p) => p.id !== active.id) }
          : c,
      ),
    }));
    if (!saved) {
      toast.error("Could not delete size profile because this browser's storage is full.");
      return;
    }
    toast.success("Size profile deleted");
    selectProfile("self");
  }

  return (
    <div>
      <div className="no-print mb-4 flex flex-wrap items-center gap-3">
        <Select value={active?.id ?? "self"} onValueChange={selectProfile}>
          <SelectTrigger className="h-11 w-56 rounded-xl">
            <SelectValue placeholder="Whose size?" />
          </SelectTrigger>
          <SelectContent>
            {profiles.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button variant="outline" className="rounded-xl" onClick={() => setAdding((v) => !v)}>
          <Plus className="mr-2 h-4 w-4" /> Add size (daughter, sister…)
        </Button>
        {active && active.id !== "self" ? (
          <Button
            variant="ghost"
            className="rounded-xl text-destructive"
            onClick={deleteProfile}
          >
            <Trash2 className="mr-2 h-4 w-4" /> Delete this size
          </Button>
        ) : null}
      </div>

      {adding ? (
        <div className="no-print mb-4 flex flex-wrap items-center gap-3">
          <Input
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            placeholder="Name, e.g. Daughter / Sister"
            className="h-11 w-56 rounded-xl"
          />
          <Button onClick={addProfile} className="h-11 rounded-xl">
            Save name
          </Button>
        </div>
      ) : null}

      <div className="print-sheet card-soft p-5">
        <div className="mb-4 border-b border-border pb-4">
          <p className="hidden font-display text-2xl font-semibold print:block">
            {db.settings.shopName} — Measurement Sheet
          </p>
          <p className="font-display text-xl font-semibold">
            {active && active.id !== "self" ? `${active.label} (${client.name})` : client.name}
          </p>
          <p className="text-sm text-muted-foreground">{client.phone}</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-3 xl:grid-cols-4">
          {MEASUREMENT_FIELDS.map((field) => (
            <Field key={field.key} label={field.label}>
              <Input
                inputMode="decimal"
                className="h-11 rounded-xl"
                value={m[field.key] ?? ""}
                onChange={(e) => setM((p) => ({ ...p, [field.key]: e.target.value }))}
              />
            </Field>
          ))}
        </div>
        <div className="mt-4">
          <Field label="Notes">
            <Textarea
              rows={2}
              className="rounded-xl"
              value={m.notes ?? ""}
              onChange={(e) => setM((p) => ({ ...p, notes: e.target.value }))}
            />
          </Field>
        </div>
      </div>
      <div className="no-print mt-5 flex flex-wrap gap-3">
        <Button onClick={save} className="h-11 rounded-xl px-8">
          Save measurements
        </Button>
        <Button variant="outline" className="h-11 rounded-xl" onClick={savePicture}>
          <ImageIcon className="mr-2 h-4 w-4" /> Save as picture
        </Button>
        <Button variant="outline" className="h-11 rounded-xl" onClick={() => window.print()}>
          <Printer className="mr-2 h-4 w-4" /> Print measurement sheet
        </Button>
      </div>
      <div
        ref={pictureRef}
        aria-hidden="true"
        className="fixed left-[-10000px] top-0 z-[-1] w-[800px] bg-background p-10 text-foreground"
      >
        <header className="mb-6 border-b border-border pb-5">
          <p className="font-display text-3xl font-semibold">{db.settings.shopName}</p>
          <p className="mt-1 text-sm text-muted-foreground">{db.settings.tagline}</p>
          {db.settings.phone || db.settings.address ? (
            <p className="mt-1 text-sm text-muted-foreground">
              {[db.settings.phone, db.settings.address].filter(Boolean).join(" · ")}
            </p>
          ) : null}
          <p className="mt-5 text-xl font-semibold">
            {active && active.id !== "self" ? `${active.label} (${client.name})` : client.name}
          </p>
          <div className="mt-1 grid grid-cols-2 gap-x-8 gap-y-1 text-sm text-muted-foreground">
            {[ 
              ["Phone", client.phone],
              ["WhatsApp", client.whatsapp],
              ["Address", client.address],
              ["City", client.city],
              ["State", client.state],
              ["Country", client.country],
              ["ZIP / PIN", client.zip],
            ]
              .filter(([, value]) => Boolean(value))
              .map(([label, value]) => (
                <p key={label}>
                  <span className="font-medium text-foreground">{label}: </span>{value}
                </p>
              ))}
          </div>
          {client.notes ? <p className="mt-2 text-sm">{client.notes}</p> : null}
        </header>
        <section>
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Measurements{active?.label ? ` — ${active.label}` : ""}
          </p>
          <div className="grid grid-cols-3 gap-x-8 gap-y-2">
            {MEASUREMENT_FIELDS.map((field) => (
              <div key={field.key} className="flex justify-between border-b border-border py-2">
                <span className="text-sm text-muted-foreground">{field.label}</span>
                <span className="text-sm font-medium">{m[field.key] || "—"}</span>
              </div>
            ))}
          </div>
          {m.notes ? <p className="mt-4 text-sm">{m.notes}</p> : null}
        </section>
      </div>
    </div>
  );
}
