import "server-only";
import { cookies } from "next/headers";
import { db } from "./db";
import { MAX_QTY_PER_ITEM } from "./store-config";
import { getPublishedSiteContent } from "./site";
import { shippingFor } from "./site-content";

const COOKIE = "cart";

export type CartLine = { productId: string; quantity: number };

export async function readCart(): Promise<CartLine[]> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (l): l is CartLine =>
          typeof l?.productId === "string" &&
          Number.isInteger(l?.quantity) &&
          l.quantity > 0,
      )
      .map((l) => ({
        productId: l.productId,
        quantity: Math.min(l.quantity, MAX_QTY_PER_ITEM),
      }));
  } catch {
    return [];
  }
}

export async function writeCart(lines: CartLine[]) {
  const store = await cookies();
  const clean = lines.filter((l) => l.quantity > 0);
  if (clean.length === 0) {
    store.delete(COOKIE);
    return;
  }
  store.set(COOKIE, JSON.stringify(clean), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function cartCount() {
  const lines = await readCart();
  return lines.reduce((n, l) => n + l.quantity, 0);
}

/**
 * Joins the cookie cart with live product data. Lines whose product was
 * removed or deactivated are dropped; quantities are flagged against stock.
 */
export async function getCartDetails() {
  const lines = await readCart();
  if (lines.length === 0) {
    return { items: [], subtotalCents: 0, shippingCents: 0, totalCents: 0, hasStockIssue: false };
  }
  const products = await db.product.findMany({
    where: { id: { in: lines.map((l) => l.productId) }, active: true },
    include: { category: { select: { slug: true } } },
  });
  const byId = new Map(products.map((p) => [p.id, p]));
  const items = lines
    .filter((l) => byId.has(l.productId))
    .map((l) => {
      const product = byId.get(l.productId)!;
      return {
        product,
        quantity: l.quantity,
        lineTotalCents: product.priceCents * l.quantity,
        insufficientStock: l.quantity > product.stock,
      };
    });
  const subtotalCents = items.reduce((s, i) => s + i.lineTotalCents, 0);
  const shippingCents = shippingFor(subtotalCents, (await getPublishedSiteContent()).shipping);
  return {
    items,
    subtotalCents,
    shippingCents,
    totalCents: subtotalCents + shippingCents,
    hasStockIssue: items.some((i) => i.insufficientStock),
  };
}
