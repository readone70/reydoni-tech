"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Plus, Trash2 } from "lucide-react";
import { FOCUS_OPTIONS, type SiteSlide } from "@/lib/site-content";

type Row = SiteSlide & { key: string; previewUrl: string | null; typedUrl: string; fileBytes: number };

/** Vercel caps a request at 4.5MB, and all new photos go up in one save. */
const MAX_BATCH_BYTES = 4 * 1024 * 1024;


/**
 * Hero slides as an editable, reorderable list. Each slide posts its fields
 * prefixed with a key, and one "slideKey" per slide in display order
 * (read by saveHero in src/app/actions/site.ts).
 */
export function HeroSlidesEditor({
  slides,
  categories,
}: {
  slides: SiteSlide[];
  categories: { slug: string; name: string }[];
}) {
  // Keys must match between the server render and hydration, so they come from the
  // index (existing slides) and a counter (slides added here), never the clock.
  const [rows, setRows] = useState<Row[]>(() =>
    slides.map((s, i) => ({ ...s, key: `s${i}`, previewUrl: null, typedUrl: "", fileBytes: 0 })),
  );
  const added = useRef(0);
  const previews = useRef(new Set<string>());
  useEffect(() => {
    const urls = previews.current;
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, []);

  const update = (key: string, patch: Partial<Row>) =>
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const move = (i: number, by: number) =>
    setRows((rs) => {
      const next = [...rs];
      const [row] = next.splice(i, 1);
      next.splice(i + by, 0, row);
      return next;
    });

  return (
    <div className="space-y-3">
      {rows.map((row, i) => {
        const f = (name: string) => `slide-${row.key}-${name}`;
        const preview = row.previewUrl ?? (/^(https?:\/\/|\/)/.test(row.typedUrl) ? row.typedUrl : null) ?? (row.image || null);
        return (
          <div key={row.key} className="grid gap-4 rounded-2xl bg-panel-2 p-4 sm:grid-cols-[180px_1fr]">
            <input type="hidden" name="slideKey" value={row.key} />
            <input type="hidden" name={f("image")} value={row.image} />
            {row.zoom && <input type="hidden" name={f("zoom")} value={row.zoom} />}
            {row.zoomOrigin && <input type="hidden" name={f("zoomOrigin")} value={row.zoomOrigin} />}

            <div className="space-y-2">
              <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-black/40">
                {preview ? (
                  <img
                    src={preview}
                    alt=""
                    className={`size-full object-cover ${row.flip ? "-scale-x-100" : ""}`}
                    style={{ objectPosition: row.position }}
                  />
                ) : (
                  <span className="absolute inset-0 flex items-center justify-center p-3 text-center text-xs text-muted">
                    Add a photo
                  </span>
                )}
              </div>
              <label className="btn-secondary w-full cursor-pointer px-3 py-2 text-sm">
                <ImagePlus className="size-4" aria-hidden /> {preview ? "Replace photo" : "Upload photo"}
                <input
                  name={f("imageFile")}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    const url = file ? URL.createObjectURL(file) : null;
                    if (url) previews.current.add(url);
                    update(row.key, { previewUrl: url, fileBytes: file?.size ?? 0 });
                  }}
                />
              </label>
              <input
                name={f("imageUrl")}
                value={row.typedUrl}
                onChange={(e) => update(row.key, { typedUrl: e.target.value })}
                placeholder="…or paste an image URL"
                className="input py-2 text-sm"
                aria-label={`Slide ${i + 1} image URL`}
              />
            </div>

            <div className="grid content-start gap-3 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor={f("label")}>Label</label>
                <input
                  id={f("label")}
                  name={f("label")}
                  value={row.label}
                  onChange={(e) => update(row.key, { label: e.target.value })}
                  maxLength={40}
                  required
                  className="input"
                  placeholder="e.g. Earbuds"
                />
              </div>
              <div>
                <label className="label" htmlFor={f("category")}>Button links to</label>
                <select
                  id={f("category")}
                  name={f("category")}
                  value={row.categorySlug}
                  onChange={(e) => update(row.key, { categorySlug: e.target.value })}
                  className="input"
                >
                  <option value="">Whole shop</option>
                  {categories.map((c) => (
                    <option key={c.slug} value={c.slug}>{c.name}</option>
                  ))}
                  {row.categorySlug && !categories.some((c) => c.slug === row.categorySlug) && (
                    <option value={row.categorySlug}>{row.categorySlug} (deleted)</option>
                  )}
                </select>
              </div>
              <div>
                <label className="label" htmlFor={f("position")}>Keep in frame</label>
                <select
                  id={f("position")}
                  name={f("position")}
                  value={row.position}
                  onChange={(e) => update(row.key, { position: e.target.value })}
                  className="input"
                >
                  {Object.entries(FOCUS_OPTIONS).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                  {!(row.position in FOCUS_OPTIONS) && <option value={row.position}>Custom ({row.position})</option>}
                </select>
              </div>
              <label className="mt-7 flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  name={f("flip")}
                  checked={row.flip}
                  onChange={(e) => update(row.key, { flip: e.target.checked })}
                  className="accent-lime"
                />
                Mirror photo
              </label>
              <div className="flex gap-2 sm:col-span-2">
                <button type="button" className="btn-icon" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move slide ${i + 1} up`}>
                  <ArrowUp className="size-4" />
                </button>
                <button type="button" className="btn-icon" onClick={() => move(i, 1)} disabled={i === rows.length - 1} aria-label={`Move slide ${i + 1} down`}>
                  <ArrowDown className="size-4" />
                </button>
                <button
                  type="button"
                  className="btn-icon ml-auto hover:bg-sale/20 hover:text-orange-300"
                  onClick={() => setRows((rs) => rs.filter((r) => r.key !== row.key))}
                  aria-label={`Remove slide ${i + 1}`}
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            </div>
          </div>
        );
      })}

      {rows.reduce((n, r) => n + r.fileBytes, 0) > MAX_BATCH_BYTES && (
        <p role="alert" className="alert-error">
          The new photos add up to more than 4MB, which is too much for one save. Save one or two, then add the rest.
        </p>
      )}
      {rows.length === 0 && (
        <p className="rounded-2xl bg-panel-2 p-4 text-sm text-muted">No slides: the hero shows a plain colour background.</p>
      )}
      {rows.length < 8 && (
        <button
          type="button"
          className="btn-secondary"
          onClick={() =>
            setRows((rs) => [...rs, { key: `n${added.current++}`, image: "", label: "", categorySlug: "", position: "50% 50%", flip: false, previewUrl: null, typedUrl: "", fileBytes: 0 }])
          }
        >
          <Plus className="size-4" aria-hidden /> Add slide
        </button>
      )}
      <p className="text-xs text-muted">
        Wide photos (at least 1600px across) with the gadget off to one side work best: the headline sits on the left.
        JPEG, PNG, WebP, GIF or AVIF, up to 4MB each.
      </p>
    </div>
  );
}
