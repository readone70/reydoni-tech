import Link from "next/link";
import { redirect } from "next/navigation";
import { Banknote, Landmark, Lock } from "lucide-react";
import { getCartDetails } from "@/lib/cart";
import { formatMoney } from "@/lib/format";
import { PAYMENT_METHODS } from "@/lib/store-config";
import { ActionForm } from "@/components/action-form";
import { ProductVisual } from "@/components/shop/product-visual";
import { placeOrder } from "@/app/actions/checkout";

export const metadata = { title: "Checkout" };

const CONTACT = [
  { name: "customerName", label: "Full name", autoComplete: "name", span: true },
  { name: "email", label: "Email", type: "email", autoComplete: "email" },
  { name: "phone", label: "Phone", type: "tel", autoComplete: "tel" },
];
const ADDRESS = [
  { name: "address", label: "Street address", autoComplete: "street-address", span: true },
  { name: "city", label: "City", autoComplete: "address-level2" },
  { name: "postalCode", label: "Postal code", autoComplete: "postal-code" },
  { name: "country", label: "Country", autoComplete: "country-name", span: true },
];
const PAYMENT_ICONS = { COD: Banknote, BANK_TRANSFER: Landmark } as const;
const PAYMENT_HINTS = {
  COD: "Pay in cash when your order arrives.",
  BANK_TRANSFER: "We ship once your transfer is received.",
} as const;

type Field = { name: string; label: string; type?: string; autoComplete: string; span?: boolean };

function Fields({ fields }: { fields: Field[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {fields.map((f) => (
        <div key={f.name} className={f.span ? "sm:col-span-2" : ""}>
          <label className="label" htmlFor={f.name}>{f.label}</label>
          <input id={f.name} name={f.name} type={f.type ?? "text"} autoComplete={f.autoComplete} required className="input" />
        </div>
      ))}
    </div>
  );
}

export default async function CheckoutPage() {
  const cart = await getCartDetails();
  if (cart.items.length === 0) redirect("/cart");

  return (
    <div className="space-y-10">
      <h1 className="display-xl pt-6">Checkout</h1>
      {cart.hasStockIssue && (
        <p className="alert-error">
          Some items exceed available stock. <Link href="/cart" className="link">Update your cart</Link>.
        </p>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-[1fr_400px]">
        <ActionForm action={placeOrder} className="flex flex-col gap-4">
          <section className="s-card space-y-5">
            <h2 className="text-xl font-semibold">Contact</h2>
            <Fields fields={CONTACT} />
          </section>
          <section className="s-card space-y-5">
            <h2 className="text-xl font-semibold">Delivery address</h2>
            <Fields fields={ADDRESS} />
            <div>
              <label className="label" htmlFor="notes">Delivery notes (optional)</label>
              <textarea id="notes" name="notes" rows={2} className="input" placeholder="Gate code, landmark, best time to call…" />
            </div>
          </section>
          <section className="s-card space-y-5">
            <h2 className="text-xl font-semibold">Payment</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {(Object.keys(PAYMENT_METHODS) as (keyof typeof PAYMENT_METHODS)[]).map((value, i) => {
                const Icon = PAYMENT_ICONS[value];
                return (
                  <label
                    key={value}
                    className="flex cursor-pointer gap-4 rounded-2xl border border-line p-4 transition hover:border-white/40 has-[:checked]:border-lime has-[:checked]:bg-lime/5"
                  >
                    <input type="radio" name="paymentMethod" value={value} defaultChecked={i === 0} className="mt-1 accent-lime" />
                    <span>
                      <span className="flex items-center gap-2 font-semibold"><Icon className="size-5" aria-hidden /> {PAYMENT_METHODS[value]}</span>
                      <span className="mt-1 block text-sm text-muted">{PAYMENT_HINTS[value]}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </section>
          <button className="s-btn w-full py-4 text-lg">
            <Lock className="size-5" aria-hidden /> Place order · {formatMoney(cart.totalCents)}
          </button>
        </ActionForm>

        <aside className="s-card space-y-5 lg:sticky lg:top-24">
          <h2 className="text-xl font-semibold">Order summary</h2>
          <ul className="space-y-4">
            {cart.items.map((i) => (
              <li key={i.product.id} className="flex items-center gap-4">
                <span className="relative s-tile size-16 shrink-0 rounded-xl">
                  <ProductVisual src={i.product.imageUrl} alt="" categorySlug={i.product.category?.slug} size="sm" />
                  <span className="absolute -right-1 -top-1 flex size-6 items-center justify-center rounded-full bg-lime text-xs font-bold text-black">
                    {i.quantity}
                  </span>
                </span>
                <span className="min-w-0 flex-1 truncate">{i.product.name}</span>
                <span className="tabular-nums">{formatMoney(i.lineTotalCents)}</span>
              </li>
            ))}
          </ul>
          <dl className="space-y-2 border-t border-line pt-4">
            <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="tabular-nums">{formatMoney(cart.subtotalCents)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Shipping</dt><dd className="tabular-nums">{cart.shippingCents ? formatMoney(cart.shippingCents) : "Free"}</dd></div>
            <div className="flex justify-between pt-2 text-2xl font-semibold"><dt>Total</dt><dd className="tabular-nums">{formatMoney(cart.totalCents)}</dd></div>
          </dl>
          <Link href="/cart" className="block text-center text-sm text-muted hover:text-white">Edit cart</Link>
        </aside>
      </div>
    </div>
  );
}
