import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, Trash2 } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/admin/page-header";
import { ProductForm } from "@/components/product-form";
import { ConfirmButton } from "@/components/confirm-button";
import { deleteProduct, updateProduct } from "@/app/actions/admin";

export const metadata = { title: "Edit product" };

export default async function EditProduct({ params, searchParams }: PageProps<"/admin/products/[id]">) {
  await requireAdmin();
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const [product, categories, sales] = await Promise.all([
    db.product.findUnique({ where: { id } }),
    db.category.findMany({ orderBy: { name: "asc" } }),
    db.orderItem.aggregate({ where: { productId: id }, _sum: { quantity: true } }),
  ]);
  if (!product) notFound();

  return (
    <div>
      <Link href="/admin/products" className="mb-4 inline-flex items-center gap-2 text-sm text-muted hover:text-white">
        <ArrowLeft className="size-4" aria-hidden /> Products
      </Link>
      <PageHeader
        title={product.name}
        subtitle={`${sales._sum.quantity ?? 0} sold all-time`}
        actions={
          product.active && (
            <Link href={`/products/${product.slug}`} target="_blank" className="btn-secondary">
              <ExternalLink className="size-4" aria-hidden /> View in store
            </Link>
          )
        }
      />
      {sp.created && <p className="alert-success mb-4">Product created. It&apos;s {product.active ? "live in the store" : "hidden from the store"}.</p>}
      <ProductForm action={updateProduct.bind(null, product.id)} categories={categories} product={product} />

      <section className="a-card mt-8 flex flex-wrap items-center justify-between gap-4 border border-sale/20">
        <div>
          <h2 className="font-semibold">Delete product</h2>
          <p className="text-sm text-muted">
            Removes it from the store for good. Past orders keep their item details. To pause sales instead, switch off &ldquo;Visible in store&rdquo;.
          </p>
        </div>
        <form action={deleteProduct}>
          <input type="hidden" name="id" value={product.id} />
          <ConfirmButton message={`Delete "${product.name}" permanently?`}>
            <Trash2 className="size-4" aria-hidden /> Delete
          </ConfirmButton>
        </form>
      </section>
    </div>
  );
}
