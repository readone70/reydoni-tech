import Link from "next/link";
import { ArrowRight, Banknote, PackageSearch, Truck } from "lucide-react";
import { getCatalog, getCategories } from "@/lib/catalog";
import { formatMoney } from "@/lib/format";
import { FREE_SHIPPING_THRESHOLD_CENTS } from "@/lib/store-config";
import { ProductGrid } from "@/components/shop/product-card";
import { CategoryIcon } from "@/components/shop/product-visual";
import { HeroShowcase } from "@/components/shop/hero-showcase";
import { Fragment, type CSSProperties } from "react";

/** Each word slides up out of its own mask, one after another. Screen readers get the plain sentence. */
function SplitWords({ text }: { text: string }) {
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {text.split(" ").map((word, i) => (
          <Fragment key={i}>
            <span className="word-mask">
              <span className="word-rise" style={{ "--word-i": i } as CSSProperties}>
                {word}
              </span>
            </span>{" "}
          </Fragment>
        ))}
      </span>
    </>
  );
}

export default async function HomePage() {
  const [categories, products] = await Promise.all([
    getCategories(),
    getCatalog({ q: "", category: "", sort: "newest", inStock: false }),
  ]);
  const featured = products.filter((p) => p.featured);
  const newest = products.filter((p) => !p.featured).slice(0, 4);
  const countBySlug = new Map<string, number>();
  for (const p of products) {
    if (p.category) countBySlug.set(p.category.slug, (countBySlug.get(p.category.slug) ?? 0) + 1);
  }

  return (
    <div className="space-y-24">
      {/* Hero: curated gadget photos rotate behind the type */}
      <HeroShowcase>
        {/* Row 1: headline. Row 2: category links with the blurb beside them, bottoms aligned. */}
        <div className="grid flex-1 content-start gap-8 p-7 md:grid-cols-[1.4fr_1fr] md:items-end md:p-12">
          <h1 className="max-w-[11ch] text-[clamp(2.75rem,7vw,6.25rem)] font-medium leading-[0.95] tracking-[-0.035em] md:col-span-2">
            <SplitWords text="Gadgets that pull their weight." />
          </h1>
          <nav aria-label="Popular categories" className="hero-rise space-y-1 [animation-delay:450ms]">
            {categories.slice(0, 3).map((c) => (
              <Link
                key={c.id}
                href={`/shop?category=${c.slug}`}
                className="group flex items-center gap-3 text-[clamp(1.75rem,3.6vw,3rem)] font-medium leading-tight tracking-tight text-white/55 transition hover:text-white"
              >
                <ArrowRight className="size-[0.6em] transition group-hover:translate-x-1" strokeWidth={1.75} aria-hidden />
                {c.name}
              </Link>
            ))}
          </nav>
          <p className="hero-rise max-w-[26ch] text-lg font-medium leading-snug md:pb-2 md:text-xl [animation-delay:600ms]">
            Phones, laptops, audio and wearables we&apos;d use ourselves. Honest prices, fast shipping, and pay on
            delivery.
          </p>
        </div>
      </HeroShowcase>

      {/* Categories */}
      <section>
        <h2 className="reveal mb-6 text-2xl font-semibold tracking-tight">Shop by category ↘</h2>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
          {categories.map((c, i) => {
            return (
              <Link
                key={c.id}
                href={`/shop?category=${c.slug}`}
                style={{ "--reveal-i": i % 6 } as CSSProperties}
                className="reveal group flex aspect-square flex-col justify-between rounded-[28px] bg-panel p-6 transition duration-300 hover:-translate-y-1 hover:bg-lime hover:text-black"
              >
                <CategoryIcon slug={c.slug} strokeWidth={1.25} className="size-12 transition duration-500 ease-[cubic-bezier(.3,1.6,.5,1)] group-hover:-rotate-12 group-hover:scale-110" aria-hidden />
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
          <div className="reveal mb-8 flex items-end justify-between gap-4">
            <h2 className="display-lg">Featured</h2>
            <Link href="/shop" className="s-btn-ghost shrink-0">View all</Link>
          </div>
          <ProductGrid products={featured} />
        </section>
      )}

      {/* New in */}
      {newest.length > 0 && (
        <section>
          <h2 className="reveal mb-8 text-2xl font-semibold tracking-tight">Just landed ↘</h2>
          <ProductGrid products={newest} />
        </section>
      )}

      {/* Promises */}
      <section className="grid gap-4 md:grid-cols-3">
        {[
          { icon: Truck, title: "Free shipping", text: `On every order over ${formatMoney(FREE_SHIPPING_THRESHOLD_CENTS)}.` },
          { icon: Banknote, title: "Pay on delivery", text: "Or by bank transfer. No card needed to order." },
          { icon: PackageSearch, title: "Track anytime", text: "Follow your order with its number and your email." },
        ].map(({ icon: Icon, title, text }, i) => (
          <div key={title} className="reveal s-card flex gap-5" style={{ "--reveal-i": i } as CSSProperties}>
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
