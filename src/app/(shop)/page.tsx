import Link from "next/link";
import { ArrowDownRight, ArrowRight, Banknote, PackageSearch, Truck } from "lucide-react";
import { getCatalog, getCategories } from "@/lib/catalog";
import { formatMoney } from "@/lib/format";
import { FREE_SHIPPING_THRESHOLD_CENTS } from "@/lib/store-config";
import { ProductGrid } from "@/components/shop/product-card";
import { CategoryIcon, ProductVisual } from "@/components/shop/product-visual";

export default async function HomePage() {
  const [categories, products] = await Promise.all([
    getCategories(),
    getCatalog({ q: "", category: "", sort: "newest", inStock: false }),
  ]);
  const featured = products.filter((p) => p.featured);
  const hero = featured[0] ?? products[0];
  const newest = products.filter((p) => !p.featured).slice(0, 4);
  const countBySlug = new Map<string, number>();
  for (const p of products) {
    if (p.category) countBySlug.set(p.category.slug, (countBySlug.get(p.category.slug) ?? 0) + 1);
  }

  return (
    <div className="space-y-24">
      {/* Hero */}
      <section className="s-tile grid min-h-[78vh] text-black md:grid-cols-[1.1fr_1fr]">
        <div className="relative z-10 flex flex-col justify-between gap-10 p-8 md:p-14">
          <h1 className="display-lg max-w-[12ch]">Gadgets that pull their weight.</h1>
          <div className="space-y-6">
            <p className="max-w-md text-lg text-neutral-700">
              Phones, laptops, tablets, audio and wearables we&apos;d use ourselves. Fast shipping, honest prices, and
              pay-on-delivery when you want it.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/shop" className="s-btn bg-black text-white hover:bg-neutral-800">
                Shop all <ArrowRight className="size-5" />
              </Link>
              <Link href="#featured" className="inline-flex items-center gap-2 rounded-full border border-black/20 px-6 py-3 font-medium hover:border-black">
                Featured <ArrowDownRight className="size-5" />
              </Link>
            </div>
          </div>
        </div>
        {hero && (
          <Link href={`/products/${hero.slug}`} prefetch className="group relative min-h-[360px]">
            <ProductVisual src={hero.imageUrl} alt={hero.name} categorySlug={hero.category?.slug} size="lg" />
            <span className="absolute bottom-8 left-1/2 flex -translate-x-1/2 items-center gap-4 whitespace-nowrap rounded-full bg-black/80 py-2 pl-6 pr-2 text-lg font-semibold text-white backdrop-blur">
              {hero.name}
              <span className="rounded-full bg-lime px-4 py-2 text-base text-black">
                {formatMoney(hero.priceCents)} →
              </span>
            </span>
          </Link>
        )}
      </section>

      {/* Categories */}
      <section>
        <h2 className="mb-6 text-2xl font-semibold tracking-tight">Shop by category ↘</h2>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
          {categories.map((c) => {
            return (
              <Link
                key={c.id}
                href={`/shop?category=${c.slug}`}
                className="group flex aspect-square flex-col justify-between rounded-[28px] bg-panel p-6 transition hover:bg-lime hover:text-black"
              >
                <CategoryIcon slug={c.slug} strokeWidth={1.25} className="size-12 transition group-hover:-rotate-6" aria-hidden />
                <span>
                  <span className="block text-xl font-semibold">{c.name}</span>
                  <span className="text-sm text-muted group-hover:text-black/60">
                    {countBySlug.get(c.slug) ?? 0} products
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Featured */}
      {featured.length > 0 && (
        <section id="featured" className="scroll-mt-28">
          <div className="mb-8 flex items-end justify-between gap-4">
            <h2 className="display-lg">Featured</h2>
            <Link href="/shop" className="s-btn-ghost shrink-0">View all</Link>
          </div>
          <ProductGrid products={featured} />
        </section>
      )}

      {/* New in */}
      {newest.length > 0 && (
        <section>
          <h2 className="mb-8 text-2xl font-semibold tracking-tight">Just landed ↘</h2>
          <ProductGrid products={newest} />
        </section>
      )}

      {/* Promises */}
      <section className="grid gap-4 md:grid-cols-3">
        {[
          { icon: Truck, title: "Free shipping", text: `On every order over ${formatMoney(FREE_SHIPPING_THRESHOLD_CENTS)}.` },
          { icon: Banknote, title: "Pay on delivery", text: "Or by bank transfer. No card needed to order." },
          { icon: PackageSearch, title: "Track anytime", text: "Follow your order with its number and your email." },
        ].map(({ icon: Icon, title, text }) => (
          <div key={title} className="s-card flex gap-5">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-lime text-black">
              <Icon className="size-6" aria-hidden />
            </span>
            <div>
              <p className="text-lg font-semibold">{title}</p>
              <p className="text-muted">{text}</p>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
