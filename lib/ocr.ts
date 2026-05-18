import type { DiscountType } from "@/lib/fairmeal";

export type OcrReceiptItem = {
  name: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
};

export type OcrReceiptResult = {
  restaurantName: string;
  date: string;
  items: OcrReceiptItem[];
  discount: {
    type: DiscountType;
    value: number;
  };
  serviceCharge: number;
  vat: number;
  grandTotal: number;
  confidence: number;
};

export const emptyOcrReceipt: OcrReceiptResult = {
  restaurantName: "",
  date: "",
  items: [],
  discount: {
    type: "amount",
    value: 0
  },
  serviceCharge: 0,
  vat: 0,
  grandTotal: 0,
  confidence: 0
};

export function normalizeOcrReceipt(input: Partial<OcrReceiptResult>): OcrReceiptResult {
  return {
    restaurantName: typeof input.restaurantName === "string" ? input.restaurantName : "",
    date: typeof input.date === "string" ? input.date : "",
    items: Array.isArray(input.items)
      ? input.items.map((item) => ({
          name: typeof item.name === "string" ? item.name : "",
          quantity: toNumber(item.quantity, 1),
          unitPrice: toNumber(item.unitPrice, 0),
          totalPrice: toNumber(item.totalPrice, 0)
        }))
      : [],
    discount: {
      type: input.discount?.type === "percent" ? "percent" : "amount",
      value: toNumber(input.discount?.value, 0)
    },
    serviceCharge: toNumber(input.serviceCharge, 0),
    vat: toNumber(input.vat, 0),
    grandTotal: toNumber(input.grandTotal, 0),
    confidence: Math.max(0, Math.min(1, toNumber(input.confidence, 0)))
  };
}

function toNumber(value: unknown, fallback: number): number {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}
