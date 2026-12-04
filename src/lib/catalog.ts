import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "./db";
import { cachedUnlessPreview } from "./preview";
import type { Prisma } from "@/generated/prisma/client";

/**
 * Cached storefront reads. Results are reused across visitors and only
 * re-queried when an admin edit or a checkout calls updateTag() with one of
 * these tags (see src/app/actions). In preview (Draft Mode) they skip the
 * cache; see cachedUnlessPreview. Admin pages and the cart read the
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

async function loadCategories() {
  return db.category.findMany({ orderBy: { name: "asc" } });
}

async function cachedCategories() {
  "use cache";
  cacheLife("days");
  cacheTag(TAGS.categories);
  return loadCategories();
}

export const getCategories = cachedUnlessPreview(cachedCategories, loadCategories);

async function loadCatalog({ q, category, sort, inStock }: CatalogFilters) {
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

async function cachedCatalog(filters: CatalogFilters) {
  "use cache";
  cacheLife("days");
  cacheTag(TAGS.products, TAGS.categories);
  return loadCatalog(filters);
}

export const getCatalog = cachedUnlessPreview(cachedCatalog, loadCatalog);

async function loadProductBySlug(slug: string) {
  return db.product.findFirst({ where: { slug, active: true }, include: { category: true } });
}

async function cachedProductBySlug(slug: string) {
  "use cache";
  cacheLife("days");
  cacheTag(TAGS.products, TAGS.categories);
  return loadProductBySlug(slug);
}

export const getProductBySlug = cachedUnlessPreview(cachedProductBySlug, loadProductBySlug);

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
