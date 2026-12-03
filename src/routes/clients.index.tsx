import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Search, Trash2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDB, setDB } from "@/lib/store";

export const Route = createFileRoute("/clients/")({
  head: () => ({
    meta: [
      { title: "Clients — Cosily Designer Studio" },
      { name: "description", content: "Search saved clients, measurements and past orders." },
      { property: "og:title", content: "Clients — Cosily Designer Studio" },
      { property: "og:description", content: "Search saved clients and their measurements." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ClientsPage,
});

function ClientsPage() {
  const db = useDB();
  const [q, setQ] = useState("");
  const term = q.trim().toLowerCase();
  const list = db.clients.filter(
    (c) =>
      !term ||
      c.name.toLowerCase().includes(term) ||
      c.phone.includes(term) ||
      c.city.toLowerCase().includes(term),
  );

  return (
    <AppShell
      title="Clients"
      subtitle={`${db.clients.length} saved`}
      actions={
        <Button asChild className="rounded-xl">
          <Link to="/clients/new">
            <UserPlus className="mr-2 h-4 w-4" /> Add client
          </Link>
        </Button>
      }
    >
      <div className="relative max-w-xl">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by name, phone or city"
          className="h-12 rounded-xl pl-10"
        />
      </div>

      {list.length === 0 ? (
        <p className="mt-8 text-sm text-muted-foreground">
          No clients found. Add your first client to get started.
        </p>
      ) : (
        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((c) => {
            const orders = db.orders.filter((o) => o.clientId === c.id).length;
            return (
              <div
                key={c.id}
                className="card-soft group flex flex-col justify-between p-4 transition-colors hover:bg-accent/40"
              >
                <div className="flex items-start justify-between gap-3">
                  <Link to="/clients/$id" params={{ id: c.id }} className="min-w-0 flex-1">
                    <p className="font-display text-xl font-semibold">{c.name}</p>
                    <p className="text-sm text-muted-foreground">{c.phone || "No phone"}</p>
                  </Link>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="shrink-0 rounded-full text-muted-foreground hover:text-destructive"
                    onClick={() => {
                      if (window.confirm(`Delete client "${c.name}"?`)) {
                        const saved = setDB((d) => ({ ...d, clients: d.clients.filter((x) => x.id !== c.id) }));
                        if (saved) toast.success("Client deleted");
                        else toast.error("Could not delete client because this browser's storage is full.");
                      }
                    }}
                    aria-label="Delete client"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
                <Link to="/clients/$id" params={{ id: c.id }} className="mt-2 block">
                  <p className="text-xs text-muted-foreground">
                    {[c.city, c.state].filter(Boolean).join(", ") || "—"} · {orders} order(s) ·{" "}
                    {c.measurements ? "measurements saved" : "no measurements"}
                  </p>
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
