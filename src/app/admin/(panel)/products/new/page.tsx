import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/admin/page-header";
import { ProductForm } from "@/components/product-form";
import { createProduct } from "@/app/actions/admin";

export const metadata = { title: "Add product" };

export default async function NewProduct() {
  await requireAdmin();
  const categories = await db.category.findMany({ orderBy: { name: "asc" } });
  return (
    <div>
      <Link href="/admin/products" className="mb-4 inline-flex items-center gap-2 text-sm text-muted hover:text-white">
        <ArrowLeft className="size-4" aria-hidden /> Products
      </Link>
      <PageHeader title="Add product" subtitle="It goes live as soon as you create it, unless you switch off “Visible in store”." />
      <ProductForm action={createProduct} categories={categories} />
    </div>
  );
}
