import Link from "next/link";
import { ExternalLink, Plus, Trash2 } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { ActionForm } from "@/components/action-form";
import { ConfirmButton } from "@/components/confirm-button";
import { PageHeader } from "@/components/admin/page-header";
import { CategoryIcon } from "@/components/shop/product-visual";
import { createCategory, deleteCategory, renameCategory } from "@/app/actions/admin";

export const metadata = { title: "Categories" };

export default async function Categories() {
  await requireAdmin();
  const categories = await db.category.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { products: true } } },
  });
  return (
    <div className="max-w-3xl">
      <PageHeader title="Categories" subtitle="Shown as filters and tiles in the store." />

      <ActionForm action={createCategory} className="a-card mb-4 flex flex-wrap items-center gap-3">
        <input name="name" placeholder="New category name" required className="input min-w-0 flex-1" aria-label="New category name" />
        <button className="btn"><Plus className="size-4" aria-hidden /> Add category</button>
      </ActionForm>

      <ul className="space-y-2">
        {categories.map((c) => (
          <li key={c.id} className="a-card flex flex-wrap items-center gap-4 p-3 md:p-3">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-panel-2">
              <CategoryIcon slug={c.slug} strokeWidth={1.5} className="size-6" aria-hidden />
            </span>
            <form action={renameCategory} className="flex min-w-0 flex-1 items-center gap-2">
              <input type="hidden" name="id" value={c.id} />
              <input name="name" defaultValue={c.name} className="input min-w-0 py-2" aria-label={`Rename ${c.name}`} />
              <button className="btn-secondary shrink-0 px-4 py-2">Rename</button>
            </form>
            <Link href={`/shop?category=${c.slug}`} target="_blank" className="flex items-center gap-1.5 text-sm text-muted hover:text-white">
              {c._count.products} product{c._count.products === 1 ? "" : "s"} <ExternalLink className="size-3.5" aria-hidden />
            </Link>
            <form action={deleteCategory}>
              <input type="hidden" name="id" value={c.id} />
              <ConfirmButton
                message={`Delete "${c.name}"? Its ${c._count.products} product(s) become uncategorised.`}
                className="btn-icon hover:bg-sale/20 hover:text-orange-300"
              >
                <Trash2 className="size-4" aria-hidden />
                <span className="sr-only">Delete {c.name}</span>
              </ConfirmButton>
            </form>
          </li>
        ))}
      </ul>
      {categories.length === 0 && <p className="py-10 text-center text-muted">No categories yet.</p>}
    </div>
  );
}
