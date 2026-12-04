import Link from "next/link";
import { ArrowRight, Minus, Plus, ShoppingBag, X } from "lucide-react";
import { getCartDetails } from "@/lib/cart";
import { formatMoney } from "@/lib/format";
import { MAX_QTY_PER_ITEM } from "@/lib/store-config";
import { getPublishedSiteContent } from "@/lib/site";
import { freeShippingThreshold } from "@/lib/site-content";
import { ProductVisual } from "@/components/shop/product-visual";
import { clearCart, removeCartLine, updateCartLine } from "@/app/actions/cart";

export const metadata = { title: "Cart" };

export default async function CartPage({ searchParams }: PageProps<"/cart">) {
  const sp = await searchParams;
  const [cart, { shipping }] = await Promise.all([getCartDetails(), getPublishedSiteContent()]);
  const threshold = freeShippingThreshold(shipping);
  const remainingForFree = threshold === null ? 0 : Math.max(0, threshold - cart.subtotalCents);
  const freeProgress = threshold ? Math.min(100, Math.round((cart.subtotalCents / threshold) * 100)) : 100;

  return (
    <div className="space-y-10">
      <h1 className="display-xl pt-6">Cart</h1>

      {sp.added && <p className="alert-success">Added to your cart.</p>}
      {sp.error === "unavailable" && <p className="alert-error">That product is unavailable or out of stock.</p>}

      {cart.items.length === 0 ? (
        <div className="s-card flex flex-col items-center gap-6 py-16 text-center">
          <ShoppingBag className="size-14 text-muted" strokeWidth={1.25} aria-hidden />
          <p className="text-2xl font-semibold">Your cart is empty.</p>
          <Link href="/shop" className="s-btn">Start shopping <ArrowRight className="size-5" /></Link>
        </div>
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-[1fr_400px]">
          <ul className="space-y-4">
            {cart.items.map(({ product, quantity, lineTotalCents, insufficientStock }) => {
              const max = Math.min(MAX_QTY_PER_ITEM, Math.max(product.stock, 1));
              return (
                <li key={product.id} className="s-card flex gap-5 p-4 md:p-5">
                  <Link href={`/products/${product.slug}`} className="group s-tile size-28 shrink-0 rounded-2xl md:size-36">
                    <ProductVisual src={product.imageUrl} alt={product.name} categorySlug={product.category?.slug} size="sm" />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <Link href={`/products/${product.slug}`} className="text-lg font-semibold hover:underline md:text-xl">
                          {product.name}
                        </Link>
                        <p className="text-muted">{formatMoney(product.priceCents)} each</p>
                        {insufficientStock && (
                          <p className="mt-1 text-sm text-orange-300">Only {product.stock} available. Please lower the quantity.</p>
                        )}
                      </div>
                      <form action={removeCartLine}>
                        <input type="hidden" name="productId" value={product.id} />
                        <button className="rounded-full p-2 text-muted hover:bg-white/10 hover:text-white" aria-label={`Remove ${product.name}`}>
                          <X className="size-5" />
                        </button>
                      </form>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center rounded-full border border-line">
                        <form action={updateCartLine}>
                          <input type="hidden" name="productId" value={product.id} />
                          <input type="hidden" name="quantity" value={quantity - 1} />
                          <button className="p-3 text-white/70 hover:text-white" aria-label="Decrease quantity">
                            <Minus className="size-4" />
                          </button>
                        </form>
                        <span className="w-8 text-center font-semibold tabular-nums" aria-label="Quantity">{quantity}</span>
                        <form action={updateCartLine}>
                          <input type="hidden" name="productId" value={product.id} />
                          <input type="hidden" name="quantity" value={Math.min(quantity + 1, max)} />
                          <button className="p-3 text-white/70 hover:text-white disabled:opacity-30" disabled={quantity >= max} aria-label="Increase quantity">
                            <Plus className="size-4" />
                          </button>
                        </form>
                      </div>
                      <p className="text-xl font-semibold tabular-nums">{formatMoney(lineTotalCents)}</p>
                    </div>
                  </div>
                </li>
              );
            })}
            <li>
              <form action={clearCart}>
                <button className="link text-sm text-muted">Clear cart</button>
              </form>
            </li>
          </ul>

          <aside className="s-card space-y-5 lg:sticky lg:top-24">
            {threshold !== null && <div>
              <p className="text-sm text-white/80">
                {remainingForFree > 0 ? (
                  <>Add <strong className="text-white">{formatMoney(remainingForFree)}</strong> more for free shipping</>
                ) : (
                  <>You&apos;ve unlocked <strong className="text-lime">free shipping</strong></>
                )}
              </p>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-lime" style={{ width: `${freeProgress}%` }} />
              </div>
            </div>}
            <dl className="space-y-2 text-base">
              <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="tabular-nums">{formatMoney(cart.subtotalCents)}</dd></div>
              <div className="flex justify-between">
                <dt className="text-muted">Shipping</dt>
                <dd className="tabular-nums">{cart.shippingCents === 0 ? "Free" : formatMoney(cart.shippingCents)}</dd>
              </div>
              <div className="flex justify-between border-t border-line pt-3 text-2xl font-semibold">
                <dt>Total</dt><dd className="tabular-nums">{formatMoney(cart.totalCents)}</dd>
              </div>
            </dl>
            {cart.hasStockIssue ? (
              <button disabled className="s-btn w-full py-4 text-lg">Fix quantities to check out</button>
            ) : (
              <Link href="/checkout" className="s-btn w-full py-4 text-lg">Checkout <ArrowRight className="size-5" /></Link>
            )}
            <Link href="/shop" className="block text-center text-sm text-muted hover:text-white">Continue shopping</Link>
          </aside>
        </div>
      )}
    </div>
  );
}
