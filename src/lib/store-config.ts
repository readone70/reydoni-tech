// Store-wide rules. The store name, texts and shipping rates are edited in
// /admin/content (see src/lib/site-content.ts for their defaults).
export const MAX_QTY_PER_ITEM = 10;

export const ORDER_STATUSES = [
  "PENDING",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_METHODS = {
  COD: "Cash on delivery",
  BANK_TRANSFER: "Bank transfer",
} as const;
export type PaymentMethod = keyof typeof PAYMENT_METHODS;
