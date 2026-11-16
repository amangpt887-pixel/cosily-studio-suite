import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { ImagePlus } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Field, TextField } from "@/components/Field";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useDB, setDB, fileToDataUrl } from "@/lib/store";

const CURRENCIES = [
  { value: "Rs.", label: "Pakistani Rupee (Rs.)" },
  { value: "₹", label: "Indian Rupee (₹)" },
  { value: "$", label: "US Dollar ($)" },
] as const;

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Shop Settings — Cosily Designer Studio" },
      { name: "description", content: "Set boutique logo, shop name, phone and bill details." },
      { property: "og:title", content: "Shop Settings — Cosily Designer Studio" },
      { property: "og:description", content: "Set boutique logo, shop name and bill details." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const db = useDB();
  const [f, setF] = useState({ ...db.settings });
  const currencyChoice = CURRENCIES.some((currency) => currency.value === f.currency)
    ? f.currency
    : "other";
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));

  async function pickLogo(file?: File) {
    if (!file) return;
    const logo = await fileToDataUrl(file);
    setF((p) => ({ ...p, logo }));
  }

  function save() {
    setDB((d) => ({ ...d, settings: { ...d.settings, ...f } }));
    toast.success("Shop details saved");
  }

  return (
    <AppShell title="Settings" subtitle="Shown on every bill and measurement sheet">
      <div className="card-soft mx-auto max-w-3xl p-5 sm:p-6">
        <div className="mb-6 flex flex-wrap items-center gap-4">
          {f.logo ? (
            <img src={f.logo} alt="Boutique logo" className="h-20 w-20 rounded-full object-cover" />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-muted text-xs text-muted-foreground">
              No logo
            </div>
          )}
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-medium hover:bg-accent/40">
            <ImagePlus className="h-4 w-4" /> Upload logo
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => pickLogo(e.target.files?.[0])}
            />
          </label>
          {f.logo ? (
            <Button
              variant="ghost"
              className="rounded-xl"
              onClick={() => setF((p) => ({ ...p, logo: "" }))}
            >
              Remove
            </Button>
          ) : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Shop Name" value={f.shopName} onChange={set("shopName")} />
          <TextField label="Tagline" value={f.tagline} onChange={set("tagline")} />
          <TextField label="Phone" value={f.phone} onChange={set("phone")} inputMode="tel" />
          <Field label="Currency">
            <Select
              value={currencyChoice}
              onValueChange={(value) => set("currency")(value === "other" ? "" : value)}
            >
              <SelectTrigger className="h-11 rounded-xl">
                <SelectValue placeholder="Choose currency" />
              </SelectTrigger>
              <SelectContent>
                {CURRENCIES.map((currency) => (
                  <SelectItem key={currency.value} value={currency.value}>
                    {currency.label}
                  </SelectItem>
                ))}
                <SelectItem value="other">Other symbol</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          {currencyChoice === "other" ? (
            <TextField label="Custom Currency Symbol" value={f.currency} onChange={set("currency")} />
          ) : null}
          <TextField label="Bill Number Prefix" value={f.billPrefix} onChange={set("billPrefix")} />
          <div className="sm:col-span-2">
            <Field label="Address">
              <Textarea
                rows={2}
                className="rounded-xl"
                value={f.address}
                onChange={(e) => set("address")(e.target.value)}
              />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Thank-you message on bills">
              <Textarea
                rows={2}
                className="rounded-xl"
                value={f.thankYou}
                onChange={(e) => set("thankYou")(e.target.value)}
              />
            </Field>
          </div>
        </div>

        <Button onClick={save} className="mt-6 h-11 rounded-xl px-8">
          Save settings
        </Button>
      </div>
    </AppShell>
  );
}
