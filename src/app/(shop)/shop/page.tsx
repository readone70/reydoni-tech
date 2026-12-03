import Link from "next/link";
import { Search } from "lucide-react";
import { getCatalog, getCategories, SORT_KEYS } from "@/lib/catalog";
import { ProductGrid } from "@/components/shop/product-card";

export const metadata = { title: "Shop all" };

const SORT_LABELS: Record<string, string> = {
  newest: "Newest",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
  name: "Name A–Z",
};

export default async function ShopPage({ searchParams }: PageProps<"/shop">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 100) : "";
  const category = typeof sp.category === "string" ? sp.category : "";
  const sort = typeof sp.sort === "string" && SORT_KEYS.includes(sp.sort) ? sp.sort : "newest";
  const inStock = sp.inStock === "1";

  const [categories, products] = await Promise.all([
    getCategories(),
    getCatalog({ q, category, sort, inStock }),
  ]);
  const current = categories.find((c) => c.slug === category);

  // Build /shop URLs that keep the other filters.
  const href = (patch: Record<string, string>) => {
    const params = new URLSearchParams({ q, category, sort, inStock: inStock ? "1" : "", ...patch });
    for (const [k, v] of [...params]) if (!v || (k === "sort" && v === "newest")) params.delete(k);
    const s = params.toString();
    return s ? `/shop?${s}` : "/shop";
  };

  return (
    <div className="space-y-10">
      <h1 className="display-xl pt-6">{current ? current.name : "Shop all"}</h1>

      <div className="flex flex-wrap gap-2">
        <Link href={href({ category: "" })} className={`s-pill ${!category ? "s-pill-active" : ""}`}>All</Link>
        {categories.map((c) => (
          <Link key={c.id} href={href({ category: c.slug })} className={`s-pill ${category === c.slug ? "s-pill-active" : ""}`}>
            {c.name}
          </Link>
        ))}
      </div>

      <form action="/shop" className="flex flex-wrap items-center gap-3">
        {category && <input type="hidden" name="category" value={category} />}
        <label className="relative min-w-64 flex-1">
          <span className="sr-only">Search products</span>
          <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-white/40" aria-hidden />
          <input name="q" defaultValue={q} placeholder="Search phones, earbuds, chargers…" className="input pl-12!" />
        </label>
        <label>
          <span className="sr-only">Sort by</span>
          <select name="sort" defaultValue={sort} className="input w-auto">
            {SORT_KEYS.map((k) => <option key={k} value={k}>{SORT_LABELS[k] ?? k}</option>)}
          </select>
        </label>
        <label className="s-pill cursor-pointer has-[:checked]:border-lime has-[:checked]:text-lime">
          <input type="checkbox" name="inStock" value="1" defaultChecked={inStock} className="accent-lime" /> In stock
        </label>
        <button className="s-btn">Apply</button>
      </form>

      <div className="flex items-center justify-between text-muted">
        <p>
          {products.length} product{products.length === 1 ? "" : "s"}
          {q && <> for &ldquo;<span className="text-white">{q}</span>&rdquo;</>}
        </p>
        {(q || category || inStock || sort !== "newest") && (
          <Link href="/shop" className="link">Clear filters</Link>
        )}
      </div>

      {products.length === 0 ? (
        <div className="s-card text-center">
          <p className="text-xl font-semibold">Nothing matches those filters.</p>
          <Link href="/shop" className="s-btn mt-6">See everything</Link>
        </div>
      ) : (
        <ProductGrid products={products} />
      )}
    </div>
  );
}
