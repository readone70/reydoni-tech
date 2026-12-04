import Link from "next/link";
import { ViewTransition, type CSSProperties } from "react";
import { ArrowRight } from "lucide-react";
import { formatMoney } from "@/lib/format";
import { ProductVisual } from "./product-visual";

export type CardProduct = {
  id: string;
  name: string;
  slug: string;
  brand: string;
  priceCents: number;
  compareAtCents: number | null;
  stock: number;
  imageUrl: string | null;
  category: { name: string; slug: string } | null;
};

export function ProductBadge({ product }: { product: CardProduct }) {
  if (product.stock <= 0) return <span className="s-badge bg-neutral-500">sold out</span>;
  if (product.compareAtCents && product.compareAtCents > product.priceCents) {
    return <span className="s-badge bg-sale">save {formatMoney(product.compareAtCents - product.priceCents)}</span>;
  }
  if (product.stock <= 5) return <span className="s-badge bg-fresh">only {product.stock} left</span>;
  return null;
}

/** View-transition name shared by a product's card tile and its product page image. */
export function productTransitionName(slug: string) {
  return `product-${slug}`;
}

export function ProductCard({ product }: { product: CardProduct }) {
  const onSale = product.compareAtCents && product.compareAtCents > product.priceCents;
  return (
    <Link href={`/products/${product.slug}`} prefetch className="group block">
      {/* Same name as the product page image, so the tile morphs into it on navigation. */}
      <ViewTransition name={productTransitionName(product.slug)} share="morph" default="none">
        <div className="s-tile aspect-[4/5]">
          <ProductVisual src={product.imageUrl} alt={product.name} categorySlug={product.category?.slug} />
          <div className="absolute left-4 top-4">
            <ProductBadge product={product} />
          </div>
        </div>
      </ViewTransition>
      <div className="mt-4 flex items-start gap-3 px-1">
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-lg font-semibold leading-tight">{product.name}</h3>
          <p className="mt-1 text-base">
            {formatMoney(product.priceCents)}
            {onSale && <s className="ml-2 text-muted">{formatMoney(product.compareAtCents!)}</s>}
          </p>
        </div>
        <span className="s-btn-round" aria-hidden>
          <ArrowRight className="size-5 transition duration-300 group-hover:-rotate-45" />
        </span>
      </div>
    </Link>
  );
}

export function ProductGrid({ products }: { products: CardProduct[] }) {
  return (
    <ul className="grid grid-cols-1 gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {products.map((p, i) => (
        <li key={p.id} className="reveal" style={{ "--reveal-i": i % 4 } as CSSProperties}>
          <ProductCard product={p} />
        </li>
      ))}
    </ul>
  );
}
