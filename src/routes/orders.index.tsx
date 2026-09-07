import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { PackagePlus } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDB, money, balanceFor, isBilling } from "@/lib/store";
import { DEPARTMENTS } from "@/lib/types";

type OrderSearch = { dept?: string | undefined; status?: string | undefined };

export const Route = createFileRoute("/orders/")({
  validateSearch: (search: Record<string, unknown>): OrderSearch => ({
    dept: typeof search["dept"] === "string" ? search["dept"] : undefined,
    status: typeof search["status"] === "string" ? search["status"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Orders — Cosily Designer Studio" },
      { name: "description", content: "Track boutique orders by department and delivery status." },
      { property: "og:title", content: "Orders — Cosily Designer Studio" },
      { property: "og:description", content: "Track orders by department and delivery status." },
    ],
  }),
  component: OrdersPage,
});

const STATUSES = ["pending", "ready", "delivered"];

function OrdersPage() {
  const db = useDB();
  const search = Route.useSearch();
  const [q, setQ] = useState("");
  const [dept, setDept] = useState(search.dept ?? "");
  const [status, setStatus] = useState(search.status ?? "");
  const term = q.trim().toLowerCase();

  const list = [...db.orders].reverse().filter((o) => {
    if (dept && o.department !== dept) return false;
    if (status && o.status !== status) return false;
    if (!term) return true;
    return (
      o.clientName.toLowerCase().includes(term) ||
      o.orderNumber.toLowerCase().includes(term) ||
      o.itemName.toLowerCase().includes(term) ||
      o.phone.includes(term)
    );
  });

  const chip = (active: boolean) =>
    `rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
      active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"
    }`;

  return (
    <AppShell
      title="Orders"
      subtitle={`${list.length} shown`}
      actions={
        <Button asChild className="rounded-xl">
          <Link to="/orders/new">
            <PackagePlus className="mr-2 h-4 w-4" /> New order
          </Link>
        </Button>
      }
    >
      <Input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search order number, client, item"
        className="h-12 max-w-xl rounded-xl"
      />

      <div className="mt-4 flex flex-wrap gap-2">
        <button className={chip(!dept)} onClick={() => setDept("")}>
          All departments
        </button>
        {DEPARTMENTS.map((d) => (
          <button key={d} className={chip(dept === d)} onClick={() => setDept(d)}>
            {d}
          </button>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        <button className={chip(!status)} onClick={() => setStatus("")}>
          All status
        </button>
        {STATUSES.map((s) => (
          <button key={s} className={`${chip(status === s)} capitalize`} onClick={() => setStatus(s)}>
            {s}
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <p className="mt-8 text-sm text-muted-foreground">No orders match these filters.</p>
      ) : (
        <div className="mt-5 grid gap-3 lg:grid-cols-2">
          {list.map((o) => (
            <Link
              key={o.id}
              to="/orders/$id"
              params={{ id: o.id }}
              className="card-soft flex items-center gap-4 p-4 transition-colors hover:bg-accent/40"
            >
              {o.photo ? (
                <img
                  src={o.photo}
                  alt={o.itemName}
                  className="h-16 w-16 rounded-lg object-cover"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-muted text-xs text-muted-foreground">
                  No photo
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate font-medium">{o.itemName || "Order"}</p>
                  <Badge variant="secondary" className="capitalize">
                    {o.status}
                  </Badge>
                </div>
                <p className="truncate text-sm text-muted-foreground">
                  {o.clientName} · {o.orderNumber}
                </p>
                <p className="text-xs text-muted-foreground">
                  {o.department} · due {o.deliveryDate || "—"}
                  {isBilling(o.department)
                    ? ` · balance ${money(balanceFor(db, o), db.settings.currency)}`
                    : ""}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </AppShell>
  );
}
