import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Check } from "lucide-react";
import { db } from "@/lib/db";
import { formatDate, formatMoney } from "@/lib/format";
import { ORDER_STATUSES, PAYMENT_METHODS, type PaymentMethod } from "@/lib/store-config";

export const metadata = { title: "Order" };

const STEPS = ORDER_STATUSES.filter((s) => s !== "CANCELLED");
const STEP_LABELS: Record<string, string> = {
  PENDING: "Received",
  PROCESSING: "Processing",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
};

export default async function OrderPage({ params, searchParams }: PageProps<"/orders/[orderNumber]">) {
  const [{ orderNumber }, sp] = await Promise.all([params, searchParams]);
  const order = await db.order.findUnique({ where: { orderNumber }, include: { items: true } });
  // The access token keeps order details private to whoever placed the order.
  if (!order || typeof sp.t !== "string" || sp.t !== order.accessToken) notFound();

  const cancelled = order.status === "CANCELLED";
  const stepIndex = STEPS.indexOf(order.status as (typeof STEPS)[number]);

  return (
    <div className="mx-auto max-w-4xl space-y-4 pt-6">
      {sp.new ? (
        <div className="rounded-[28px] bg-lime p-8 text-black md:p-12">
          <span className="flex size-14 items-center justify-center rounded-full bg-black text-lime">
            <Check className="size-7" aria-hidden />
          </span>
          <h1 className="display-lg mt-6">Order placed.</h1>
          <p className="mt-4 text-lg">
            Thanks, {order.customerName.split(" ")[0]}! Keep your order number <strong>{order.orderNumber}</strong> to track it.
          </p>
        </div>
      ) : (
        <h1 className="display-lg">Order {order.orderNumber}</h1>
      )}

      <section className="s-card">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-semibold">Status</h2>
          <p className="text-sm text-muted">Placed {formatDate(order.createdAt)}</p>
        </div>
        {cancelled ? (
          <p className="mt-4 text-lg text-orange-300">This order was cancelled.</p>
        ) : (
          <ol className="mt-6 grid grid-cols-4 gap-2">
            {STEPS.map((s, i) => (
              <li key={s} className="space-y-2">
                <div className={`h-2 rounded-full ${i <= stepIndex ? "bg-lime" : "bg-white/10"}`} />
                <p className={`text-sm ${i <= stepIndex ? "text-white" : "text-muted"}`}>{STEP_LABELS[s]}</p>
              </li>
            ))}
          </ol>
        )}
      </section>

      {order.paymentMethod === "BANK_TRANSFER" && !order.paid && !cancelled && (
        <section className="s-card border border-lime/40">
          <h2 className="text-xl font-semibold">Complete your bank transfer</h2>
          <p className="mt-2 text-white/80">
            Transfer <strong className="text-white">{formatMoney(order.totalCents)}</strong> using{" "}
            <strong className="text-lime">{order.orderNumber}</strong> as the payment reference. We ship as soon as it arrives.
          </p>
        </section>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <section className="s-card">
          <h2 className="mb-3 text-xl font-semibold">Delivery</h2>
          <p className="text-white/80">
            {order.customerName}<br />
            {order.address}<br />
            {order.city} {order.postalCode}, {order.country}<br />
            {order.phone}<br />
            {order.email}
          </p>
        </section>
        <section className="s-card">
          <h2 className="mb-3 text-xl font-semibold">Payment</h2>
          <p className="text-white/80">{PAYMENT_METHODS[order.paymentMethod as PaymentMethod] ?? order.paymentMethod}</p>
          <p className={`mt-1 font-semibold ${order.paid ? "text-lime" : "text-white/60"}`}>{order.paid ? "Paid" : "Not paid yet"}</p>
        </section>
      </div>

      <section className="s-card">
        <h2 className="mb-4 text-xl font-semibold">Items</h2>
        <ul className="divide-y divide-line">
          {order.items.map((i) => (
            <li key={i.id} className="flex justify-between gap-4 py-3">
              <span>
                {i.name} <span className="text-muted">× {i.quantity}</span>
              </span>
              <span className="tabular-nums">{formatMoney(i.unitPriceCents * i.quantity)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-2 border-t border-line pt-4">
          <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="tabular-nums">{formatMoney(order.subtotalCents)}</dd></div>
          <div className="flex justify-between"><dt className="text-muted">Shipping</dt><dd className="tabular-nums">{order.shippingCents ? formatMoney(order.shippingCents) : "Free"}</dd></div>
          <div className="flex justify-between pt-2 text-2xl font-semibold"><dt>Total</dt><dd className="tabular-nums">{formatMoney(order.totalCents)}</dd></div>
        </dl>
      </section>

      <Link href="/shop" className="s-btn">Keep shopping <ArrowRight className="size-5" /></Link>
    </div>
  );
}
