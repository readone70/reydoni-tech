"use client";

import { useEffect, useState } from "react";
import { ImagePlus } from "lucide-react";
import { ProductVisual } from "@/components/shop/product-visual";

/** Image picker with a live preview of the file or URL before saving. */
export function ImageField({
  currentUrl,
  categorySlug,
  name,
}: {
  currentUrl: string | null;
  categorySlug?: string | null;
  name: string;
}) {
  const [fileUrl, setFileUrl] = useState<string | null>(null);
  const [typedUrl, setTypedUrl] = useState("");
  const [remove, setRemove] = useState(false);

  useEffect(() => () => {
    if (fileUrl) URL.revokeObjectURL(fileUrl);
  }, [fileUrl]);

  const preview = fileUrl ?? (/^https?:\/\//.test(typedUrl) ? typedUrl : null) ?? (remove ? null : currentUrl);

  return (
    <div className="space-y-3">
      <div className="group s-tile aspect-square">
        <ProductVisual src={preview} alt={name || "Product image"} categorySlug={categorySlug} size="sm" />
        {!preview && (
          <span className="absolute inset-x-0 bottom-3 text-center text-xs font-medium text-neutral-500">
            Category illustration shown until you add a photo
          </span>
        )}
      </div>
      <label className="btn-secondary w-full cursor-pointer">
        <ImagePlus className="size-4" aria-hidden /> {fileUrl ? "Choose a different file" : "Upload image"}
        <input
          name="imageFile"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            setFileUrl(file ? URL.createObjectURL(file) : null);
          }}
        />
      </label>
      <input
        name="imageUrl"
        value={typedUrl}
        onChange={(e) => setTypedUrl(e.target.value)}
        placeholder="…or paste an image URL"
        className="input text-sm"
        aria-label="Image URL"
      />
      {currentUrl && (
        <label className="flex items-center gap-2 text-sm text-muted">
          <input type="checkbox" name="removeImage" value="1" checked={remove} onChange={(e) => setRemove(e.target.checked)} className="accent-lime" />
          Remove current image
        </label>
      )}
      <p className="text-xs text-muted">JPEG, PNG, WebP, GIF or AVIF, up to 4MB. Light or transparent backgrounds look best.</p>
    </div>
  );
}
