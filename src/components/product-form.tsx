import { Save } from "lucide-react";
import type { Category, Product } from "@/generated/prisma/client";
import { centsToInput } from "@/lib/format";
import type { ActionState } from "@/lib/action-state";
import { ActionForm } from "./action-form";
import { ImageField } from "./admin/image-field";
import { Toggle } from "./admin/toggle";

/** Shared create/edit form, laid out as cards: details on the left, image + visibility on the right. */
export function ProductForm({
  action,
  categories,
  product,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  categories: Category[];
  product?: Product;
}) {
  const categorySlug = categories.find((c) => c.id === product?.categoryId)?.slug;
  return (
    <ActionForm action={action} className="grid items-start gap-4 lg:grid-cols-[1fr_320px]">
      <div className="flex flex-col gap-4">
        <section className="a-card space-y-4">
          <h2 className="text-lg font-semibold">Details</h2>
          <div>
            <label className="label" htmlFor="name">Name *</label>
            <input id="name" name="name" required defaultValue={product?.name} className="input" placeholder="e.g. Nova X1 Smartphone" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="brand">Brand</label>
              <input id="brand" name="brand" defaultValue={product?.brand} className="input" />
            </div>
            <div>
              <label className="label" htmlFor="categoryId">Category</label>
              <select id="categoryId" name="categoryId" defaultValue={product?.categoryId ?? ""} className="input">
                <option value="">None</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="sku">SKU</label>
              <input id="sku" name="sku" defaultValue={product?.sku ?? ""} className="input" />
            </div>
            <div>
              <label className="label" htmlFor="slug">URL slug</label>
              <input id="slug" name="slug" defaultValue={product?.slug} placeholder="Generated from the name" className="input" />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="description">Description</label>
            <textarea id="description" name="description" rows={7} defaultValue={product?.description} className="input" placeholder="Key specs and what's in the box." />
          </div>
        </section>

        <section className="a-card space-y-4">
          <h2 className="text-lg font-semibold">Pricing &amp; inventory</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="label" htmlFor="price">Price (USD) *</label>
              <input id="price" name="price" required inputMode="decimal" placeholder="199.99" defaultValue={centsToInput(product?.priceCents)} className="input" />
            </div>
            <div>
              <label className="label" htmlFor="compareAt">Compare-at price</label>
              <input id="compareAt" name="compareAt" inputMode="decimal" placeholder="Shows as a sale" defaultValue={centsToInput(product?.compareAtCents)} className="input" />
            </div>
            <div>
              <label className="label" htmlFor="stock">Stock *</label>
              <input id="stock" name="stock" type="number" min={0} step={1} required defaultValue={product?.stock ?? 0} className="input" />
            </div>
          </div>
        </section>
      </div>

      <div className="flex flex-col gap-4">
        <section className="a-card">
          <h2 className="mb-4 text-lg font-semibold">Image</h2>
          <ImageField key={product?.imageUrl ?? "none"} currentUrl={product?.imageUrl ?? null} categorySlug={categorySlug} name={product?.name ?? ""} />
        </section>
        <section className="a-card space-y-4">
          <h2 className="text-lg font-semibold">Visibility</h2>
          <Toggle name="active" label="Visible in store" hint="Hidden products can't be found or bought." defaultChecked={product?.active ?? true} />
          <Toggle name="featured" label="Featured" hint="Shown first and on the home page." defaultChecked={product?.featured ?? false} />
        </section>
        <button className="s-btn w-full">
          <Save className="size-5" aria-hidden /> {product ? "Save changes" : "Create product"}
        </button>
      </div>
    </ActionForm>
  );
}
