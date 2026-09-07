import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Phone, MessageCircle, Printer, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Field, TextField } from "@/components/Field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDB, setDB, money, balanceFor } from "@/lib/store";
import { MEASUREMENT_FIELDS, type Client, type Measurements } from "@/lib/types";

export const Route = createFileRoute("/clients/$id")({
  head: () => ({
    meta: [
      { title: "Client Profile — Cosily Designer Studio" },
      { name: "description", content: "Client details, measurements and order history." },
      { property: "og:title", content: "Client Profile — Cosily Designer Studio" },
      { property: "og:description", content: "Client details, measurements and order history." },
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
                  <p className="text-xs text-muted-foreground">
                    {o.orderNumber} · {o.department}
                  </p>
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
              setDB((d) => ({ ...d, clients: d.clients.filter((c) => c.id !== client.id) }));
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
    setDB((db) => ({
      ...db,
      clients: db.clients.map((c) => (c.id === client.id ? { ...c, ...f } : c)),
    }));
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
  const [m, setM] = useState<Measurements>(client.measurements ?? {});

  function save() {
    setDB((d) => ({
      ...d,
      clients: d.clients.map((c) =>
        c.id === client.id
          ? { ...c, measurements: { ...m, updatedAt: new Date().toISOString() } }
          : c,
      ),
    }));
    toast.success("Measurements saved");
  }

  return (
    <div>
      <div className="print-sheet card-soft p-5">
        <div className="mb-4 border-b border-border pb-4">
          <p className="hidden font-display text-2xl font-semibold print:block">
            {db.settings.shopName} — Measurement Sheet
          </p>
          <p className="font-display text-xl font-semibold">{client.name}</p>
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
        <Button variant="outline" className="h-11 rounded-xl" onClick={() => window.print()}>
          <Printer className="mr-2 h-4 w-4" /> Print measurement sheet
        </Button>
      </div>
    </div>
  );
}
