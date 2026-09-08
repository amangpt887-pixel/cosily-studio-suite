import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Printer, Download, Share2, Trash2, MessageCircle } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useDB, setDB, money, balanceFor, paidFor } from "@/lib/store";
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
    ],
  }),
  component: BillPage,
});

function BillPage() {
  const { id } = Route.useParams();
  const search = Route.useSearch();
  const db = useDB();
  const navigate = useNavigate();
  const [sheet, setSheet] = useState<"bill" | "measurement" | "designer">("bill");
  const [printBoth, setPrintBoth] = useState(false);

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

  const shareText = [
    `${s.shopName}`,
    `Bill ${order.orderNumber} · ${order.orderDate}`,
    `${order.clientName}`,
    `Total: ${money(order.price, cur)}`,
    `Paid: ${money(paid, cur)} · Balance: ${money(due, cur)}`,
    s.thankYou,
  ]
    .filter(Boolean)
    .join("\n");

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

  function Sheet({ kind }: { kind: "bill" | "measurement" | "designer" }) {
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
                ? "INVOICE"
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

        {kind === "bill" ? (
          <>
            <section className="border-b border-border py-6">
              <div className="flex flex-wrap items-start gap-5">
                {o.photo ? (
                  <img src={o.photo} alt="Design" className="h-28 w-28 rounded-xl object-cover" />
                ) : null}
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
          </>
        ) : null}

        {kind === "designer" ? (
          <section className="border-b border-border py-6">
            <div className="flex flex-wrap items-start gap-5">
              {o.photo ? (
                <img src={o.photo} alt="Design" className="h-40 w-40 rounded-xl object-cover" />
              ) : null}
              <div className="min-w-[200px] flex-1">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Dress details
                </p>
                <p className="mt-1 text-sm">{o.notes || "—"}</p>
              </div>
            </div>
          </section>
        ) : null}

        {kind === "bill" ? null : (
          <section className="py-6">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Measurements
            </p>
            {client?.measurements ? (
              <div className="grid grid-cols-2 gap-x-8 gap-y-2 sm:grid-cols-3">
                {MEASUREMENT_FIELDS.map((f) => (
                  <div key={f.key} className="flex justify-between border-b border-border py-1.5">
                    <span className="text-sm text-muted-foreground">{f.label}</span>
                    <span className="text-sm font-medium">
                      {client.measurements?.[f.key] || "—"}
                    </span>
                  </div>
                ))}
                {client.measurements.notes ? (
                  <p className="col-span-full mt-3 text-sm">{client.measurements.notes}</p>
                ) : null}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No measurements saved for this client yet.
              </p>
            )}
          </section>
        )}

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
      title={sheet === "bill" ? "Bill" : sheet === "measurement" ? "Measurement Sheet" : "Designer Copy"}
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
      <div className="no-print mb-4 flex gap-2">
        <Button
          variant={sheet === "bill" ? "default" : "outline"}
          className="rounded-xl"
          onClick={() => setSheet("bill")}
        >
          Bill
        </Button>
        <Button
          variant={sheet === "measurement" ? "default" : "outline"}
          className="rounded-xl"
          onClick={() => setSheet("measurement")}
        >
          Measurement sheet
        </Button>
      </div>

      <div className="print-sheet card-soft mx-auto max-w-3xl bg-card p-6 sm:p-10">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
          <div className="flex items-center gap-4">
            {s.logo ? (
              <img src={s.logo} alt="Logo" className="h-16 w-16 rounded-full object-cover" />
            ) : null}
            <div>
              <p className="font-display text-3xl font-semibold">{s.shopName}</p>
              <p className="text-sm text-muted-foreground">{s.tagline}</p>
              <p className="text-sm text-muted-foreground">
                {[s.phone, s.address].filter(Boolean).join(" · ")}
              </p>
            </div>
          </div>
          <div className="text-right text-sm">
            <p className="font-display text-xl font-semibold">
              {sheet === "bill" ? "INVOICE" : "MEASUREMENTS"}
            </p>
            <p className="text-muted-foreground">No. {order.orderNumber}</p>
            <p className="text-muted-foreground">Date {order.orderDate}</p>
          </div>
        </header>

        <section className="grid gap-6 border-b border-border py-6 sm:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Billed to
            </p>
            <p className="mt-1 font-medium">{order.clientName}</p>
            <p className="text-sm text-muted-foreground">{order.phone}</p>
            {client ? (
              <p className="text-sm text-muted-foreground">
                {[client.address, client.city, client.state, client.zip, client.country]
                  .filter(Boolean)
                  .join(", ")}
              </p>
            ) : null}
          </div>
          <div className="sm:text-right">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Order
            </p>
            <p className="text-sm text-muted-foreground">Delivery: {order.deliveryDate || "—"}</p>
            <Badge variant="secondary" className="mt-1 capitalize">
              {order.status}
            </Badge>
          </div>
        </section>

        {sheet === "bill" ? (
          <>
            <section className="border-b border-border py-6">
              <div className="flex flex-wrap items-start gap-5">
                {order.photo ? (
                  <img
                    src={order.photo}
                    alt="Design"
                    className="h-28 w-28 rounded-xl object-cover"
                  />
                ) : null}
                <div className="min-w-[200px] flex-1">
                  {order.notes ? <p className="text-sm">{order.notes}</p> : null}
                </div>
                <div className="text-right">
                  <p className="text-xs uppercase text-muted-foreground">Amount</p>
                  <p className="font-display text-2xl font-semibold">{money(order.price, cur)}</p>
                </div>
              </div>
            </section>

            <section className="ml-auto max-w-xs py-6 text-sm">
              <Row label="Total amount" value={money(order.price, cur)} />
              <Row label="Advance paid" value={money(paid, cur)} />
              <div className="mt-2 flex items-center justify-between border-t border-border pt-2 font-display text-xl font-semibold">
                <span>Balance</span>
                <span>{money(due, cur)}</span>
              </div>
            </section>
          </>
        ) : (
          <section className="py-6">
            {client?.measurements ? (
              <div className="grid grid-cols-2 gap-x-8 gap-y-2 sm:grid-cols-3">
                {MEASUREMENT_FIELDS.map((f) => (
                  <div key={f.key} className="flex justify-between border-b border-border py-1.5">
                    <span className="text-sm text-muted-foreground">{f.label}</span>
                    <span className="text-sm font-medium">
                      {client.measurements?.[f.key] || "—"}
                    </span>
                  </div>
                ))}
                {client.measurements.notes ? (
                  <p className="col-span-full mt-3 text-sm">{client.measurements.notes}</p>
                ) : null}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No measurements saved for this client yet.
              </p>
            )}
          </section>
        )}

        <footer className="border-t border-border pt-6 text-center">
          <p className="font-display text-lg">{s.thankYou}</p>
        </footer>
      </div>

      <div className="no-print mx-auto mt-5 flex max-w-3xl flex-wrap gap-3">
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
