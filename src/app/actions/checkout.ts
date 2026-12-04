"use server";

import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { TAGS } from "@/lib/catalog";
import { z } from "zod";
import { db } from "@/lib/db";
import { readCart, writeCart } from "@/lib/cart";
import type { ActionState } from "@/lib/action-state";
import { PAYMENT_METHODS } from "@/lib/store-config";
import { getPublishedSiteContent } from "@/lib/site";
import { shippingFor } from "@/lib/site-content";

const CheckoutSchema = z.object({
  customerName: z.string().trim().min(2, "Enter your full name").max(100),
  email: z.email("Enter a valid email").trim().toLowerCase(),
  phone: z.string().trim().min(6, "Enter a valid phone number").max(30),
  address: z.string().trim().min(5, "Enter your street address").max(200),
  city: z.string().trim().min(2, "Enter your city").max(100),
  postalCode: z.string().trim().min(2, "Enter a postal code").max(20),
  country: z.string().trim().min(2, "Enter your country").max(60),
  notes: z.string().trim().max(500).optional(),
  paymentMethod: z.enum(Object.keys(PAYMENT_METHODS) as [keyof typeof PAYMENT_METHODS]),
});

class CheckoutError extends Error {}

function newOrderNumber() {
  const date = new Date().toISOString().slice(2, 10).replace(/-/g, "");
  return `GH-${date}-${randomBytes(3).toString("hex").toUpperCase()}`;
}

export async function placeOrder(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = CheckoutSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      error: "Please fix the errors below.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }
  const data = parsed.data;

  const lines = await readCart();
  if (lines.length === 0) return { error: "Your cart is empty." };

  const { shipping } = await getPublishedSiteContent();

  let order: { orderNumber: string; accessToken: string };
  try {
    order = await db.$transaction(async (tx) => {
      const products = await tx.product.findMany({
        where: { id: { in: lines.map((l) => l.productId) }, active: true },
      });
      const byId = new Map(products.map((p) => [p.id, p]));

      const items = lines.map((l) => {
        const p = byId.get(l.productId);
        if (!p) throw new CheckoutError("An item in your cart is no longer available. Please review your cart.");
        return { product: p, quantity: l.quantity };
      });

      // Decrement stock atomically; fails if someone else bought it first.
      for (const { product, quantity } of items) {
        const res = await tx.product.updateMany({
          where: { id: product.id, stock: { gte: quantity } },
          data: { stock: { decrement: quantity } },
        });
        if (res.count === 0) {
          throw new CheckoutError(`Not enough stock for "${product.name}". Please update your cart.`);
        }
      }

      const subtotalCents = items.reduce((s, i) => s + i.product.priceCents * i.quantity, 0);
      const shippingCents = shippingFor(subtotalCents, shipping);

      return tx.order.create({
        data: {
          orderNumber: newOrderNumber(),
          accessToken: randomBytes(16).toString("hex"),
          customerName: data.customerName,
          email: data.email,
          phone: data.phone,
          address: data.address,
          city: data.city,
          postalCode: data.postalCode,
          country: data.country,
          notes: data.notes || null,
          paymentMethod: data.paymentMethod,
          subtotalCents,
          shippingCents,
          totalCents: subtotalCents + shippingCents,
          items: {
            create: items.map(({ product, quantity }) => ({
              productId: product.id,
              name: product.name,
              sku: product.sku,
              unitPriceCents: product.priceCents,
              quantity,
            })),
          },
        },
        select: { orderNumber: true, accessToken: true },
      });
    });
  } catch (e) {
    if (e instanceof CheckoutError) return { error: e.message };
    throw e;
  }

  await writeCart([]);
  updateTag(TAGS.products); // stock levels changed
  redirect(`/orders/${order.orderNumber}?t=${order.accessToken}&new=1`);
}

const LookupSchema = z.object({
  orderNumber: z.string().trim().toUpperCase().min(3),
  email: z.email().trim().toLowerCase(),
});

export async function lookupOrder(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = LookupSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Enter your order number and the email used at checkout." };
  const order = await db.order.findUnique({
    where: { orderNumber: parsed.data.orderNumber },
    select: { orderNumber: true, accessToken: true, email: true },
  });
  if (!order || order.email !== parsed.data.email) {
    return { error: "No order found with that number and email." };
  }
  redirect(`/orders/${order.orderNumber}?t=${order.accessToken}`);
}
