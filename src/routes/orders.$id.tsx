import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { toPng } from "html-to-image";
import { Printer, Download, Share2, Trash2, MessageCircle, Image as ImageIcon, Pencil } from "lucide-react";
import { PhotoSlot } from "@/components/PhotoSlot";
import { Field, TextField } from "@/components/Field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { Measurements, Order } from "@/lib/types";


import { AppShell } from "@/components/AppShell";
import { ExpensesPanel } from "@/components/ExpensesPanel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useDB, setDB, money, balanceFor, paidFor, sizeProfiles, expensesFor, expenseTotalFor, orderPhotoToDataUrl } from "@/lib/store";
import { MEASUREMENT_FIELDS, type OrderStatus } from "@/lib/types";

type OrderSearch = { print?: string | undefined };

export const Route = createFileRoute("/orders/$id")({
  validateSearch: (search: Record<string, unknown>): OrderSearch => ({
    print: typeof search["print"] === "string" ? search["print"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Bill & Order — Cosily Designer Studio" },
      { name: "description", content: "Bill preview with print, PDF export and WhatsApp sharing." },
      { property: "og:title", content: "Bill & Order — Cosily Designer Studio" },
      { property: "og:description", content: "Print, save as PDF or share the bill on WhatsApp." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: BillPage,
});

function BillPage() {
  const { id } = Route.useParams();
  const search = Route.useSearch();
  const db = useDB();
  const navigate = useNavigate();
  const [sheet, setSheet] = useState<"bill" | "client" | "measurement" | "designer">("bill");
  const [printBoth, setPrintBoth] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [preview, setPreview] = useState<{ url: string; name: string } | null>(null);


  async function makeImage(action: "download" | "share") {
    const node = sheetRef.current;
    if (!node) return;
    setBusy(true);
    try {
      const dataUrl = await toPng(node, {
        pixelRatio: 2,
        backgroundColor: "#ffffff",
        filter: (el) =>
          !(el instanceof HTMLElement && el.classList?.contains("no-print")),
      });
      const name = `${order?.orderNumber ?? "bill"}-${sheet}.png`;
      if (action === "share" && navigator.canShare) {
        const blob = await (await fetch(dataUrl)).blob();
        const file = new File([blob], name, { type: "image/png" });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: name });
          return;
        }
      }
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = name;
      a.click();
      toast.success("Picture saved");
    } catch {
      toast.error("Could not create the picture");
    } finally {
      setBusy(false);
    }
  }


  useEffect(() => {
    if (!printBoth) return undefined;
    const t = setTimeout(() => {
      window.print();
      setPrintBoth(false);
    }, 200);
    return () => clearTimeout(t);
  }, [printBoth]);
  const order = db.orders.find((o) => o.id === id);

  useEffect(() => {
    if (search.print === "true") {
      const t = setTimeout(() => window.print(), 500);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [search.print]);

  if (!order) {
    return (
      <AppShell title="Order not found">
        <p className="text-sm text-muted-foreground">
          This order no longer exists.{" "}
          <Link to="/orders" className="underline">
            Back to orders
          </Link>
        </p>
      </AppShell>
    );
  }

  const client = db.clients.find((c) => c.id === order.clientId);
  const s = db.settings;
  const cur = s.currency;
  const paid = paidFor(db, order);
  const due = balanceFor(db, order);
  const wa = (client?.whatsapp || order.phone || "").replace(/\D/g, "");

  const designerSheet = sheet === "designer" || sheet === "measurement";
  const shareText = [
    `${s.shopName}`,
    designerSheet
      ? `Order ${order.orderNumber} · ${order.orderDate}`
      : `Bill ${order.orderNumber} · ${order.orderDate}`,
    `${order.clientName}`,
    ...(designerSheet
      ? []
      : [
          `Total: ${money(order.price, cur)}`,
          `Paid: ${money(paid, cur)} · Balance: ${money(due, cur)}`,
        ]),
    order.deliveryDate ? `Delivery: ${order.deliveryDate}` : "",
    s.thankYou,
  ]
    .filter(Boolean)
    .join("\n");

  async function previewBillPicture() {
    const node = sheetRef.current;
    if (!node) return;
    setBusy(true);
    try {
      const dataUrl = await toPng(node, {
        pixelRatio: 2,
        backgroundColor: "#ffffff",
        filter: (el) =>
          !(el instanceof HTMLElement && el.classList?.contains("no-print")),
      });
      setPreview({ url: dataUrl, name: `${order?.orderNumber ?? "bill"}-${sheet}.png` });
    } catch {
      toast.error("Could not create the picture");
    } finally {
      setBusy(false);
    }
  }

  function downloadPreview() {
    if (!preview) return;
    const a = document.createElement("a");
    a.href = preview.url;
    a.download = preview.name;
    a.click();
    toast.success("Picture saved");
  }

  async function sendPreviewOnWhatsApp() {
    if (!preview) return;
    try {
      const blob = await (await fetch(preview.url)).blob();
      const file = new File([blob], preview.name, { type: "image/png" });
      // On phones/tablets the system share sheet can send the picture straight into WhatsApp
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: preview.name, text: shareText });
        setPreview(null);
        return;
      }
      // Desktop fallback: save the picture, then open the client's WhatsApp chat
      downloadPreview();
      if (wa) {
        window.open(`https://wa.me/${wa}?text=${encodeURIComponent(shareText)}`, "_blank");
        toast.success("Picture saved — attach it in the WhatsApp chat that just opened");
      } else {
        toast.success("Picture saved — attach it in WhatsApp");
      }
      setPreview(null);
    } catch {
      toast.error("Could not share the picture");
    }
  }

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title: `Bill ${order!.orderNumber}`, text: shareText });
        return;
      } catch {
        /* cancelled */
      }
    }
    await navigator.clipboard.writeText(shareText);
    toast.success("Bill details copied — paste into any app");
  }

  function Sheet({ kind }: { kind: "bill" | "client" | "measurement" | "designer" }) {
    const o = order!;
    return (
      <div className="print-sheet card-soft mx-auto max-w-3xl bg-card p-6 sm:p-10">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
          <div className="flex items-center gap-4">
            {s.logo ? (
              <img src={s.logo} alt="Logo" className="h-16 w-16 rounded-full object-cover" />
            ) : null}
            <div>
              <p className="font-display text-3xl font-semibold">{s.shopName}</p>
              <p className="text-sm text-muted-foreground">{s.tagline}</p>
              {kind === "designer" ? null : (
                <p className="text-sm text-muted-foreground">
                  {[s.phone, s.address].filter(Boolean).join(" · ")}
                </p>
              )}
            </div>
          </div>
          <div className="text-right text-sm">
            <p className="font-display text-xl font-semibold">
              {kind === "bill"
                ? "ADMIN COPY"
                : kind === "client"
                  ? "CLIENT COPY"
                  : kind === "measurement"
                    ? "MEASUREMENTS"
                    : "DESIGNING DEPARTMENT COPY"}
            </p>
            <p className="text-muted-foreground">No. {o.orderNumber}</p>
            <p className="text-muted-foreground">Date {o.orderDate}</p>
          </div>
        </header>

        <section className="grid gap-6 border-b border-border py-6 sm:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {kind === "designer" ? "Client" : "Billed to"}
            </p>
            <p className="mt-1 font-medium">{o.clientName}</p>
            {kind === "designer" ? null : (
              <>
                <p className="text-sm text-muted-foreground">{o.phone}</p>
                {client ? (
                  <p className="text-sm text-muted-foreground">
                    {[client.address, client.city, client.state, client.zip, client.country]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                ) : null}
              </>
            )}
          </div>
          <div className="sm:text-right">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Order
            </p>
            <p className="text-sm text-muted-foreground">Delivery: {o.deliveryDate || "—"}</p>
            <Badge variant="secondary" className="mt-1 capitalize">
              {o.status}
            </Badge>
          </div>
        </section>

        {kind === "bill" || kind === "client" ? (
          <>
            <section className="border-b border-border py-6">
              <div className="flex flex-wrap items-start gap-5">
              <div className="flex flex-wrap gap-3">
                {[o.photo, o.photo2, o.photo3, o.photo4]
                  .filter(Boolean)
                  .map((src, i) => (
                    <img
                      key={i}
                      src={src}
                      alt={`Design ${i + 1}`}
                      className="h-28 w-28 rounded-xl object-cover"
                    />
                  ))}
              </div>
                <div className="min-w-[200px] flex-1">
                  {o.notes ? <p className="text-sm">{o.notes}</p> : null}
                </div>
                <div className="text-right">
                  <p className="text-xs uppercase text-muted-foreground">Amount</p>
                  <p className="font-display text-2xl font-semibold">{money(o.price, cur)}</p>
                </div>
              </div>
            </section>

            <section className="ml-auto max-w-xs py-6 text-sm">
              <Row label="Total amount" value={money(o.price, cur)} />
              <Row label="Advance paid" value={money(paid, cur)} />
              <div className="mt-2 flex items-center justify-between border-t border-border pt-2 font-display text-xl font-semibold">
                <span>Balance</span>
                <span>{money(due, cur)}</span>
              </div>
            </section>

            {db.payments.filter((p) => p.orderId === o.id).length > 0 ? (
              <section className="py-4 text-sm">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Payment history
                </p>
                <table className="w-full">
                  <thead>
                    <tr className="text-left text-xs text-muted-foreground">
                      <th className="py-1 pr-3 font-medium">Date</th>
                      <th className="py-1 pr-3 font-medium">Method</th>
                      <th className="py-1 pr-3 font-medium">Note</th>
                      <th className="py-1 text-right font-medium">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {db.payments
                      .filter((p) => p.orderId === o.id)
                      .map((p) => (
                        <tr key={p.id} className="border-t border-border">
                          <td className="py-1.5 pr-3">{p.date}</td>
                          <td className="py-1.5 pr-3">{p.method || "—"}</td>
                          <td className="py-1.5 pr-3">{p.note || "—"}</td>
                          <td className="py-1.5 text-right font-medium">
                            {money(p.amount, cur)}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </section>
            ) : null}
          </>
        ) : null}

        {kind === "designer" ? (
          <section className="border-b border-border py-6">
            <div className="flex flex-wrap items-start gap-5">
            <div className="flex flex-wrap gap-3">
              {[o.photo, o.photo2, o.photo3, o.photo4]
                .filter(Boolean)
                .map((src, i) => (
                  <img
                    key={i}
                    src={src}
                    alt={`Design ${i + 1}`}
                    className="h-40 w-40 rounded-xl object-cover"
                  />
                ))}
            </div>
              <div className="min-w-[200px] flex-1">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Dress details
                </p>
                <p className="mt-1 text-sm">{o.notes || "—"}</p>
              </div>
            </div>
          </section>
        ) : null}

        <section className="py-6">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Measurements{o.profileLabel ? ` — ${o.profileLabel}` : ""}
          </p>
          {(() => {
            const prof = client
              ? (sizeProfiles(client).find((x) => x.id === (o.profileId ?? "self")) ??
                sizeProfiles(client)[0])
              : undefined;
            return prof ? (
              <div className="grid grid-cols-2 gap-x-8 gap-y-2 sm:grid-cols-3">
                {MEASUREMENT_FIELDS.map((f) => (
                  <div key={f.key} className="flex justify-between border-b border-border py-1.5">
                    <span className="text-sm text-muted-foreground">{f.label}</span>
                    <span className="text-sm font-medium">
                      {prof.measurements?.[f.key] || "—"}
                    </span>
                  </div>
                ))}
                {prof.measurements?.notes ? (
                  <p className="col-span-full mt-3 text-sm">{prof.measurements.notes}</p>
                ) : null}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No measurements saved for this client yet.
              </p>
            );
          })()}
        </section>

        {kind === "bill" ? (
          <section className="border-t border-border py-6">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Daily expenses
            </p>
            {(() => {
              const rows = expensesFor(db, o.id);
              if (rows.length === 0) {
                return (
                  <p className="text-sm text-muted-foreground">
                    No expenses recorded for this order.
                  </p>
                );
              }
              return (
                <div className="space-y-1.5">
                  {rows.map((e) => (
                    <div key={e.id} className="flex items-center justify-between text-sm">
                      <span>
                        <span className="text-muted-foreground">{e.date}</span>
                        <span className="ml-2 font-medium">{e.category}</span>
                        {e.note ? (
                          <span className="ml-2 text-muted-foreground">— {e.note}</span>
                        ) : null}
                      </span>
                      <span className="font-medium">{money(e.amount, cur)}</span>
                    </div>
                  ))}
                  <div className="mt-2 flex items-center justify-between border-t border-border pt-2 font-semibold">
                    <span>Total expenses</span>
                    <span>{money(expenseTotalFor(db, o.id), cur)}</span>
                  </div>
                </div>
              );
            })()}
          </section>
        ) : null}

        <footer className="border-t border-border pt-6 text-center">
          <p className="font-display text-lg">
            {kind === "designer" ? "Designing department copy" : s.thankYou}
          </p>
        </footer>
      </div>
    );
  }

  return (
    <AppShell
      title={
        sheet === "bill"
          ? "Admin Copy"
          : sheet === "client"
            ? "Client Copy"
            : sheet === "measurement"
              ? "Measurement Sheet"
              : "Designer Copy"
      }
      subtitle={`${order.orderNumber} · ${order.clientName}`}
      actions={
        <>
          <Select
            value={order.status}
            onValueChange={(v) => updateStatus(order.id, v as OrderStatus)}
          >
            <SelectTrigger className="h-10 w-36 rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="ready">Ready</SelectItem>
              <SelectItem value="delivered">Delivered</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" className="rounded-xl" onClick={() => window.print()}>
            <Printer className="mr-2 h-4 w-4" /> Print
          </Button>
          <Button variant="outline" className="rounded-xl" onClick={() => window.print()}>
            <Download className="mr-2 h-4 w-4" /> Save as PDF
          </Button>
          <Button className="rounded-xl" onClick={share}>
            <Share2 className="mr-2 h-4 w-4" /> Share
          </Button>
          {wa ? (
            <Button asChild variant="outline" className="rounded-xl">
              <a
                href={`https://wa.me/${wa}?text=${encodeURIComponent(shareText)}`}
                target="_blank"
                rel="noreferrer"
              >
                <MessageCircle className="mr-2 h-4 w-4" /> WhatsApp
              </a>
            </Button>
          ) : null}
        </>
      }
    >
      <div className="no-print mb-4 flex flex-wrap gap-2">
        <Button
          variant={sheet === "bill" ? "default" : "outline"}
          className="rounded-xl"
          onClick={() => setSheet("bill")}
        >
          Admin copy
        </Button>
        <Button
          variant={sheet === "client" ? "default" : "outline"}
          className="rounded-xl"
          onClick={() => setSheet("client")}
        >
          Client copy
        </Button>
        <Button
          variant={sheet === "designer" ? "default" : "outline"}
          className="rounded-xl"
          onClick={() => setSheet("designer")}
        >
          Designer copy
        </Button>
        <Button
          variant={sheet === "measurement" ? "default" : "outline"}
          className="rounded-xl"
          onClick={() => setSheet("measurement")}
        >
          Measurement sheet
        </Button>
        <Button variant="outline" className="rounded-xl" onClick={() => setPrintBoth(true)}>
          <Printer className="mr-2 h-4 w-4" /> Print both copies
        </Button>
        <Button
          variant="outline"
          className="rounded-xl"
          disabled={busy}
          onClick={() => makeImage("download")}
        >
          <ImageIcon className="mr-2 h-4 w-4" /> Save as picture
        </Button>
        <Button
          variant="outline"
          className="rounded-xl"
          disabled={busy}
          onClick={() => makeImage("share")}
        >
          <Share2 className="mr-2 h-4 w-4" /> Share picture
        </Button>
        <Button
          variant="outline"
          className="rounded-xl"
          disabled={busy}
          onClick={previewBillPicture}
        >
          <MessageCircle className="mr-2 h-4 w-4" />{" "}
          {sheet === "designer"
            ? "WhatsApp designer copy"
            : sheet === "client"
              ? "WhatsApp client copy"
              : "WhatsApp bill picture"}
        </Button>
        <Dialog open={preview !== null} onOpenChange={(open) => !open && setPreview(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                {sheet === "designer"
                  ? "Designer copy picture preview"
                  : sheet === "client"
                    ? "Client copy picture preview"
                    : "Bill picture preview"}
              </DialogTitle>
            </DialogHeader>
            {preview ? (
              <img
                src={preview.url}
                alt="Bill preview"
                className="max-h-[60vh] w-full rounded-xl border border-border object-contain"
              />
            ) : null}
            <DialogFooter className="gap-2">
              <Button variant="outline" className="rounded-xl" onClick={() => setPreview(null)}>
                Cancel
              </Button>
              <Button variant="outline" className="rounded-xl" onClick={downloadPreview}>
                <ImageIcon className="mr-2 h-4 w-4" /> Save picture
              </Button>
              <Button className="rounded-xl" onClick={sendPreviewOnWhatsApp}>
                <MessageCircle className="mr-2 h-4 w-4" /> Send on WhatsApp
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div ref={sheetRef}>
        {printBoth ? (
          <div className="space-y-6">
            <Sheet kind="bill" />
            <div className="page-break" />
            <Sheet kind="designer" />
          </div>
        ) : (
          <Sheet kind={sheet} />
        )}
      </div>
      {sheet === "bill" ? (
        <div className="no-print mx-auto mt-5 max-w-3xl">
          <ExpensesPanel fixedOrderId={order.id} />
        </div>
      ) : null}

      {editing ? (
        <div className="no-print mx-auto mt-5 max-w-3xl">
          <OrderEditor order={order} onDone={() => setEditing(false)} />
        </div>
      ) : null}

      <div className="no-print mx-auto mt-5 flex max-w-3xl flex-wrap gap-3">
        <Button
          variant={editing ? "default" : "outline"}
          className="rounded-xl"
          onClick={() => setEditing((v) => !v)}
        >
          <Pencil className="mr-2 h-4 w-4" /> {editing ? "Close editor" : "Edit order"}
        </Button>
        <Button asChild variant="outline" className="rounded-xl">
          <Link to="/clients/$id" params={{ id: order.clientId }}>
            Open client
          </Link>
        </Button>
        <Button asChild variant="outline" className="rounded-xl">
          <Link to="/payments">Record payment</Link>
        </Button>
        <Button

          variant="ghost"
          className="rounded-xl text-destructive"
          onClick={() => {
            setDB((d) => ({ ...d, orders: d.orders.filter((o) => o.id !== order.id) }));
            toast.success("Order deleted");
            navigate({ to: "/orders" });
          }}
        >
          <Trash2 className="mr-2 h-4 w-4" /> Delete order
        </Button>
      </div>
    </AppShell>
  );
}

function updateStatus(orderId: string, status: OrderStatus) {
  setDB((d) => ({
    ...d,
    orders: d.orders.map((o) => (o.id === orderId ? { ...o, status } : o)),
  }));
  toast.success(`Marked ${status}`);
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-1">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}

function OrderEditor({ order, onDone }: { order: Order; onDone: () => void }) {
  const db = useDB();
  const [orderNumber, setOrderNumber] = useState(order.orderNumber);
  const [orderDate, setOrderDate] = useState(order.orderDate);
  const [deliveryDate, setDeliveryDate] = useState(order.deliveryDate);
  const [notes, setNotes] = useState(order.notes);
  const [photo, setPhoto] = useState<string | undefined>(order.photo);
  const [photo2, setPhoto2] = useState<string | undefined>(order.photo2);
  const [photo3, setPhoto3] = useState<string | undefined>(order.photo3);
  const [photo4, setPhoto4] = useState<string | undefined>(order.photo4);
  const [price, setPrice] = useState(String(order.price ?? 0));
  const [advance, setAdvance] = useState(String(order.advance ?? 0));

  const client = db.clients.find((c) => c.id === order.clientId);
  const profiles = client ? sizeProfiles(client) : [];
  const initialProfile = profiles.find((p) => p.id === (order.profileId ?? "self")) ?? profiles[0];
  const [profileId, setProfileId] = useState(initialProfile?.id ?? "self");
  const [m, setM] = useState<Measurements>(initialProfile?.measurements ?? {});

  function selectProfile(id: string) {
    const p = profiles.find((x) => x.id === id);
    setProfileId(id);
    setM(p?.measurements ?? {});
  }

  const balance = Math.max(0, (Number(price) || 0) - (Number(advance) || 0));

  function save() {
    const activeProfile = profiles.find((p) => p.id === profileId);
    const saved = setDB((d) => ({
      ...d,
      clients: client
        ? d.clients.map((c) => {
            if (c.id !== client.id) return c;
            const data: Measurements = { ...m, updatedAt: new Date().toISOString() };
            if (profileId === "self") return { ...c, measurements: data };
            return {
              ...c,
              profiles: (c.profiles ?? []).map((p) =>
                p.id === profileId ? { ...p, measurements: data } : p,
              ),
            };
          })
        : d.clients,
      orders: d.orders.map((o) => {
        if (o.id !== order.id) return o;
        const updated = {
          ...o,
          orderNumber: orderNumber.trim() || o.orderNumber,
          orderDate,
          deliveryDate,
          notes,
          ...(photo ? { photo } : {}),
          ...(photo2 ? { photo2 } : {}),
          ...(photo3 ? { photo3 } : {}),
          ...(photo4 ? { photo4 } : {}),
          price: Number(price) || 0,
          advance: Number(advance) || 0,
        };
        if (profileId === "self") {
          const { profileId: _pid, profileLabel: _plabel, ...rest } = updated;
          return rest;
        }
        return {
          ...updated,
          profileId,
          profileLabel: activeProfile?.label ?? "",
        };
      }),
    }));
    if (!saved) {
      toast.error("Order could not be saved. Your device may be out of storage.");
      return;
    }
    toast.success("Order updated");
    onDone();
  }

  return (
    <div className="card-soft p-5">
      <h2 className="mb-4 text-lg font-semibold">Edit order</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Order Number" value={orderNumber} onChange={setOrderNumber} />
        <TextField label="Order Date" value={orderDate} onChange={setOrderDate} type="date" />
        <TextField
          label="Delivery Date"
          value={deliveryDate}
          onChange={setDeliveryDate}
          type="date"
        />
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
          <Field label="Dress details / Notes">
            <Textarea
              rows={3}
              className="rounded-xl"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </Field>
        </div>
        {client ? (
          <>
            <div className="sm:col-span-2">
              <Field label="Size for">
                <Select value={profileId} onValueChange={selectProfile}>
                  <SelectTrigger className="h-11 w-full rounded-xl">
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
              </Field>
            </div>
            <div className="sm:col-span-2">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Measurements — saved on {client.name}
              </p>
              <div className="grid gap-3 sm:grid-cols-3">
                {MEASUREMENT_FIELDS.map((f) => (
                  <Field key={f.key} label={f.label}>
                    <Input
                      inputMode="decimal"
                      className="h-10 rounded-xl"
                      value={m[f.key] ?? ""}
                      onChange={(e) => setM((p) => ({ ...p, [f.key]: e.target.value }))}
                    />
                  </Field>
                ))}
              </div>
              <Field label="Measurement notes">
                <Textarea
                  rows={2}
                  className="mt-2 rounded-xl"
                  value={m.notes ?? ""}
                  onChange={(e) => setM((p) => ({ ...p, notes: e.target.value }))}
                />
              </Field>
            </div>
          </>
        ) : null}
        <TextField label="Price" value={price} onChange={setPrice} inputMode="decimal" />
        <TextField label="Advance Paid" value={advance} onChange={setAdvance} inputMode="decimal" />
        <Field label="Balance">
          <Input
            readOnly
            value={money(balance, db.settings.currency)}
            className="h-11 rounded-xl bg-muted"
          />
        </Field>
      </div>
      <div className="mt-5 flex gap-3">
        <Button className="h-11 rounded-xl px-8" onClick={save}>
          Save changes
        </Button>
        <Button variant="outline" className="h-11 rounded-xl" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
