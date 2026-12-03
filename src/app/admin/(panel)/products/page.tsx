import Link from "next/link";
import { Eye, EyeOff, PackagePlus, Search, Star } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/format";
import { PageHeader } from "@/components/admin/page-header";
import { ProductVisual } from "@/components/shop/product-visual";
import { adjustStock, toggleProductActive } from "@/app/actions/admin";
import type { Prisma } from "@/generated/prisma/client";

export const metadata = { title: "Products" };

const VIEWS: Record<string, { label: string; where: Prisma.ProductWhereInput }> = {
  all: { label: "All", where: {} },
  live: { label: "Live", where: { active: true } },
  hidden: { label: "Hidden", where: { active: false } },
  low: { label: "Low stock", where: { stock: { lte: 5 } } },
};

export default async function AdminProducts({ searchParams }: PageProps<"/admin/products">) {
  await requireAdmin();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const view = typeof sp.view === "string" && sp.view in VIEWS ? sp.view : "all";
  const where: Prisma.ProductWhereInput = {
    ...VIEWS[view].where,
    ...(q
      ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { sku: { contains: q, mode: "insensitive" } }, { brand: { contains: q, mode: "insensitive" } }] }
      : {}),
  };
  const [products, total] = await Promise.all([
    db.product.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: { category: true, _count: { select: { orderItems: true } } },
    }),
    db.product.count(),
  ]);

  return (
    <div>
      <PageHeader
        title="Products"
        subtitle={`${total} product${total === 1 ? "" : "s"} in the catalog`}
        actions={<Link href="/admin/products/new" className="btn"><PackagePlus className="size-4" aria-hidden /> Add product</Link>}
      />
      {sp.deleted && <p className="alert-success mb-4">Product deleted.</p>}

      <div className="mb-4 flex flex-wrap items-center gap-2">
        {Object.entries(VIEWS).map(([key, v]) => (
          <Link
            key={key}
            href={key === "all" ? (q ? `/admin/products?q=${encodeURIComponent(q)}` : "/admin/products") : `/admin/products?view=${key}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
            className={`s-pill py-1.5 ${view === key ? "s-pill-active" : ""}`}
          >
            {v.label}
          </Link>
        ))}
        <form className="relative ml-auto w-full sm:w-72">
          {view !== "all" && <input type="hidden" name="view" value={view} />}
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-white/40" aria-hidden />
          <input name="q" defaultValue={q} placeholder="Search name, SKU, brand" className="input py-2.5 pl-10 text-sm" aria-label="Search products" />
        </form>
      </div>

      <div className="a-card overflow-x-auto p-3 md:p-3">
        {products.length === 0 ? (
          <p className="py-16 text-center text-muted">No products found.</p>
        ) : (
          <table className="table">
            <thead>
              <tr><th>Product</th><th>Category</th><th className="text-right">Price</th><th>Stock</th><th>Sales</th><th>Status</th></tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id}>
                  <td>
                    <Link href={`/admin/products/${p.id}`} className="group flex items-center gap-3">
                      <span className={`s-tile size-12 shrink-0 rounded-xl ${p.active ? "" : "opacity-40"}`}>
                        <ProductVisual src={p.imageUrl} alt="" categorySlug={p.category?.slug} size="sm" />
                      </span>
                      <span className="min-w-0">
                        <span className="flex items-center gap-1.5 font-semibold group-hover:text-lime">
                          {p.name}
                          {p.featured && <Star className="size-3.5 fill-lime text-lime" aria-label="Featured" />}
                        </span>
                        <span className="block text-xs text-muted">{p.sku ?? "No SKU"}{p.brand && ` · ${p.brand}`}</span>
                      </span>
                    </Link>
                  </td>
                  <td className="text-white/80">{p.category?.name ?? <span className="text-muted">—</span>}</td>
                  <td className="text-right tabular-nums">
                    {formatMoney(p.priceCents)}
                    {p.compareAtCents && p.compareAtCents > p.priceCents && (
                      <div className="text-xs text-muted line-through">{formatMoney(p.compareAtCents)}</div>
                    )}
                  </td>
                  <td>
                    <form key={p.stock} action={adjustStock} className="flex items-center gap-1.5">
                      <input type="hidden" name="id" value={p.id} />
                      <input
                        name="stock"
                        type="number"
                        min={0}
                        defaultValue={p.stock}
                        aria-label={`Stock for ${p.name}`}
                        className={`input w-20 rounded-full px-3 py-1.5 text-sm tabular-nums ${p.stock === 0 ? "border-sale/60 text-orange-300" : p.stock <= 5 ? "border-amber-400/50" : ""}`}
                      />
                      <button className="btn-secondary px-3 py-1.5 text-xs">Set</button>
                    </form>
                  </td>
                  <td className="tabular-nums text-white/80">{p._count.orderItems}</td>
                  <td>
                    <form action={toggleProductActive}>
                      <input type="hidden" name="id" value={p.id} />
                      <button
                        className={`chip cursor-pointer transition ${p.active ? "bg-lime/15 text-lime hover:bg-lime/25" : "bg-white/10 text-white/60 hover:bg-white/20"}`}
                        title={p.active ? "Click to hide from the store" : "Click to show in the store"}
                      >
                        {p.active ? <Eye className="size-3.5" aria-hidden /> : <EyeOff className="size-3.5" aria-hidden />}
                        {p.active ? "Live" : "Hidden"}
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
