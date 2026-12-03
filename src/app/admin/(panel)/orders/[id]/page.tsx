import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Mail, MapPin, Phone } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate, formatMoney } from "@/lib/format";
import { ORDER_STATUSES, PAYMENT_METHODS, type PaymentMethod } from "@/lib/store-config";
import { PageHeader } from "@/components/admin/page-header";
import { PaidBadge, StatusBadge } from "@/components/admin/status-badge";
import { ConfirmButton } from "@/components/confirm-button";
import { setOrderPaid, updateOrderStatus } from "@/app/actions/admin";

export const metadata = { title: "Order" };

export default async function OrderDetail({ params }: PageProps<"/admin/orders/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const order = await db.order.findUnique({ where: { id }, include: { items: true } });
  if (!order) notFound();
  const cancelled = order.status === "CANCELLED";

  return (
    <div>
      <Link href="/admin/orders" className="mb-4 inline-flex items-center gap-2 text-sm text-muted hover:text-white">
        <ArrowLeft className="size-4" aria-hidden /> All orders
      </Link>
      <PageHeader
        title={order.orderNumber}
        subtitle={`Placed ${formatDate(order.createdAt)}`}
        actions={<><StatusBadge status={order.status} /><PaidBadge paid={order.paid} /></>}
      />

      <div className="grid items-start gap-4 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          <section className="a-card">
            <h2 className="mb-2 text-lg font-semibold">Items</h2>
            <div className="-mx-3 overflow-x-auto">
              <table className="table">
                <thead><tr><th>Product</th><th>SKU</th><th className="text-right">Unit</th><th className="text-right">Qty</th><th className="text-right">Total</th></tr></thead>
                <tbody>
                  {order.items.map((i) => (
                    <tr key={i.id}>
                      <td>{i.productId ? <Link href={`/admin/products/${i.productId}`} className="font-medium hover:text-lime">{i.name}</Link> : i.name}</td>
                      <td className="text-muted">{i.sku ?? "—"}</td>
                      <td className="text-right tabular-nums">{formatMoney(i.unitPriceCents)}</td>
                      <td className="text-right tabular-nums">{i.quantity}</td>
                      <td className="text-right font-semibold tabular-nums">{formatMoney(i.unitPriceCents * i.quantity)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <dl className="ml-auto mt-4 max-w-xs space-y-1.5 border-t border-line pt-4 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="tabular-nums">{formatMoney(order.subtotalCents)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Shipping</dt><dd className="tabular-nums">{order.shippingCents ? formatMoney(order.shippingCents) : "Free"}</dd></div>
              <div className="flex justify-between pt-1 text-xl font-bold"><dt>Total</dt><dd className="tabular-nums">{formatMoney(order.totalCents)}</dd></div>
            </dl>
          </section>

          <section className="a-card">
            <h2 className="mb-3 text-lg font-semibold">Customer</h2>
            <p className="font-semibold">{order.customerName}</p>
            <ul className="mt-3 space-y-2 text-sm text-white/80">
              <li className="flex items-center gap-3"><Mail className="size-4 text-muted" aria-hidden /><a href={`mailto:${order.email}`} className="link">{order.email}</a></li>
              <li className="flex items-center gap-3"><Phone className="size-4 text-muted" aria-hidden /><a href={`tel:${order.phone}`} className="link">{order.phone}</a></li>
              <li className="flex items-start gap-3"><MapPin className="mt-0.5 size-4 text-muted" aria-hidden />{order.address}, {order.city} {order.postalCode}, {order.country}</li>
            </ul>
            {order.notes && (
              <div className="mt-4 rounded-2xl bg-panel-2 p-4 text-sm">
                <p className="mb-1 text-xs font-medium uppercase tracking-wider text-muted">Customer note</p>
                <p className="whitespace-pre-line">{order.notes}</p>
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-8">
          <section className="a-card">
            <h2 className="mb-3 text-lg font-semibold">Fulfilment</h2>
            {cancelled ? (
              <p className="text-sm text-muted">This order was cancelled and its items were returned to stock.</p>
            ) : (
              <form key={order.status} action={updateOrderStatus} className="space-y-3">
                <input type="hidden" name="id" value={order.id} />
                <label className="label" htmlFor="status">Status</label>
                <select id="status" name="status" defaultValue={order.status} className="input">
                  {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
                </select>
                <button className="btn w-full">Update status</button>
                <p className="text-xs text-muted">Choosing Cancelled returns all items to stock and can&apos;t be undone.</p>
              </form>
            )}
          </section>

          <section className="a-card">
            <h2 className="mb-1 text-lg font-semibold">Payment</h2>
            <p className="mb-4 text-sm text-muted">{PAYMENT_METHODS[order.paymentMethod as PaymentMethod] ?? order.paymentMethod}</p>
            <form action={setOrderPaid}>
              <input type="hidden" name="id" value={order.id} />
              <input type="hidden" name="paid" value={order.paid ? "0" : "1"} />
              {order.paid ? (
                <ConfirmButton message="Mark this order as unpaid?" className="btn-secondary w-full">Mark as unpaid</ConfirmButton>
              ) : (
                <button className="btn w-full">Mark as paid · {formatMoney(order.totalCents)}</button>
              )}
            </form>
          </section>
        </aside>
      </div>
    </div>
  );
}
