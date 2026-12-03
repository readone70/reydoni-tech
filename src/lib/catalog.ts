import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "./db";
import type { Prisma } from "@/generated/prisma/client";

/**
 * Cached storefront reads. Results are reused across visitors and only
 * re-queried when an admin edit or a checkout calls updateTag() with one of
 * these tags (see src/app/actions). Admin pages and the cart read the
 * database directly so they always show live numbers.
 */
export const TAGS = { products: "products", categories: "categories" } as const;

export type CatalogFilters = {
  q: string;
  category: string;
  sort: string;
  inStock: boolean;
};

const SORTS: Record<string, Prisma.ProductOrderByWithRelationInput> = {
  newest: { createdAt: "desc" },
  "price-asc": { priceCents: "asc" },
  "price-desc": { priceCents: "desc" },
  name: { name: "asc" },
};
export const SORT_KEYS = Object.keys(SORTS);

export async function getCategories() {
  "use cache";
  cacheLife("days");
  cacheTag(TAGS.categories);
  return db.category.findMany({ orderBy: { name: "asc" } });
}

export async function getCatalog({ q, category, sort, inStock }: CatalogFilters) {
  "use cache";
  cacheLife("days");
  cacheTag(TAGS.products, TAGS.categories);

  const where: Prisma.ProductWhereInput = {
    active: true,
    ...(category ? { category: { slug: category } } : {}),
    ...(inStock ? { stock: { gt: 0 } } : {}),
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { brand: { contains: q, mode: "insensitive" } },
            { description: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };
  return db.product.findMany({
    where,
    orderBy: [{ featured: "desc" }, SORTS[sort] ?? SORTS.newest],
    include: { category: true },
  });
}

export async function getProductBySlug(slug: string) {
  "use cache";
  cacheLife("days");
  cacheTag(TAGS.products, TAGS.categories);
  return db.product.findFirst({ where: { slug, active: true }, include: { category: true } });
}

/** Product pages to prerender at build time; others are generated on first visit. */
export async function getPrerenderSlugs(limit = 100) {
  const products = await db.product.findMany({
    where: { active: true },
    orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
    take: limit,
    select: { slug: true },
  });
  return products.map((p) => p.slug);
}
