"use server";

import { redirect } from "next/navigation";
import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { createAdminSession, destroyAdminSession, requireAdmin } from "@/lib/auth";
import { verifyPassword } from "@/lib/password";
import { parsePriceToCents, slugify } from "@/lib/format";
import { deleteImage, saveImage } from "@/lib/uploads";
import { ORDER_STATUSES } from "@/lib/store-config";
import type { ActionState } from "@/lib/action-state";
import { TAGS } from "@/lib/catalog";

/* ---------------------------------- auth ---------------------------------- */

export async function login(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const admin = await db.adminUser.findUnique({ where: { email } });
  if (!admin || !verifyPassword(password, admin.passwordHash)) {
    return { error: "Invalid email or password." };
  }
  await createAdminSession(admin.id);
  redirect("/admin");
}

export async function logout() {
  await destroyAdminSession();
  redirect("/admin/login");
}

/* -------------------------------- products -------------------------------- */

const price = z
  .string()
  .transform((v, ctx) => {
    const cents = parsePriceToCents(v);
    if (cents === null) {
      ctx.addIssue({ code: "custom", message: "Enter a price like 199.99" });
      return z.NEVER;
    }
    return cents;
  });

const ProductSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(150),
  slug: z.string().trim().max(80).optional(),
  sku: z.string().trim().max(60).optional(),
  brand: z.string().trim().max(60).optional(),
  description: z.string().trim().max(5000).optional(),
  price,
  compareAt: z.string().trim().optional(),
  stock: z.coerce.number().int("Stock must be a whole number").min(0, "Stock cannot be negative"),
  categoryId: z.string().optional(),
  imageUrl: z.string().trim().optional(),
  active: z.literal("on").optional(),
  featured: z.literal("on").optional(),
});

async function productDataFrom(formData: FormData, existingImage: string | null) {
  const parsed = ProductSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { error: { error: "Please fix the errors below.", fieldErrors: z.flattenError(parsed.error).fieldErrors } };
  }
  const d = parsed.data;

  let compareAtCents: number | null = null;
  if (d.compareAt) {
    compareAtCents = parsePriceToCents(d.compareAt);
    if (compareAtCents === null) return { error: { error: "Compare-at price must look like 249.99" } };
  }

  // Image: an uploaded file wins over a URL; "removeImage" clears it.
  let imageUrl = existingImage;
  const file = formData.get("imageFile");
  if (formData.get("removeImage")) imageUrl = null;
  if (d.imageUrl) {
    if (!/^(https?:\/\/|\/)/.test(d.imageUrl)) return { error: { error: "Image URL must start with http(s):// or /" } };
    imageUrl = d.imageUrl;
  }
  if (file instanceof File && file.size > 0) {
    try {
      imageUrl = await saveImage(file);
    } catch (e) {
      return { error: { error: (e as Error).message } };
    }
  }

  return {
    data: {
      name: d.name,
      slug: slugify(d.slug || d.name),
      sku: d.sku || null,
      brand: d.brand ?? "",
      description: d.description ?? "",
      priceCents: d.price,
      compareAtCents,
      stock: d.stock,
      categoryId: d.categoryId || null,
      imageUrl,
      active: d.active === "on",
      featured: d.featured === "on",
    },
  };
}

/** Returns an error if another product already uses this slug or SKU. */
async function conflictError(data: { slug: string; sku: string | null }, excludeId?: string): Promise<ActionState | null> {
  const notSelf = excludeId ? { id: { not: excludeId } } : {};
  if (await db.product.findFirst({ where: { slug: data.slug, ...notSelf }, select: { id: true } })) {
    return { error: `Another product already uses the URL slug "${data.slug}". Change the name or slug.` };
  }
  if (data.sku && (await db.product.findFirst({ where: { sku: data.sku, ...notSelf }, select: { id: true } }))) {
    return { error: `Another product already uses SKU "${data.sku}".` };
  }
  return null;
}

export async function createProduct(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const result = await productDataFrom(formData, null);
  if (result.error) return result.error;
  const conflict = await conflictError(result.data);
  if (conflict) {
    await deleteImage(result.data.imageUrl); // don't keep an orphaned upload
    return conflict;
  }
  const { id } = await db.product.create({ data: result.data, select: { id: true } });
  updateTag(TAGS.products);
  redirect(`/admin/products/${id}?created=1`);
}

export async function updateProduct(id: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const existing = await db.product.findUnique({ where: { id } });
  if (!existing) return { error: "Product not found." };
  const result = await productDataFrom(formData, existing.imageUrl);
  if (result.error) return result.error;
  const conflict = await conflictError(result.data, id);
  if (conflict) {
    if (result.data.imageUrl !== existing.imageUrl) await deleteImage(result.data.imageUrl);
    return conflict;
  }
  await db.product.update({ where: { id }, data: result.data });
  if (existing.imageUrl !== result.data.imageUrl) await deleteImage(existing.imageUrl);
  updateTag(TAGS.products);
  return { success: "Product saved." };
}

export async function deleteProduct(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id"));
  const product = await db.product.delete({ where: { id } }).catch(() => null);
  await deleteImage(product?.imageUrl);
  updateTag(TAGS.products);
  redirect("/admin/products?deleted=1");
}

export async function toggleProductActive(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id"));
  const p = await db.product.findUnique({ where: { id }, select: { active: true } });
  if (p) await db.product.update({ where: { id }, data: { active: !p.active } });
  updateTag(TAGS.products);
}

export async function adjustStock(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id"));
  const stock = Number(formData.get("stock"));
  if (Number.isInteger(stock) && stock >= 0) {
    await db.product.update({ where: { id }, data: { stock } });
  }
  updateTag(TAGS.products);
}

/* ------------------------------- categories ------------------------------- */

const CategorySchema = z.object({ name: z.string().trim().min(2, "Name is required").max(60) });

export async function createCategory(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = CategorySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Category name must be 2–60 characters." };
  const slug = slugify(parsed.data.name);
  if (await db.category.findUnique({ where: { slug } })) return { error: "That category already exists." };
  await db.category.create({ data: { name: parsed.data.name, slug } });
  updateTag(TAGS.categories);
  return { success: `Added "${parsed.data.name}".` };
}

export async function renameCategory(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id"));
  const parsed = CategorySchema.safeParse(Object.fromEntries(formData));
  if (parsed.success) await db.category.update({ where: { id }, data: { name: parsed.data.name } });
  updateTag(TAGS.categories);
}

export async function deleteCategory(formData: FormData) {
  await requireAdmin();
  // Products in this category become uncategorised (onDelete: SetNull).
  await db.category.delete({ where: { id: String(formData.get("id")) } }).catch(() => null);
  updateTag(TAGS.categories);
}

/* --------------------------------- orders --------------------------------- */

export async function updateOrderStatus(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id"));
  const status = z.enum(ORDER_STATUSES).safeParse(formData.get("status"));
  if (!status.success) return;

  await db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id }, include: { items: true } });
    if (!order || order.status === "CANCELLED" || order.status === status.data) return;
    if (status.data === "CANCELLED") {
      // Return items to stock.
      for (const item of order.items) {
        if (item.productId) {
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } },
          });
        }
      }
    }
    await tx.order.update({ where: { id }, data: { status: status.data } });
  });
  updateTag(TAGS.products); // cancelling returns stock to the storefront
}

export async function setOrderPaid(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id"));
  await db.order.update({ where: { id }, data: { paid: formData.get("paid") === "1" } });
  refresh();
}
