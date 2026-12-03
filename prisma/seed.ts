import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { hashPassword } from "../src/lib/password";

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

async function main() {
  const email = process.env.ADMIN_EMAIL ?? "admin@example.com";
  const password = process.env.ADMIN_PASSWORD ?? "admin12345";
  await db.adminUser.upsert({
    where: { email },
    update: {},
    create: { email, name: "Store Admin", passwordHash: hashPassword(password) },
  });

  for (const c of categories) {
    await db.category.upsert({ where: { slug: c.slug }, update: {}, create: c });
  }
  const cats = Object.fromEntries(
    (await db.category.findMany()).map((c) => [c.slug, c.id]),
  );

  const withSamples = process.env.SEED_SAMPLE_PRODUCTS !== "false";
  for (const p of withSamples ? products : []) {
    const slug = slugify(p.name);
    await db.product.upsert({
      where: { slug },
      update: {},
      create: {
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
    `Seeded admin (${email}), ${categories.length} categories, ${withSamples ? products.length : 0} sample products.`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
