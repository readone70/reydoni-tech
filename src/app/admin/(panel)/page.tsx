import Link from "next/link";
import { AlertTriangle, ArrowUpRight, Banknote, Package, PackagePlus, ReceiptText } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate, formatMoney } from "@/lib/format";
import { ORDER_STATUSES } from "@/lib/store-config";
import { PageHeader } from "@/components/admin/page-header";
import { PaidBadge, StatusBadge } from "@/components/admin/status-badge";
import { ProductVisual } from "@/components/shop/product-visual";

export const metadata = { title: "Dashboard" };

export default async function Dashboard() {
  await requireAdmin();
  const [productCount, activeCount, lowStock, orderCounts, revenue, unpaid, recent] = await Promise.all([
    db.product.count(),
    db.product.count({ where: { active: true } }),
    db.product.findMany({
      where: { stock: { lte: 5 }, active: true },
      orderBy: { stock: "asc" },
      take: 6,
      include: { category: { select: { slug: true } } },
    }),
    db.order.groupBy({ by: ["status"], _count: true }),
    db.order.aggregate({ _sum: { totalCents: true }, where: { status: { not: "CANCELLED" } } }),
    db.order.aggregate({ _count: true, _sum: { totalCents: true }, where: { paid: false, status: { not: "CANCELLED" } } }),
    db.order.findMany({ orderBy: { createdAt: "desc" }, take: 6 }),
  ]);
  const countFor = (s: string) => orderCounts.find((c) => c.status === s)?._count ?? 0;
  const totalOrders = orderCounts.reduce((n, c) => n + c._count, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        subtitle="How the store is doing right now."
        actions={
          <Link href="/admin/products/new" className="btn">
            <PackagePlus className="size-4" aria-hidden /> Add product
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-3xl bg-lime p-6 text-black">
          <p className="text-sm font-medium text-black/60">Revenue</p>
          <p className="mt-2 text-3xl font-bold tracking-tight">{formatMoney(revenue._sum.totalCents ?? 0)}</p>
          <p className="mt-1 text-sm text-black/60">All orders except cancelled</p>
        </div>
        <Stat icon={ReceiptText} label="Orders" value={totalOrders} note={`${countFor("PENDING")} waiting to be processed`} href="/admin/orders?status=PENDING" />
        <Stat icon={Banknote} label="Awaiting payment" value={formatMoney(unpaid._sum.totalCents ?? 0)} note={`${unpaid._count} unpaid order${unpaid._count === 1 ? "" : "s"}`} href="/admin/orders" />
        <Stat icon={Package} label="Products live" value={`${activeCount}/${productCount}`} note={`${productCount - activeCount} hidden from the store`} href="/admin/products" />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
        <section className="a-card">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Recent orders</h2>
            <Link href="/admin/orders" className="link text-sm">All orders</Link>
          </div>
          <div className="mb-4 flex flex-wrap gap-2">
            {ORDER_STATUSES.map((s) => (
              <Link key={s} href={`/admin/orders?status=${s}`} className="flex items-center gap-2 rounded-full bg-panel-2 py-1 pl-1 pr-3 text-sm hover:bg-white/10">
                <StatusBadge status={s} />
                <span className="font-semibold tabular-nums">{countFor(s)}</span>
              </Link>
            ))}
          </div>
          {recent.length === 0 ? (
            <p className="py-10 text-center text-muted">No orders yet. They&apos;ll show up here as soon as customers check out.</p>
          ) : (
            <div className="-mx-3 overflow-x-auto">
              <table className="table">
                <thead><tr><th>Order</th><th>Customer</th><th>Status</th><th>Payment</th><th className="text-right">Total</th></tr></thead>
                <tbody>
                  {recent.map((o) => (
                    <tr key={o.id}>
                      <td>
                        <Link href={`/admin/orders/${o.id}`} className="font-semibold hover:text-lime">{o.orderNumber}</Link>
                        <div className="text-xs text-muted">{formatDate(o.createdAt)}</div>
                      </td>
                      <td>{o.customerName}</td>
                      <td><StatusBadge status={o.status} /></td>
                      <td><PaidBadge paid={o.paid} /></td>
                      <td className="text-right font-semibold tabular-nums">{formatMoney(o.totalCents)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="a-card">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold">
            <AlertTriangle className="size-5 text-amber-300" aria-hidden /> Low stock
          </h2>
          {lowStock.length === 0 ? (
            <p className="py-6 text-center text-muted">Everything is well stocked.</p>
          ) : (
            <ul className="space-y-2">
              {lowStock.map((p) => (
                <li key={p.id}>
                  <Link href={`/admin/products/${p.id}`} className="group flex items-center gap-3 rounded-2xl p-2 hover:bg-white/5">
                    <span className="s-tile size-12 shrink-0 rounded-xl">
                      <ProductVisual src={p.imageUrl} alt="" categorySlug={p.category?.slug} size="sm" />
                    </span>
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">{p.name}</span>
                    <span className={`chip ${p.stock === 0 ? "bg-sale/20 text-orange-300" : "bg-amber-400/15 text-amber-300"}`}>
                      {p.stock === 0 ? "Out" : `${p.stock} left`}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
  note,
  href,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: React.ReactNode;
  note: string;
  href: string;
}) {
  return (
    <Link href={href} className="group a-card block transition hover:bg-panel-2">
      <div className="flex items-start justify-between">
        <p className="text-sm font-medium text-muted">{label}</p>
        <span className="flex size-9 items-center justify-center rounded-full bg-white/5 text-white/70 transition group-hover:bg-lime group-hover:text-black">
          <Icon className="size-4" />
        </span>
      </div>
      <p className="mt-2 text-3xl font-bold tracking-tight">{value}</p>
      <p className="mt-1 flex items-center gap-1 text-sm text-muted">
        {note} <ArrowUpRight className="size-3.5 opacity-0 transition group-hover:opacity-100" aria-hidden />
      </p>
    </Link>
  );
}
