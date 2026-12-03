import Link from "next/link";
import { Search } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate, formatMoney } from "@/lib/format";
import { ORDER_STATUSES } from "@/lib/store-config";
import { PageHeader } from "@/components/admin/page-header";
import { PaidBadge, StatusBadge } from "@/components/admin/status-badge";
import type { Prisma } from "@/generated/prisma/client";

export const metadata = { title: "Orders" };

export default async function Orders({ searchParams }: PageProps<"/admin/orders">) {
  await requireAdmin();
  const sp = await searchParams;
  const status = typeof sp.status === "string" ? sp.status : "";
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const where: Prisma.OrderWhereInput = {
    ...(status ? { status } : {}),
    ...(q
      ? {
          OR: [
            { orderNumber: { contains: q.toUpperCase() } },
            { email: { contains: q.toLowerCase() } },
            { customerName: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };
  const [orders, counts] = await Promise.all([
    db.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 200,
      include: { _count: { select: { items: true } } },
    }),
    db.order.groupBy({ by: ["status"], _count: true }),
  ]);
  const total = counts.reduce((n, c) => n + c._count, 0);
  const tab = (s: string) => {
    const params = new URLSearchParams({ ...(s ? { status: s } : {}), ...(q ? { q } : {}) });
    const qs = params.toString();
    return qs ? `/admin/orders?${qs}` : "/admin/orders";
  };

  return (
    <div>
      <PageHeader title="Orders" subtitle={`${total} order${total === 1 ? "" : "s"} in total`} />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Link href={tab("")} className={`s-pill py-1.5 ${!status ? "s-pill-active" : ""}`}>All <span className="opacity-60">{total}</span></Link>
        {ORDER_STATUSES.map((s) => (
          <Link key={s} href={tab(s)} className={`s-pill py-1.5 ${status === s ? "s-pill-active" : ""}`}>
            {s.charAt(0) + s.slice(1).toLowerCase()}{" "}
            <span className="opacity-60">{counts.find((c) => c.status === s)?._count ?? 0}</span>
          </Link>
        ))}
        <form className="relative ml-auto w-full sm:w-72">
          {status && <input type="hidden" name="status" value={status} />}
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-white/40" aria-hidden />
          <input name="q" defaultValue={q} placeholder="Order #, email or name" className="input py-2.5 pl-10 text-sm" aria-label="Search orders" />
        </form>
      </div>

      <div className="a-card overflow-x-auto p-3 md:p-3">
        {orders.length === 0 ? (
          <p className="py-16 text-center text-muted">No orders match.</p>
        ) : (
          <table className="table">
            <thead>
              <tr><th>Order</th><th>Customer</th><th>Items</th><th>Status</th><th>Payment</th><th className="text-right">Total</th></tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td>
                    <Link href={`/admin/orders/${o.id}`} className="font-semibold hover:text-lime">{o.orderNumber}</Link>
                    <div className="text-xs text-muted">{formatDate(o.createdAt)}</div>
                  </td>
                  <td>
                    {o.customerName}
                    <div className="text-xs text-muted">{o.email}</div>
                  </td>
                  <td className="tabular-nums">{o._count.items}</td>
                  <td><StatusBadge status={o.status} /></td>
                  <td>
                    <PaidBadge paid={o.paid} />
                    <div className="mt-1 text-xs text-muted">{o.paymentMethod === "COD" ? "Cash on delivery" : "Bank transfer"}</div>
                  </td>
                  <td className="text-right font-semibold tabular-nums">{formatMoney(o.totalCents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
