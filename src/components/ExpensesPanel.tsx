import { useState } from "react";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import {
  useDB,
  setDB,
  uid,
  money,
  paidFor,
  balanceFor,
  expensesFor,
  expenseTotalFor,
} from "@/lib/store";
import { EXPENSE_CATEGORIES } from "@/lib/types";

export function ExpensesPanel({ fixedOrderId }: { fixedOrderId?: string } = {}) {
  const db = useDB();
  const cur = db.settings.currency;
  const today = new Date().toISOString().slice(0, 10);

  const orders = [...db.orders].sort((a, b) =>
    (b.orderDate + b.orderNumber).localeCompare(a.orderDate + a.orderNumber),
  );

  const [orderId, setOrderId] = useState(fixedOrderId ?? "");
  const [date, setDate] = useState(today);
  const [category, setCategory] = useState<string>(EXPENSE_CATEGORIES[0]);
  const [customCategory, setCustomCategory] = useState("");
  const [note, setNote] = useState("");
  const [amount, setAmount] = useState("");

  const order = db.orders.find((o) => o.id === orderId);
  const rows = order ? expensesFor(db, order.id) : [];
  const spent = order ? expenseTotalFor(db, order.id) : 0;
  const received = order ? paidFor(db, order) : 0;
  const pending = order ? balanceFor(db, order) : 0;
  const total = order?.price || 0;

  const allExpenses = [...(db.expenses ?? [])].sort((a, b) => (a.date < b.date ? 1 : -1));
  const todaySpent = allExpenses
    .filter((e) => e.date === today)
    .reduce((s, e) => s + (e.amount || 0), 0);

  function addExpense() {
    if (!order) {
      toast.error("Choose an order first");
      return;
    }
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      toast.error("Enter a valid amount");
      return;
    }
    const cat = (category === "Other" ? customCategory.trim() : category) || "Other";
    setDB((d) => ({
      ...d,
      expenses: [
        ...(d.expenses ?? []),
        { id: uid(), orderId: order.id, date: date || today, category: cat, note: note.trim(), amount: amt },
      ],
    }));
    setAmount("");
    setNote("");
    setCustomCategory("");
    toast.success("Expense added");
  }

  function removeExpense(id: string) {
    setDB((d) => ({ ...d, expenses: (d.expenses ?? []).filter((e) => e.id !== id) }));
    toast.success("Expense removed");
  }

  return (
    <section className="card-soft mt-5 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Daily expenses</h2>
        <span className="text-sm text-muted-foreground">
          Spent today: <strong className="text-foreground">{money(todaySpent, cur)}</strong>
        </span>
      </div>

      <div className="no-print mt-4 grid gap-3 md:grid-cols-2">
        {fixedOrderId ? null : (
          <label className="block">
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Order / Suit</span>
            <select
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm"
            >
              <option value="">Select an order…</option>
              {orders.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.orderNumber} — {o.clientName}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Date</span>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm"
          />
        </label>
      </div>

      {order ? (
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Box label="Total payment" value={money(total, cur)} />
          <Box label="Received" value={money(received, cur)} tone="text-emerald-600" />
          <Box label="Remaining" value={money(pending, cur)} tone={pending > 0 ? "text-rose-600" : ""} />
          <Box label="Expenses on this suit" value={money(spent, cur)} tone="text-amber-600" />
        </div>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">
          Select an order to see its payment summary and record expenses.
        </p>
      )}

      <div className="no-print mt-4 grid gap-3 md:grid-cols-4">
        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Expense type</span>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm"
          >
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        {category === "Other" ? (
          <label className="block">
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Custom type</span>
            <input
              value={customCategory}
              onChange={(e) => setCustomCategory(e.target.value)}
              placeholder="e.g. Dyeing"
              maxLength={40}
              className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm"
            />
          </label>
        ) : (
          <label className="block">
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Note</span>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional"
              maxLength={120}
              className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm"
            />
          </label>
        )}
        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Amount</span>
          <input
            type="number"
            min="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0"
            className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm"
          />
        </label>
        <div className="flex items-end">
          <button
            type="button"
            onClick={addExpense}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
          >
            <Plus className="size-4" /> Add expense
          </button>
        </div>
      </div>

      {order ? (
        <div className="mt-5">
          <h3 className="text-sm font-semibold">Expenses for {order.orderNumber}</h3>
          {rows.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">No expenses recorded for this suit yet.</p>
          ) : (
            <div className="mt-2 overflow-x-auto">
              <table className="w-full min-w-[480px] text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="py-2 pr-3">Date</th>
                    <th className="py-2 pr-3">Type</th>
                    <th className="py-2 pr-3">Note</th>
                    <th className="py-2 pr-3 text-right">Amount</th>
                    <th className="no-print py-2" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rows.map((e) => (
                    <tr key={e.id}>
                      <td className="py-2.5 pr-3">{e.date}</td>
                      <td className="py-2.5 pr-3 font-medium">{e.category}</td>
                      <td className="py-2.5 pr-3 text-muted-foreground">{e.note || "—"}</td>
                      <td className="py-2.5 pr-3 text-right">{money(e.amount, cur)}</td>
                      <td className="no-print py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => removeExpense(e.id)}
                          aria-label="Delete expense"
                          className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-rose-600"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  <tr>
                    <td className="py-2.5 pr-3 font-semibold" colSpan={3}>
                      Total expenses
                    </td>
                    <td className="py-2.5 pr-3 text-right font-semibold text-amber-600">{money(spent, cur)}</td>
                    <td className="no-print" />
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : null}

      {fixedOrderId ? null : (
      <div className="mt-6">
        <h3 className="text-sm font-semibold">All expenses (latest first)</h3>
        {allExpenses.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">No expenses recorded yet.</p>
        ) : (
          <div className="mt-2 overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 pr-3">Order</th>
                  <th className="py-2 pr-3">Type</th>
                  <th className="py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {allExpenses.slice(0, 50).map((e) => {
                  const o = db.orders.find((x) => x.id === e.orderId);
                  return (
                    <tr key={e.id}>
                      <td className="py-2.5 pr-3">{e.date}</td>
                      <td className="py-2.5 pr-3">
                        {o ? `${o.orderNumber} — ${o.clientName}` : "—"}
                      </td>
                      <td className="py-2.5 pr-3">{e.category}</td>
                      <td className="py-2.5 text-right">{money(e.amount, cur)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      )}
    </section>
  );
}

function Box({ label, value, tone = "" }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-xl border border-border p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className={`mt-1 text-xl font-semibold ${tone}`}>{value}</p>
    </div>
  );
}
