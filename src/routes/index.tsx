import { createFileRoute, Link } from "@tanstack/react-router";
import {
  UserPlus,
  Ruler,
  PackagePlus,
  Receipt,
  Search,
  Wallet,
  Clock,
  Palette,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Splash } from "@/components/Splash";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useDB, money, balanceFor } from "@/lib/store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Cosily Designer Studio — Boutique Manager" },
      {
        name: "description",
        content:
          "Offline boutique manager for clients, measurements, orders, bills, printing and payments.",
      },
      { property: "og:title", content: "Cosily Designer Studio — Boutique Manager" },
      {
        property: "og:description",
        content: "Manage clients, measurements, orders, bills and payments — works offline.",
      },
    ],
  }),
  component: Dashboard,
});

const ACTIONS = [
  { to: "/clients/new", label: "Add Client", icon: UserPlus },
  { to: "/clients", label: "New Measurement", icon: Ruler },
  { to: "/orders/new", label: "New Order", icon: PackagePlus },
  { to: "/orders", label: "Generate Bill", icon: Receipt },
  { to: "/clients", label: "Search Client", icon: Search },
  { to: "/payments", label: "Pending Payments", icon: Wallet },
] as const;

function Dashboard() {
  const db = useDB();
  const cur = db.settings.currency;
  const today = new Date().toISOString().slice(0, 10);

  const pending = db.orders.filter((o) => o.status !== "delivered");
  const designer = db.orders.filter((o) => o.department === "Designer Department");
  const outstanding = db.orders.reduce((s, o) => s + balanceFor(db, o), 0);
  const todaySales = db.orders
    .filter((o) => o.orderDate === today)
    .reduce((s, o) => s + (o.price || 0), 0);
  const recent = [...db.orders].reverse().slice(0, 5);
  const lowPayment = db.orders.filter((o) => balanceFor(db, o) > 0 && o.status === "delivered");

  const stats = [
    { label: "Clients", value: String(db.clients.length) },
    { label: "Pending orders", value: String(pending.length) },
    { label: "Outstanding", value: money(outstanding, cur) },
    { label: "Today's sales", value: money(todaySales, cur) },
  ];

  return (
    <AppShell
      title="Dashboard"
      subtitle={db.settings.shopName}
      actions={
        <Button asChild className="rounded-xl">
          <Link to="/orders/new">New order</Link>
        </Button>
      }
    >
      <Splash />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="card-soft p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {s.label}
            </p>
            <p className="mt-2 font-display text-3xl font-semibold">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {ACTIONS.map((a) => (
          <Link
            key={a.label}
            to={a.to}
            className="card-soft flex flex-col items-center gap-2 px-3 py-5 text-center transition-colors hover:bg-accent/40"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-accent text-accent-foreground">
              <a.icon className="h-5 w-5" />
            </span>
            <span className="text-sm font-medium">{a.label}</span>
          </Link>
        ))}
      </div>

      {lowPayment.length > 0 ? (
        <div className="mt-6 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm">
          <strong>{lowPayment.length}</strong> delivered order(s) still have a balance due.{" "}
          <Link to="/payments" className="underline">
            Review payments
          </Link>
        </div>
      ) : null}

      <div className="mt-6 grid gap-5 xl:grid-cols-2">
        <section className="card-soft p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <Clock className="h-4 w-4" /> Recent orders
            </h2>
            <Link to="/orders" className="text-sm text-primary underline">
              View all
            </Link>
          </div>
          {recent.length === 0 ? (
            <p className="text-sm text-muted-foreground">No orders yet.</p>
          ) : (
            <ul className="divide-y divide-border">
              {recent.map((o) => (
                <li key={o.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <Link
                      to="/orders/$id"
                      params={{ id: o.id }}
                      className="truncate font-medium hover:underline"
                    >
                      {o.itemName || "Order"} · {o.clientName}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      {o.orderNumber} · due {o.deliveryDate || "—"}
                    </p>
                  </div>
                  <Badge variant="secondary" className="capitalize">
                    {o.status}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card-soft p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <Palette className="h-4 w-4" /> Designer department
            </h2>
            <Link
              to="/orders"
              search={{ dept: "Designer Department" }}
              className="text-sm text-primary underline"
            >
              View all
            </Link>
          </div>
          {designer.length === 0 ? (
            <p className="text-sm text-muted-foreground">No designer orders yet.</p>
          ) : (
            <ul className="divide-y divide-border">
              {designer
                .slice(-5)
                .reverse()
                .map((o) => (
                  <li key={o.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <Link
                        to="/orders/$id"
                        params={{ id: o.id }}
                        className="truncate font-medium hover:underline"
                      >
                        {o.itemName || "Design"} · {o.clientName}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {o.orderNumber} · qty {o.quantity}
                      </p>
                    </div>
                    <Badge variant="secondary" className="capitalize">
                      {o.status}
                    </Badge>
                  </li>
                ))}
            </ul>
          )}
        </section>
      </div>
    </AppShell>
  );
}
