import { useState } from "react";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import {
  useDB,
  setDB,
  uid,
  money,
  paidFor,
  expenseTotalFor,
  fixedExpensesFor,
  fixedExpenseTotalFor,
} from "@/lib/store";
import { FIXED_EXPENSE_CATEGORIES } from "@/lib/types";

export function ReportFinancials() {
  const db = useDB();
  const cur = db.settings.currency;
  const thisMonth = new Date().toISOString().slice(0, 7);

  const [month, setMonth] = useState(thisMonth);
  const [category, setCategory] = useState<string>(FIXED_EXPENSE_CATEGORIES[0]);
  const [customCategory, setCustomCategory] = useState("");
  const [note, setNote] = useState("");
  const [amount, setAmount] = useState("");

  const orders = [...db.orders].sort((a, b) =>
    (b.orderDate + b.orderNumber).localeCompare(a.orderDate + a.orderNumber),
  );

  const orderRows = orders.map((o) => {
    const total = o.price || 0;
    const spent = expenseTotalFor(db, o.id);
    return { o, total, spent, received: paidFor(db, o), profit: total - spent };
  });
  const sumTotal = orderRows.reduce((s, r) => s + r.total, 0);
  const sumSpent = orderRows.reduce((s, r) => s + r.spent, 0);
  const sumProfit = sumTotal - sumSpent;

  const fixedRows = fixedExpensesFor(db, month).sort((a, b) =>
    a.category.localeCompare(b.category),
  );
  const fixedTotal = fixedExpenseTotalFor(db, month);

  const monthOrders = db.orders.filter((o) => (o.orderDate || "").startsWith(month));
  const monthBilled = monthOrders.reduce((s, o) => s + (o.price || 0), 0);
  const monthCollected = db.payments
    .filter((p) => (p.date || "").startsWith(month))
    .reduce((s, p) => s + (p.amount || 0), 0) +
    monthOrders.reduce((s, o) => s + (o.advance || 0), 0);
  const monthOrderExpense = monthOrders.reduce((s, o) => s + expenseTotalFor(db, o.id), 0);
  const monthNet = monthCollected - monthOrderExpense - fixedTotal;

  function addFixed() {
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      toast.error("Enter a valid amount");
      return;
    }
    const cat = (category === "Other" ? customCategory.trim() : category) || "Other";
    setDB((d) => ({
      ...d,
      fixedExpenses: [
        ...(d.fixedExpenses ?? []),
        { id: uid(), month, category: cat, note: note.trim(), amount: amt },
      ],
    }));
    setAmount("");
    setNote("");
    setCustomCategory("");
    toast.success("Fixed expense added");
  }

  function removeFixed(id: string) {
    setDB((d) => ({ ...d, fixedExpenses: (d.fixedExpenses ?? []).filter((f) => f.id !== id) }));
    toast.success("Removed");
  }

  const inputCls =
    "w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary";

  return (
    <>
      <section className="card-soft mt-5 p-5">
        <h2 className="text-lg font-semibold">Order-wise expenses & profit</h2>
        {orderRows.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">No orders yet.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[620px] text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="py-2 pr-3">Order no.</th>
                  <th className="py-2 pr-3">Client</th>
                  <th className="py-2 pr-3 text-right">Total payment</th>
                  <th className="py-2 pr-3 text-right">Received</th>
                  <th className="py-2 pr-3 text-right">Expense</th>
                  <th className="py-2 text-right">Profit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {orderRows.map(({ o, total, spent, received, profit }) => (
                  <tr key={o.id}>
                    <td className="py-2.5 pr-3 font-medium">{o.orderNumber}</td>
                    <td className="py-2.5 pr-3">{o.clientName}</td>
                    <td className="py-2.5 pr-3 text-right">{money(total, cur)}</td>
                    <td className="py-2.5 pr-3 text-right text-emerald-600">{money(received, cur)}</td>
                    <td className="py-2.5 pr-3 text-right text-rose-600">{money(spent, cur)}</td>
                    <td className="py-2.5 text-right font-semibold">{money(profit, cur)}</td>
                  </tr>
                ))}
                <tr className="border-t-2 border-border font-semibold">
                  <td className="py-2.5 pr-3" colSpan={2}>
                    Total
                  </td>
                  <td className="py-2.5 pr-3 text-right">{money(sumTotal, cur)}</td>
                  <td className="py-2.5 pr-3 text-right" />
                  <td className="py-2.5 pr-3 text-right text-rose-600">{money(sumSpent, cur)}</td>
                  <td className="py-2.5 text-right">{money(sumProfit, cur)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card-soft mt-5 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Monthly fixed expenses</h2>
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
          />
        </div>

        <div className="no-print mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputCls}>
            {FIXED_EXPENSE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          {category === "Other" ? (
            <input
              value={customCategory}
              onChange={(e) => setCustomCategory(e.target.value)}
              placeholder="Expense type"
              className={inputCls}
            />
          ) : (
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Note (optional)"
              className={inputCls}
            />
          )}
          <input
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            inputMode="decimal"
            placeholder="Amount"
            className={inputCls}
          />
          <button
            type="button"
            onClick={addFixed}
            className="flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
          >
            <Plus className="h-4 w-4" /> Add expense
          </button>
        </div>

        {fixedRows.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">No fixed expenses for {month}.</p>
        ) : (
          <table className="mt-4 w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="py-2 pr-3">Type</th>
                <th className="py-2 pr-3">Note</th>
                <th className="py-2 pr-3 text-right">Amount</th>
                <th className="py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {fixedRows.map((f) => (
                <tr key={f.id}>
                  <td className="py-2.5 pr-3 font-medium">{f.category}</td>
                  <td className="py-2.5 pr-3 text-muted-foreground">{f.note || "—"}</td>
                  <td className="py-2.5 pr-3 text-right">{money(f.amount, cur)}</td>
                  <td className="py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => removeFixed(f.id)}
                      aria-label="Delete expense"
                      className="no-print rounded-lg p-1.5 text-muted-foreground hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
              <tr className="border-t-2 border-border font-semibold">
                <td className="py-2.5 pr-3" colSpan={2}>
                  Fixed expense total
                </td>
                <td className="py-2.5 pr-3 text-right">{money(fixedTotal, cur)}</td>
                <td />
              </tr>
            </tbody>
          </table>
        )}
      </section>

      <section className="card-soft mt-5 p-5">
        <h2 className="text-lg font-semibold">Monthly summary — {month}</h2>
        <dl className="mt-3 space-y-2 text-sm">
          <Row label="Billed this month" value={money(monthBilled, cur)} />
          <Row label="Payment received" value={money(monthCollected, cur)} tone="text-emerald-600" />
          <Row label="Dress / order expenses" value={money(monthOrderExpense, cur)} tone="text-rose-600" />
          <Row label="Fixed expenses" value={money(fixedTotal, cur)} tone="text-rose-600" />
          <div className="flex justify-between border-t border-border pt-2 text-base font-semibold">
            <dt>Net profit</dt>
            <dd className={monthNet < 0 ? "text-rose-600" : "text-emerald-600"}>{money(monthNet, cur)}</dd>
          </div>
        </dl>
      </section>
    </>
  );
}

function Row({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={`font-medium ${tone ?? ""}`}>{value}</dd>
    </div>
  );
}
