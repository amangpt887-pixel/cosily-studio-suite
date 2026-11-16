import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { Field } from "@/components/Field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDB, setDB, uid, money, balanceFor, paidFor } from "@/lib/store";

export const Route = createFileRoute("/payments")({
  head: () => ({
    meta: [
      { title: "Payments — Cosily Designer Studio" },
      { name: "description", content: "Track advances, balances and payment history." },
      { property: "og:title", content: "Payments — Cosily Designer Studio" },
      { property: "og:description", content: "Track advances, balances and payment history." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Payments,
});

function Payments() {
  const db = useDB();
  const cur = db.settings.currency;
  const billing = db.orders;
  const dueOrders = billing.filter((o) => balanceFor(db, o) > 0);
  const totalDue = dueOrders.reduce((s, o) => s + balanceFor(db, o), 0);
  const collected = billing.reduce((s, o) => s + paidFor(db, o), 0);

  return (
    <AppShell title="Payments" subtitle={`${money(totalDue, cur)} outstanding`}>
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Collected" value={money(collected, cur)} />
        <Stat label="Outstanding" value={money(totalDue, cur)} />
        <Stat label="Orders with balance" value={String(dueOrders.length)} />
      </div>

      <h2 className="mt-8 text-lg font-semibold">Pending payments</h2>
      {dueOrders.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">Everything is settled.</p>
      ) : (
        <div className="mt-3 grid gap-3 lg:grid-cols-2">
          {dueOrders.map((o) => (
            <PaymentCard key={o.id} orderId={o.id} />
          ))}
        </div>
      )}

      <h2 className="mt-8 text-lg font-semibold">Payment history</h2>
      {db.payments.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">No payments recorded yet.</p>
      ) : (
        <ul className="card-soft mt-3 divide-y divide-border">
          {[...db.payments].reverse().map((p) => {
            const order = db.orders.find((o) => o.id === p.orderId);
            return (
              <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div>
                  <p className="font-medium">
                    {order?.clientName ?? "Client"} · {order?.orderNumber ?? ""}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {p.date} {p.method ? `· ${p.method}` : ""} {p.note}
                  </p>
                </div>
                <span className="font-medium">{money(p.amount, cur)}</span>
              </li>
            );
          })}
        </ul>
      )}
    </AppShell>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="card-soft p-5">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-2 font-display text-3xl font-semibold">{value}</p>
    </div>
  );
}

export function PaymentCard({ orderId }: { orderId: string }) {
  const db = useDB();
  const order = db.orders.find((o) => o.id === orderId);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("Cash");
  if (!order) return null;
  const due = balanceFor(db, order);

  function record() {
    const value = Number(amount);
    if (!value || value <= 0) {
      toast.error("Enter an amount");
      return;
    }
    setDB((d) => ({
      ...d,
      payments: [
        ...d.payments,
        {
          id: uid(),
          orderId: order!.id,
          clientId: order!.clientId,
          amount: value,
          date: new Date().toISOString().slice(0, 10),
          method,
          note: "",
        },
      ],
    }));
    setAmount("");
    toast.success("Payment recorded");
  }

  return (
    <div className="card-soft p-4">
      <div className="flex items-center justify-between gap-2">
        <Link to="/orders/$id" params={{ id: order.id }} className="font-medium hover:underline">
          {order.clientName} · {order.itemName}
        </Link>
        <span className="text-sm font-semibold text-destructive">
          {money(due, db.settings.currency)} due
        </span>
      </div>
      <p className="text-xs text-muted-foreground">
        {order.orderNumber} · paid {money(paidFor(db, order), db.settings.currency)} of{" "}
        {money(order.price, db.settings.currency)}
      </p>
      <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
        <Field label="Amount">
          <Input
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="h-11 rounded-xl"
          />
        </Field>
        <Field label="Method">
          <Input
            value={method}
            onChange={(e) => setMethod(e.target.value)}
            className="h-11 rounded-xl"
          />
        </Field>
        <Button onClick={record} className="h-11 self-end rounded-xl px-6">
          Record
        </Button>
      </div>
    </div>
  );
}
