export type Department =
  | "Designer Department"
  | "Stitching Department"
  | "Alteration Department"
  | "Billing / Sales";

export const DEPARTMENTS: Department[] = [
  "Designer Department",
  "Stitching Department",
  "Alteration Department",
  "Billing / Sales",
];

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
}

export interface Order {
  id: string;
  orderNumber: string;
  orderDate: string;
  deliveryDate: string;
  clientId: string;
  clientName: string;
  phone: string;
  itemName: string;
  color: string;
  quantity: number;
  photo?: string;
  department: Department;
  notes: string;
  status: OrderStatus;
  price: number;
  advance: number;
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
