import Link from "next/link";
import { ViewTransition } from "react";
import { notFound } from "next/navigation";
import { Banknote, PackageSearch, ShoppingBag, Truck, Zap } from "lucide-react";
import { getCatalog, getPrerenderSlugs, getProductBySlug } from "@/lib/catalog";
import { formatMoney } from "@/lib/format";
import { MAX_QTY_PER_ITEM } from "@/lib/store-config";
import { getSiteContent } from "@/lib/site";
import { freeShippingThreshold } from "@/lib/site-content";
import { ProductVisual } from "@/components/shop/product-visual";
import { ProductBadge, ProductGrid, productTransitionName } from "@/components/shop/product-card";
import { addToCart } from "@/app/actions/cart";

// Prerender product pages at build time. Products added later are generated on
// their first visit and then served from cache like the rest.
export async function generateStaticParams() {
  const slugs = await getPrerenderSlugs();
  // Cache Components needs at least one entry; an empty store gets a placeholder.
  return slugs.length > 0 ? slugs.map((slug) => ({ slug })) : [{ slug: "__placeholder__" }];
}

export default async function ProductPage({ params }: PageProps<"/products/[slug]">) {
  const { slug } = await params;
  const [product, { shipping }] = await Promise.all([getProductBySlug(slug), getSiteContent()]);
  const freeFrom = freeShippingThreshold(shipping);
  if (!product) notFound();

  const related = product.category
    ? (await getCatalog({ q: "", category: product.category.slug, sort: "newest", inStock: false }))
        .filter((p) => p.id !== product.id)
        .slice(0, 4)
    : [];

  const maxQty = Math.min(product.stock, MAX_QTY_PER_ITEM);
  const onSale = product.compareAtCents && product.compareAtCents > product.priceCents;
  const inStock = product.stock > 0;

  return (
    <div className="space-y-24">
      <div className="space-y-4">
      <nav className="flex gap-2 pt-2 text-sm text-muted" aria-label="Breadcrumb">
        <Link href="/shop" className="hover:text-white">Shop</Link>
        {product.category && (
          <>
            <span>/</span>
            <Link href={`/shop?category=${product.category.slug}`} className="hover:text-white">
              {product.category.name}
            </Link>
          </>
        )}
      </nav>

      <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        {/* Image */}
        <ViewTransition name={productTransitionName(product.slug)} share="morph" default="none">
          <div className="group s-tile aspect-square lg:sticky lg:top-24 lg:aspect-auto lg:h-[calc(100vh-8rem)]">
            <ProductVisual src={product.imageUrl} alt={product.name} categorySlug={product.category?.slug} size="lg" />
            <div className="absolute left-5 top-5">
              <ProductBadge product={product} />
            </div>
          </div>
        </ViewTransition>

        {/* Details */}
        <div className="stagger-rise flex flex-col gap-4">
          <div className="s-card">
            {product.brand && <p className="text-sm font-medium uppercase tracking-widest text-muted">{product.brand}</p>}
            <h1 className="mt-2 text-4xl font-bold leading-[1.05] tracking-tight md:text-5xl">{product.name}</h1>
            <p className="mt-6 flex items-baseline gap-3 text-3xl font-medium">
              {formatMoney(product.priceCents)}
              {onSale && <s className="text-xl text-muted">{formatMoney(product.compareAtCents!)}</s>}
            </p>
          </div>

          <div className="s-card space-y-3 text-base">
            <p className="flex items-center gap-3 font-semibold">
              <span className={`size-2.5 rounded-full ${inStock ? "bg-lime" : "bg-sale"}`} aria-hidden />
              {inStock ? (product.stock <= 5 ? `Only ${product.stock} left in stock` : "In stock, ready to ship") : "Out of stock"}
            </p>
            <p className="flex items-center gap-3 text-white/80">
              <Truck className="size-5 text-muted" aria-hidden />
              {freeFrom === null ? `Shipping ${formatMoney(shipping.flatRateCents)}` : freeFrom === 0 ? "Free shipping" : `Free shipping over ${formatMoney(freeFrom)}`}
            </p>
            <p className="flex items-center gap-3 text-white/80">
              <Banknote className="size-5 text-muted" aria-hidden /> Pay on delivery or by bank transfer
            </p>
            <p className="flex items-center gap-3 text-white/80">
              <PackageSearch className="size-5 text-muted" aria-hidden /> Track your order online
            </p>
          </div>

          {inStock ? (
            <form action={addToCart} className="s-card space-y-4">
              <input type="hidden" name="productId" value={product.id} />
              <div className="flex items-center justify-between gap-4">
                <label htmlFor="quantity" className="font-semibold">Quantity</label>
                <select id="quantity" name="quantity" className="input w-28" defaultValue="1">
                  {Array.from({ length: maxQty }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </div>
              <button className="s-btn w-full py-4 text-lg">
                <ShoppingBag className="size-5" aria-hidden /> Add to cart
              </button>
              <button name="buyNow" value="1" className="s-btn-ghost w-full py-4 text-lg">
                <Zap className="size-5" aria-hidden /> Buy now
              </button>
            </form>
          ) : (
            <div className="s-card">
              <button disabled className="s-btn w-full py-4 text-lg">Sold out</button>
              <p className="mt-3 text-center text-sm text-muted">Check back soon. We restock popular items quickly.</p>
            </div>
          )}

          {product.description && (
            <div className="s-card">
              <p className="s-eyebrow mb-3">About this product</p>
              <p className="whitespace-pre-line text-lg leading-relaxed text-white/80">{product.description}</p>
              {product.sku && <p className="mt-6 text-sm text-muted">SKU {product.sku}</p>}
            </div>
          )}
        </div>
      </div>
      </div>

      {related.length > 0 && (
        <section>
          <h2 className="mb-8 text-2xl font-semibold tracking-tight">Goes great with ↘</h2>
          <ProductGrid products={related} />
        </section>
      )}
    </div>
  );
}
