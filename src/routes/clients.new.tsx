import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { Field, TextField } from "@/components/Field";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { setDB, uid } from "@/lib/store";

export const Route = createFileRoute("/clients/new")({
  head: () => ({
    meta: [
      { title: "Add Client — Cosily Designer Studio" },
      { name: "description", content: "Save a new boutique client with full contact details." },
      { property: "og:title", content: "Add Client — Cosily Designer Studio" },
      { property: "og:description", content: "Save a new boutique client with contact details." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: NewClient,
});

function NewClient() {
  const navigate = useNavigate();
  const [f, setF] = useState({
    name: "",
    phone: "",
    whatsapp: "",
    address: "",
    city: "",
    state: "",
    country: "Pakistan",
    zip: "",
    notes: "",
  });
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));

  function save() {
    if (!f.name.trim()) {
      toast.error("Client name is required");
      return;
    }
    const id = uid();
    const saved = setDB((db) => ({
      ...db,
      clients: [
        ...db.clients,
        { id, ...f, whatsapp: f.whatsapp || f.phone, createdAt: new Date().toISOString() },
      ],
    }));
    if (!saved) {
      toast.error("Could not save client: this browser's storage is full. Remove an unused order photo and try again.");
      return;
    }
    toast.success("Client saved");
    navigate({ to: "/clients/$id", params: { id } });
  }

  return (
    <AppShell title="Add Client" subtitle="Contact details are reused for future orders">
      <div className="card-soft mx-auto max-w-3xl p-5 sm:p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Client Name" value={f.name} onChange={set("name")} />
          <TextField label="Phone Number" value={f.phone} onChange={set("phone")} inputMode="tel" />
          <TextField
            label="WhatsApp Number"
            value={f.whatsapp}
            onChange={set("whatsapp")}
            inputMode="tel"
            placeholder="Same as phone if empty"
          />
          <TextField label="City" value={f.city} onChange={set("city")} />
          <TextField label="State" value={f.state} onChange={set("state")} />
          <TextField label="Country" value={f.country} onChange={set("country")} />
          <TextField
            label="ZIP / PIN Code"
            value={f.zip}
            onChange={set("zip")}
            inputMode="numeric"
          />
          <div className="sm:col-span-2">
            <Field label="Address">
              <Textarea
                value={f.address}
                onChange={(e) => set("address")(e.target.value)}
                className="rounded-xl"
                rows={2}
              />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Notes">
              <Textarea
                value={f.notes}
                onChange={(e) => set("notes")(e.target.value)}
                className="rounded-xl"
                rows={2}
              />
            </Field>
          </div>
        </div>
      </div>

      <div className="no-print sticky bottom-16 mt-5 flex gap-3 lg:bottom-4">
        <Button onClick={save} className="h-12 flex-1 rounded-xl text-base sm:flex-none sm:px-10">
          Save client
        </Button>
      </div>
    </AppShell>
  );
}
