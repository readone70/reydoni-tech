import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { hashPassword, verifyPassword } from "../src/lib/password";

const db = new PrismaClient({
  adapter: new PrismaPg({
    connectionString: process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL,
  }),
});

const categories = [
  { name: "Phones", slug: "phones" },
  { name: "Laptops", slug: "laptops" },
  { name: "Tablets", slug: "tablets" },
  { name: "Audio", slug: "audio" },
  { name: "Wearables", slug: "wearables" },
  { name: "Accessories", slug: "accessories" },
];

const products = [
  { name: "Nova X1 Smartphone", brand: "Nova", category: "phones", price: 69900, compareAt: 79900, stock: 25, featured: true, sku: "NOVA-X1",
    description: "6.5\" OLED display, 128GB storage, triple camera and all-day battery." },
  { name: "Nova X1 Pro Smartphone", brand: "Nova", category: "phones", price: 99900, stock: 10, featured: true, sku: "NOVA-X1P",
    description: "Flagship 6.8\" display, 256GB storage, 5x optical zoom." },
  { name: "Volt Book 14 Laptop", brand: "Volt", category: "laptops", price: 119900, stock: 8, featured: true, sku: "VOLT-B14",
    description: "14\" lightweight laptop, 16GB RAM, 512GB SSD, 15-hour battery." },
  { name: "Volt Book 16 Pro Laptop", brand: "Volt", category: "laptops", price: 189900, stock: 4, sku: "VOLT-B16P",
    description: "16\" creator laptop with dedicated GPU, 32GB RAM, 1TB SSD." },
  { name: "Volt Tab 11 Tablet", brand: "Volt", category: "tablets", price: 59900, compareAt: 64900, stock: 12, featured: true, sku: "VOLT-TAB11",
    description: "11\" 120Hz display, stylus support, 256GB storage." },
  { name: "EchoBuds Wireless Earbuds", brand: "Echo", category: "audio", price: 12900, compareAt: 15900, stock: 50, featured: true, sku: "ECHO-BUDS",
    description: "Active noise cancellation, 30h total battery with case." },
  { name: "EchoMax Over-Ear Headphones", brand: "Echo", category: "audio", price: 29900, stock: 15, sku: "ECHO-MAX",
    description: "Studio-grade sound, adaptive ANC, foldable design." },
  { name: "Pulse Watch 2", brand: "Pulse", category: "wearables", price: 24900, stock: 20, sku: "PULSE-W2",
    description: "Heart-rate, SpO2, GPS and 7-day battery life." },
  { name: "65W USB-C GaN Charger", brand: "Volt", category: "accessories", price: 3900, stock: 100, sku: "VOLT-65W",
    description: "Compact fast charger for phones and laptops." },
  { name: "Coiled USB-C Cable", brand: "Volt", category: "accessories", price: 1900, stock: 200, sku: "VOLT-COIL",
    description: "Stretchy coiled USB-C to USB-C cable, 100W power delivery." },
];

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

const WEAK_PASSWORDS = new Set(["change-me", "admin12345", "password", "admin"]);

/**
 * Safe to run on every deploy (the Vercel build runs it, see vercel.json):
 * - Admin: created from ADMIN_EMAIL / ADMIN_PASSWORD if missing. The env vars are
 *   the source of truth, so changing ADMIN_PASSWORD and redeploying resets it.
 * - Categories + sample products: only added to a brand-new store (no categories,
 *   products or orders yet), so anything the owner deletes never comes back.
 */
async function main() {
  const onVercel = Boolean(process.env.VERCEL);
  // Local dev keeps convenient defaults; deployed stores must set real values.
  const email = (process.env.ADMIN_EMAIL || (onVercel ? "" : "admin@example.com")).trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || (onVercel ? "" : "admin12345");

  if (!email || !password) {
    if ((await db.adminUser.count()) === 0) {
      throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD in the project's environment variables, then redeploy.");
    }
    console.log("Admin: ADMIN_EMAIL / ADMIN_PASSWORD not set; keeping the existing admin account(s).");
  } else {
    if (onVercel && (password.length < 10 || WEAK_PASSWORDS.has(password))) {
      throw new Error("ADMIN_PASSWORD is too weak for a live store: use at least 10 characters.");
    }
    const existing = await db.adminUser.findUnique({ where: { email } });
    if (!existing) {
      await db.adminUser.create({ data: { email, name: "Store Admin", passwordHash: hashPassword(password) } });
      console.log(`Admin: created ${email}.`);
    } else if (!verifyPassword(password, existing.passwordHash)) {
      await db.adminUser.update({ where: { email }, data: { passwordHash: hashPassword(password) } });
      console.log(`Admin: password for ${email} updated from ADMIN_PASSWORD.`);
    } else {
      console.log(`Admin: ${email} is up to date.`);
    }
  }

  const [categoryCount, productCount, orderCount] = await Promise.all([
    db.category.count(),
    db.product.count(),
    db.order.count(),
  ]);
  if (categoryCount + productCount + orderCount > 0) {
    console.log("Catalog: store already has data; leaving categories and products alone.");
    return;
  }

  await db.category.createMany({ data: categories });
  const cats = Object.fromEntries(
    (await db.category.findMany()).map((c) => [c.slug, c.id]),
  );

  const withSamples = process.env.SEED_SAMPLE_PRODUCTS !== "false";
  for (const p of withSamples ? products : []) {
    const slug = slugify(p.name);
    await db.product.create({
      data: {
        name: p.name,
        slug,
        brand: p.brand,
        sku: p.sku,
        description: p.description,
        priceCents: p.price,
        compareAtCents: p.compareAt ?? null,
        stock: p.stock,
        featured: p.featured ?? false,
        // Demo photos live in public/demo/<slug>.jpg (free Unsplash/Pexels licences, see public/demo/CREDITS.md).
        imageUrl: `/demo/${slug}.jpg`,
        categoryId: cats[p.category],
      },
    });
  }
  console.log(
    `Catalog: new store, added ${categories.length} categories and ${withSamples ? products.length : 0} sample products.`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
