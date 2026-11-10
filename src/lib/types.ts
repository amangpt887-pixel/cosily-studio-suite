export type OrderStatus = "pending" | "ready" | "delivered";

export const MEASUREMENT_FIELDS = [
  { key: "length", label: "Length" },
  { key: "shoulder", label: "Shoulder" },
  { key: "chest", label: "Chest" },
  { key: "waist", label: "Kamar / Waist" },
  { key: "hip", label: "Hip" },
  { key: "flare", label: "Gaira / Flare" },
  { key: "neckWidth", label: "Neck Width" },
  { key: "neckDeep", label: "Neck Deep" },
  { key: "sleeveLength", label: "Sleeve Length" },
  { key: "cuff", label: "Cuff" },
  { key: "armHole", label: "Arm Hole" },
  { key: "trouserLength", label: "Trouser Length" },
  { key: "bottom", label: "Pancha / Bottom" },
  { key: "thigh", label: "Thigh" },
  { key: "belt", label: "Belt" },
  { key: "asanFront", label: "Asan Front" },
  { key: "asanBack", label: "Asan Back" },
] as const;

export type MeasurementKey = (typeof MEASUREMENT_FIELDS)[number]["key"];

export type Measurements = Partial<Record<MeasurementKey, string>> & {
  notes?: string;
  updatedAt?: string;
};

export interface MeasurementProfile {
  id: string;
  label: string;
  measurements: Measurements;
}

export interface Client {
  id: string;
  name: string;
  phone: string;
  whatsapp: string;
  address: string;
  city: string;
  state: string;
  country: string;
  zip: string;
  notes: string;
  createdAt: string;
  measurements?: Measurements;
  profiles?: MeasurementProfile[];
}

export type OrderType = "Stitching" | "Made to Order";

export interface Order {
  id: string;
  orderNumber: string;
  orderType?: OrderType;
  orderDate: string;
  deliveryDate: string;
  clientId: string;
  clientName: string;
  phone: string;
  itemName: string;
  color: string;
  quantity: number;
  photo?: string;
  photo2?: string;
  photo3?: string;
  photo4?: string;
  notes: string;
  status: OrderStatus;
  price: number;
  advance: number;
  profileId?: string;
  profileLabel?: string;
}

export interface Payment {
  id: string;
  orderId: string;
  clientId: string;
  amount: number;
  date: string;
  method: string;
  note: string;
}

export const EXPENSE_CATEGORIES = ["Lace", "Button", "Handmade", "Chamois", "Other"] as const;

export interface Expense {
  id: string;
  orderId: string;
  date: string;
  category: string;
  note: string;
  amount: number;
}

export interface Settings {
  shopName: string;
  tagline: string;
  phone: string;
  address: string;
  logo?: string;
  currency: string;
  billPrefix: string;
  thankYou: string;
}

export const FIXED_EXPENSE_CATEGORIES = [
  "Rent",
  "Electricity Bill",
  "Phone Bill",
  "Cleaning Staff",
  "Salary",
  "Other",
] as const;

export interface FixedExpense {
  id: string;
  month: string; // YYYY-MM
  category: string;
  note: string;
  amount: number;
}
