import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { ImagePlus } from "lucide-react";
import { AppShell } from "@/components/AppShell";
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
  isBilling,
  isWorkshop,
  fileToDataUrl,
  money,
} from "@/lib/store";
import {
  DEPARTMENTS,
  MEASUREMENT_FIELDS,
  type Department,
  type OrderStatus,
} from "@/lib/types";

type NewOrderSearch = { client?: string | undefined };

export const Route = createFileRoute("/orders/new")({
  validateSearch: (search: Record<string, unknown>): NewOrderSearch => ({
    client: typeof search["client"] === "string" ? search["client"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "New Order — Cosily Designer Studio" },
      { name: "description", content: "Create a boutique order with design photo and department." },
      { property: "og:title", content: "New Order — Cosily Designer Studio" },
      { property: "og:description", content: "Create an order with design photo and department." },
    ],
  }),
  component: NewOrder,
});

function NewOrder() {
  const db = useDB();
  const navigate = useNavigate();
  const search = Route.useSearch();
  const today = new Date().toISOString().slice(0, 10);

  const [clientId, setClientId] = useState(search.client ?? "");
  const [orderNumber, setOrderNumber] = useState("");
  const [orderDate, setOrderDate] = useState(today);
  const [deliveryDate, setDeliveryDate] = useState("");
  const [itemName, setItemName] = useState("");
  const [color, setColor] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [department, setDepartment] = useState<Department>("Billing / Sales");
  const [status, setStatus] = useState<OrderStatus>("pending");
  const [notes, setNotes] = useState("");
  const [photo, setPhoto] = useState<string | undefined>(undefined);
  const [price, setPrice] = useState("");
  const [advance, setAdvance] = useState("");

  const autoNumber = useMemo(() => nextOrderNumber(db), [db]);
  const client = db.clients.find((c) => c.id === clientId);
  const showPayment = isBilling(department);
  const workshop = isWorkshop(department);
  const balance = Math.max(0, (Number(price) || 0) - (Number(advance) || 0));

  async function pickPhoto(file?: File) {
    if (!file) return;
    setPhoto(await fileToDataUrl(file));
  }

  function save() {
    if (!client) {
      toast.error("Choose a client first");
      return;
    }
    if (!itemName.trim()) {
      toast.error("Item name is required");
      return;
    }
    const id = uid();
    setDB((d) => ({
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
          itemName,
          color,
          quantity: Number(quantity) || 1,
          ...(photo ? { photo } : {}),
          department,
          notes,
          status,
          price: showPayment ? Number(price) || 0 : 0,
          advance: showPayment ? Number(advance) || 0 : 0,
        },
      ],
    }));
    toast.success("Order saved");
    navigate({ to: "/orders/$id", params: { id } });
  }

  return (
    <AppShell title="New Order" subtitle="Saved client details fill in automatically">
      <div className="mx-auto grid max-w-4xl gap-5">
        <div className="card-soft p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Client">
              <Select value={clientId} onValueChange={setClientId}>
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
            {workshop ? null : (
              <Field label="Phone Number">
                <Input
                  readOnly
                  value={client?.phone ?? ""}
                  placeholder="Auto-filled from client"
                  className="h-11 rounded-xl bg-muted"
                />
              </Field>
            )}
            <TextField
              label="Order Number"
              value={orderNumber}
              onChange={setOrderNumber}
              placeholder={autoNumber}
            />
            <Field label="Department / Order Type">
              <Select value={department} onValueChange={(v) => setDepartment(v as Department)}>
                <SelectTrigger className="h-11 rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DEPARTMENTS.map((d) => (
                    <SelectItem key={d} value={d}>
                      {d}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <TextField label="Order Date" value={orderDate} onChange={setOrderDate} type="date" />
            <TextField
              label="Delivery Date"
              value={deliveryDate}
              onChange={setDeliveryDate}
              type="date"
            />
            <TextField label="Item Name" value={itemName} onChange={setItemName} />
            <TextField label="Color" value={color} onChange={setColor} />
            <TextField
              label="Quantity"
              value={quantity}
              onChange={setQuantity}
              inputMode="numeric"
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
                <div className="flex flex-wrap items-center gap-4">
                  {photo ? (
                    <img src={photo} alt="Design" className="h-24 w-24 rounded-xl object-cover" />
                  ) : null}
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-medium hover:bg-accent/40">
                    <ImagePlus className="h-4 w-4" />
                    {photo ? "Change photo" : "Upload photo"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => pickPhoto(e.target.files?.[0])}
                    />
                  </label>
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

        {workshop ? (
          <div className="card-soft p-5">
            <h2 className="mb-1 text-lg font-semibold">Measurements</h2>
            <p className="mb-4 text-sm text-muted-foreground">
              {client
                ? `Saved sizes for ${client.name}`
                : "Choose a client to see their saved sizes"}
            </p>
            {client?.measurements ? (
              <div className="grid grid-cols-2 gap-x-8 gap-y-1 sm:grid-cols-3">
                {MEASUREMENT_FIELDS.map((f) => (
                  <div key={f.key} className="flex justify-between border-b border-border py-1.5">
                    <span className="text-sm text-muted-foreground">{f.label}</span>
                    <span className="text-sm font-medium">
                      {client.measurements?.[f.key] || "—"}
                    </span>
                  </div>
                ))}
                {client.measurements.notes ? (
                  <p className="col-span-full mt-2 text-sm">{client.measurements.notes}</p>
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
        ) : null}

        {showPayment ? (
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
        ) : (
          <p className="rounded-xl border border-border bg-muted/50 px-4 py-3 text-sm text-muted-foreground">
            Payment fields are hidden for {department}. Switch to Billing / Sales to add price and
            advance.
          </p>
        )}
      </div>

      <div className="no-print sticky bottom-16 mt-5 flex gap-3 lg:bottom-4">
        <Button onClick={save} className="h-12 flex-1 rounded-xl text-base sm:flex-none sm:px-10">
          Save order
        </Button>
      </div>
    </AppShell>
  );
}
