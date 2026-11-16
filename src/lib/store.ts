import { useSyncExternalStore } from "react";
import type { Client, Expense, FixedExpense, Order, Payment, Settings } from "./types";

export interface DB {
  clients: Client[];
  orders: Order[];
  payments: Payment[];
  expenses: Expense[];
  fixedExpenses: FixedExpense[];
  settings: Settings;
}

const KEY = "cosily.studio.db.v1";

export const emptyDB: DB = {
  clients: [],
  orders: [],
  payments: [],
  expenses: [],
  fixedExpenses: [],
  settings: {
    shopName: "Cosily Designer Studio",
    tagline: "Bespoke tailoring & design",
    phone: "",
    address: "",
    currency: "Rs.",
    billPrefix: "CDS",
    thankYou: "Thank you for shopping with us. Visit again!",
  },
};

export function normalizeSettings(settings?: Partial<Settings>): Settings {
  const normalized = { ...emptyDB.settings, ...settings };
  if (settings?.currency === "₹") normalized.currency = "Rs.";
  return normalized;
}

let cache: DB = emptyDB;
let loaded = false;
const listeners = new Set<() => void>();

function read(): DB {
  if (typeof window === "undefined") return emptyDB;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return emptyDB;
    const parsed = JSON.parse(raw) as Partial<DB>;
    return {
      ...emptyDB,
      ...parsed,
      settings: normalizeSettings(parsed.settings),
    };
  } catch {
    return emptyDB;
  }
}

function emit() {
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  if (!loaded) {
    loaded = true;
    cache = read();
  }
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = read();
      emit();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot(): DB {
  if (!loaded) {
    loaded = true;
    cache = read();
  }
  return cache;
}

function getServerSnapshot(): DB {
  return emptyDB;
}

export function useDB(): DB {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function setDB(updater: (db: DB) => DB): boolean {
  const next = updater(getSnapshot());
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    return false;
  }
  cache = next;
  emit();
  return true;
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

export function money(amount: number, currency = "Rs.") {
  const n = Number.isFinite(amount) ? amount : 0;
  return `${currency}${n.toLocaleString("en-PK", { maximumFractionDigits: 2 })}`;
}

export function nextOrderNumber(db: DB) {
  const prefix = db.settings.billPrefix || "CDS";
  const year = new Date().getFullYear();
  const count = db.orders.length + 1;
  return `${prefix}-${year}-${String(count).padStart(4, "0")}`;
}

export interface SizeProfile {
  id: string;
  label: string;
  measurements: import("./types").Measurements;
}

export function sizeProfiles(client: Client): SizeProfile[] {
  const list: SizeProfile[] = [
    { id: "self", label: client.name, measurements: client.measurements ?? {} },
  ];
  for (const p of client.profiles ?? []) list.push(p);
  return list;
}

export function paidFor(db: DB, order: Order) {
  const extra = db.payments.filter((p) => p.orderId === order.id).reduce((s, p) => s + p.amount, 0);
  return (order.advance || 0) + extra;
}

export function balanceFor(db: DB, order: Order) {
  return Math.max(0, (order.price || 0) - paidFor(db, order));
}

export function expensesFor(db: DB, orderId: string) {
  return (db.expenses ?? []).filter((e) => e.orderId === orderId);
}

export function expenseTotalFor(db: DB, orderId: string) {
  return expensesFor(db, orderId).reduce((s, e) => s + (e.amount || 0), 0);
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

const MAX_ORDER_PHOTO_DIMENSION = 1280;

export function fitOrderPhotoDimensions(
  width: number,
  height: number,
  maxDimension = MAX_ORDER_PHOTO_DIMENSION,
) {
  if (width <= 0 || height <= 0 || maxDimension <= 0) {
    throw new Error("Image dimensions must be positive");
  }

  const scale = Math.min(1, maxDimension / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

export async function orderPhotoToDataUrl(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = objectUrl;
    await image.decode();

    const dimensions = fitOrderPhotoDimensions(image.naturalWidth, image.naturalHeight);
    const canvas = document.createElement("canvas");
    canvas.width = dimensions.width;
    canvas.height = dimensions.height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Could not process the photo");

    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.78);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function fixedExpensesFor(db: DB, month: string) {
  return (db.fixedExpenses ?? []).filter((f) => f.month === month);
}

export function fixedExpenseTotalFor(db: DB, month: string) {
  return fixedExpensesFor(db, month).reduce((s, f) => s + (f.amount || 0), 0);
}

export type { Client, Expense, FixedExpense, Order, Payment, Settings };
