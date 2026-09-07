import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { useDB, money, balanceFor, paidFor } from "@/lib/store";
import { DEPARTMENTS } from "@/lib/types";

export const Route = createFileRoute("/reports")({
  head: () => ({
    meta: [
      { title: "Reports — Cosily Designer Studio" },
      { name: "description", content: "Daily sales summary and department-wise order reports." },
      { property: "og:title", content: "Reports — Cosily Designer Studio" },
      { property: "og:description", content: "Daily sales summary and department-wise reports." },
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

  const byDay = [...db.orders].reduce<Record<string, number>>((acc, o) => {
    if (!o.orderDate) return acc;
    acc[o.orderDate] = (acc[o.orderDate] ?? 0) + (o.price || 0);
    return acc;
  }, {});
  const days = Object.entries(byDay).sort((a, b) => (a[0] < b[0] ? 1 : -1)).slice(0, 10);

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
          <h2 className="text-lg font-semibold">By department</h2>
          <ul className="mt-3 divide-y divide-border">
            {DEPARTMENTS.map((d) => {
              const list = db.orders.filter((o) => o.department === d);
              return (
                <li key={d} className="flex items-center justify-between py-2.5 text-sm">
                  <span>{d}</span>
                  <span className="text-muted-foreground">
                    {list.length} order(s) ·{" "}
                    {money(
                      list.reduce((s, o) => s + (o.price || 0), 0),
                      cur,
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 text-sm text-muted-foreground">
            Outstanding balance across all orders: <strong>{money(totalDue, cur)}</strong>
          </p>
        </section>

        <section className="card-soft p-5">
          <h2 className="text-lg font-semibold">Daily sales summary</h2>
          {days.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">No sales recorded yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-border">
              {days.map(([day, total]) => (
                <li key={day} className="flex items-center justify-between py-2.5 text-sm">
                  <span>{day}</span>
                  <span className="font-medium">{money(total, cur)}</span>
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
