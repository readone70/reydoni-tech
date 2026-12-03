// Store-wide settings. Adjust to your business rules.
export const STORE_NAME = "Reydoni Tech";
export const FREE_SHIPPING_THRESHOLD_CENTS = 10000; // $100
export const FLAT_SHIPPING_CENTS = 999; // $9.99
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

export function shippingFor(subtotalCents: number) {
  if (subtotalCents === 0) return 0;
  return subtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS ? 0 : FLAT_SHIPPING_CENTS;
}
