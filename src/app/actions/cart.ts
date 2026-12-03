"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { db } from "@/lib/db";
import { readCart, writeCart } from "@/lib/cart";
import { MAX_QTY_PER_ITEM } from "@/lib/store-config";

function toQty(value: FormDataEntryValue | null, fallback = 1) {
  const n = Number(value ?? fallback);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(MAX_QTY_PER_ITEM, Math.floor(n)));
}

export async function addToCart(formData: FormData) {
  const productId = String(formData.get("productId") ?? "");
  const qty = Math.max(1, toQty(formData.get("quantity")));
  const product = await db.product.findFirst({
    where: { id: productId, active: true },
    select: { id: true, stock: true },
  });
  if (!product || product.stock < 1) redirect("/cart?error=unavailable");

  const lines = await readCart();
  const existing = lines.find((l) => l.productId === productId);
  const desired = (existing?.quantity ?? 0) + qty;
  const capped = Math.min(desired, product.stock, MAX_QTY_PER_ITEM);
  if (existing) existing.quantity = capped;
  else lines.push({ productId, quantity: capped });
  await writeCart(lines);

  redirect(formData.get("buyNow") ? "/checkout" : "/cart?added=1");
}

export async function updateCartLine(formData: FormData) {
  const productId = String(formData.get("productId") ?? "");
  const qty = toQty(formData.get("quantity"));
  const lines = await readCart();
  const next = lines
    .map((l) => (l.productId === productId ? { ...l, quantity: qty } : l))
    .filter((l) => l.quantity > 0);
  await writeCart(next);
  refresh();
}

export async function removeCartLine(formData: FormData) {
  const productId = String(formData.get("productId") ?? "");
  const lines = await readCart();
  await writeCart(lines.filter((l) => l.productId !== productId));
  refresh();
}

export async function clearCart() {
  await writeCart([]);
  refresh();
}
