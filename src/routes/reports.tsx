import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { useDB, money, balanceFor, paidFor } from "@/lib/store";

export const Route = createFileRoute("/reports")({
  head: () => ({
    meta: [
      { title: "Reports — Cosily Designer Studio" },
      { name: "description", content: "Daily sales summary and order and sales reports." },
      { property: "og:title", content: "Reports — Cosily Designer Studio" },
      { property: "og:description", content: "Daily sales summary and order reports." },
    ],
  }),
  component: Reports,
});

function Reports() {
  const db = useDB();
  const cur = db.settings.currency;
  const today = new Date().toISOString().slice(0, 10);
  const month = today.slice(0, 7);

  const todayOrders = db.orders.filter((o) => o.orderDate === today);
  const monthOrders = db.orders.filter((o) => o.orderDate.startsWith(month));
  const totalCollected = db.orders.reduce((s, o) => s + paidFor(db, o), 0);
  const totalDue = db.orders.reduce((s, o) => s + balanceFor(db, o), 0);

  const [period, setPeriod] = useState<"daily" | "monthly" | "yearly">("daily");
  const keyLen = period === "daily" ? 10 : period === "monthly" ? 7 : 4;

  const grouped = db.orders.reduce<Record<string, { total: number; count: number }>>((acc, o) => {
    if (!o.orderDate) return acc;
    const k = o.orderDate.slice(0, keyLen);
    const row = acc[k] ?? { total: 0, count: 0 };
    row.total += o.price || 0;
    row.count += 1;
    acc[k] = row;
    return acc;
  }, {});
  const rows = Object.entries(grouped)
    .sort((a, b) => (a[0] < b[0] ? 1 : -1))
    .slice(0, period === "daily" ? 14 : period === "monthly" ? 12 : 10);

  const clientName = (id: string) => db.clients.find((c) => c.id === id)?.name ?? "—";
  const orderRows = [...db.orders].sort((a, b) =>
    (b.orderDate + b.orderNumber).localeCompare(a.orderDate + a.orderNumber),
  );

  const periodLabel =
    period === "daily" ? "Daily" : period === "monthly" ? "Monthly" : "Yearly";

  return (
    <AppShell title="Reports" subtitle="Sales and workload at a glance">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Orders today" value={String(todayOrders.length)} />
        <Stat
          label="Sales today"
          value={money(
            todayOrders.reduce((s, o) => s + (o.price || 0), 0),
            cur,
          )}
        />
        <Stat
          label="This month"
          value={money(
            monthOrders.reduce((s, o) => s + (o.price || 0), 0),
            cur,
          )}
        />
        <Stat label="Collected total" value={money(totalCollected, cur)} />
      </div>

      <div className="mt-6 grid gap-5 xl:grid-cols-2">
        <section className="card-soft p-5">
          <h2 className="text-lg font-semibold">Payments</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Total billed</dt>
              <dd className="font-medium">{money(db.orders.reduce((s, o) => s + (o.price || 0), 0), cur)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Collected</dt>
              <dd className="font-medium text-emerald-600">{money(totalCollected, cur)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Outstanding balance</dt>
              <dd className="font-medium text-rose-600">{money(totalDue, cur)}</dd>
            </div>
            <div className="flex justify-between border-t border-border pt-2">
              <dt className="text-muted-foreground">Orders with pending payment</dt>
              <dd className="font-medium">{db.orders.filter((o) => balanceFor(db, o) > 0).length}</dd>
            </div>
          </dl>
        </section>

        <section className="card-soft p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">{periodLabel} sales summary</h2>
            <div className="flex rounded-full border border-border p-1">
              {(["daily", "monthly", "yearly"] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPeriod(p)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold capitalize transition ${
                    period === p
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
          {rows.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">No sales recorded yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-border">
              {rows.map(([key, row]) => (
                <li key={key} className="flex items-center justify-between py-2.5 text-sm">
                  <span>
                    {key}
                    <span className="ml-2 text-xs text-muted-foreground">
                      {row.count} order{row.count === 1 ? "" : "s"}
                    </span>
                  </span>
                  <span className="font-medium">{money(row.total, cur)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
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
