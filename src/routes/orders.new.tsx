import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Printer } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { PhotoSlot } from "@/components/PhotoSlot";
import { Field, TextField } from "@/components/Field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  useDB,
  setDB,
  uid,
  nextOrderNumber,
  orderPhotoToDataUrl,
  money,
  sizeProfiles,
} from "@/lib/store";
import { MEASUREMENT_FIELDS, type OrderStatus } from "@/lib/types";

export const Route = createFileRoute("/orders/new")({
  head: () => ({
    meta: [
      { title: "New Order — Cosily Designer Studio" },
      {
        name: "description",
        content: "Create a boutique order with design photo and measurements.",
      },
      { property: "og:title", content: "New Order — Cosily Designer Studio" },
      {
        property: "og:description",
        content: "Create an order with design photo and measurements.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: NewOrder,
});

function NewOrder() {
  const db = useDB();
  const navigate = useNavigate();
  const today = new Date().toISOString().slice(0, 10);

  const [clientId, setClientId] = useState("");
  const [profileId, setProfileId] = useState("self");
  const [orderNumber, setOrderNumber] = useState("");
  const [orderDate, setOrderDate] = useState(today);
  const [deliveryDate, setDeliveryDate] = useState("");
  const [status, setStatus] = useState<OrderStatus>("pending");
  const [notes, setNotes] = useState("");
  const [photo, setPhoto] = useState<string | undefined>(undefined);
  const [photo2, setPhoto2] = useState<string | undefined>(undefined);
  const [photo3, setPhoto3] = useState<string | undefined>(undefined);
  const [photo4, setPhoto4] = useState<string | undefined>(undefined);
  const [price, setPrice] = useState("");
  const [advance, setAdvance] = useState("");

  const autoNumber = useMemo(() => nextOrderNumber(db), [db]);
  const client = db.clients.find((c) => c.id === clientId);
  const profiles = client ? sizeProfiles(client) : [];
  const activeProfile = profiles.find((p) => p.id === profileId) ?? profiles[0];
  const balance = Math.max(0, (Number(price) || 0) - (Number(advance) || 0));

  function save(andPrint = false) {
    if (!client) {
      toast.error("Choose a client first");
      return;
    }
    const id = uid();
    const saved = setDB((d) => ({
      ...d,
      orders: [
        ...d.orders,
        {
          id,
          orderNumber: orderNumber.trim() || autoNumber,
          orderDate,
          deliveryDate,
          clientId: client.id,
          clientName: client.name,
          phone: client.phone,
          itemName: "",
          color: "",
          quantity: 1,
          ...(photo ? { photo } : {}),
          ...(photo2 ? { photo2 } : {}),
          ...(photo3 ? { photo3 } : {}),
          ...(photo4 ? { photo4 } : {}),
          notes,
          status,
          price: Number(price) || 0,
          advance: Number(advance) || 0,
          ...(activeProfile && activeProfile.id !== "self"
            ? { profileId: activeProfile.id, profileLabel: activeProfile.label }
            : {}),
        },
      ],
    }));
    if (!saved) {
      toast.error("Order could not be saved. Your device may be out of storage.");
      return;
    }
    toast.success("Order saved");
    navigate({
      to: "/orders/$id",
      params: { id },
      search: andPrint ? { print: "true" } : {},
    });
  }

  return (
    <AppShell title="New Order" subtitle="Saved client details fill in automatically">
      <div className="mx-auto grid max-w-4xl gap-5">
        <div className="card-soft p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Client">
              <Select
                value={clientId}
                onValueChange={(v) => {
                  setClientId(v);
                  setProfileId("self");
                }}
              >
                <SelectTrigger className="h-11 rounded-xl">
                  <SelectValue placeholder="Choose a saved client" />
                </SelectTrigger>
                <SelectContent>
                  {db.clients.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name} · {c.phone}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Phone Number">
              <Input
                readOnly
                value={client?.phone ?? ""}
                placeholder="Auto-filled from client"
                className="h-11 rounded-xl bg-muted"
              />
            </Field>
            {client ? (
              <Field label="Size for">
                <Select value={profileId} onValueChange={setProfileId}>
                  <SelectTrigger className="h-11 rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {profiles.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            ) : null}
            <TextField
              label="Order Number"
              value={orderNumber}
              onChange={setOrderNumber}
              placeholder={autoNumber}
            />
            <TextField label="Order Date" value={orderDate} onChange={setOrderDate} type="date" />
            <TextField
              label="Delivery Date"
              value={deliveryDate}
              onChange={setDeliveryDate}
              type="date"
            />
            <Field label="Order Status">
              <Select value={status} onValueChange={(v) => setStatus(v as OrderStatus)}>
                <SelectTrigger className="h-11 rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="ready">Ready</SelectItem>
                  <SelectItem value="delivered">Delivered</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <div className="sm:col-span-2">
              <Field label="Design / Picture">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <PhotoSlot
                    label="Photo 1"
                    value={photo}
                    onPick={async (f) => {
                      try {
                        setPhoto(await orderPhotoToDataUrl(f));
                      } catch {
                        toast.error("Could not process photo");
                      }
                    }}
                    onRemove={() => setPhoto(undefined)}
                  />
                  <PhotoSlot
                    label="Photo 2"
                    value={photo2}
                    onPick={async (f) => {
                      try {
                        setPhoto2(await orderPhotoToDataUrl(f));
                      } catch {
                        toast.error("Could not process photo");
                      }
                    }}
                    onRemove={() => setPhoto2(undefined)}
                  />
                  <PhotoSlot
                    label="Photo 3"
                    value={photo3}
                    onPick={async (f) => {
                      try {
                        setPhoto3(await orderPhotoToDataUrl(f));
                      } catch {
                        toast.error("Could not process photo");
                      }
                    }}
                    onRemove={() => setPhoto3(undefined)}
                  />
                  <PhotoSlot
                    label="Photo 4"
                    value={photo4}
                    onPick={async (f) => {
                      try {
                        setPhoto4(await orderPhotoToDataUrl(f));
                      } catch {
                        toast.error("Could not process photo");
                      }
                    }}
                    onRemove={() => setPhoto4(undefined)}
                  />
                </div>
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field label="Notes">
                <Textarea
                  rows={2}
                  className="rounded-xl"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </Field>
            </div>
          </div>
        </div>

        <div className="card-soft p-5">
          <h2 className="mb-1 text-lg font-semibold">Measurements</h2>
          <p className="mb-4 text-sm text-muted-foreground">
            {client
              ? `Saved sizes for ${activeProfile?.label ?? client.name}${activeProfile && activeProfile.id !== "self" ? ` (${client.name})` : ""}`
              : "Choose a client to see their saved sizes"}
          </p>
          {activeProfile ? (
            <div className="grid grid-cols-2 gap-x-8 gap-y-1 sm:grid-cols-3">
              {MEASUREMENT_FIELDS.map((f) => (
                <div key={f.key} className="flex justify-between border-b border-border py-1.5">
                  <span className="text-sm text-muted-foreground">{f.label}</span>
                  <span className="text-sm font-medium">
                    {activeProfile.measurements?.[f.key] || "—"}
                  </span>
                </div>
              ))}
              {activeProfile.measurements?.notes ? (
                <p className="col-span-full mt-2 text-sm">{activeProfile.measurements.notes}</p>
              ) : null}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              {client
                ? "No measurements saved yet — add them from the client page."
                : "No client selected."}
            </p>
          )}
        </div>

        <div className="card-soft p-5">
          <h2 className="mb-4 text-lg font-semibold">Payment</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <TextField label="Price" value={price} onChange={setPrice} inputMode="decimal" />
            <TextField
              label="Advance Paid"
              value={advance}
              onChange={setAdvance}
              inputMode="decimal"
            />
            <Field label="Balance">
              <Input
                readOnly
                value={money(balance, db.settings.currency)}
                className="h-11 rounded-xl bg-muted"
              />
            </Field>
          </div>
        </div>
      </div>

      <div className="no-print sticky bottom-16 mt-5 flex gap-3 lg:bottom-4">
        <Button onClick={() => save()} className="h-12 flex-1 rounded-xl text-base sm:flex-none sm:px-10">
          Save order
        </Button>
        <Button
          variant="outline"
          onClick={() => save(true)}
          className="h-12 flex-1 rounded-xl text-base sm:flex-none sm:px-8"
        >
          <Printer className="mr-2 h-4 w-4" /> Save & Print
        </Button>
      </div>
    </AppShell>
  );
}
