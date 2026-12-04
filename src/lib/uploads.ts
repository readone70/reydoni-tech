import "server-only";
import { randomBytes } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { del, put } from "@vercel/blob";

/**
 * Product image storage.
 * - On Vercel (or whenever a Blob store is configured): Vercel Blob.
 * - Local dev without a Blob token: files in ./uploads, served by /uploads/[file].
 */
export const UPLOAD_DIR = path.join(process.cwd(), "uploads");
const LOCAL_URL_PREFIX = "/uploads/";
const BLOB_HOST_SUFFIX = ".blob.vercel-storage.com";

const ALLOWED: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/avif": ".avif",
};
// Vercel rejects function request bodies over 4.5MB, so keep files below that.
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

function blobConfigured() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID || process.env.VERCEL);
}

/** Saves an uploaded image and returns its public URL. */
export async function saveImage(file: File, folder = "products"): Promise<string> {
  const ext = ALLOWED[file.type];
  if (!ext) throw new Error("Image must be JPEG, PNG, WebP, GIF or AVIF.");
  if (file.size > MAX_UPLOAD_BYTES) throw new Error("Image must be 4MB or smaller.");
  const name = `${Date.now()}-${randomBytes(6).toString("hex")}${ext}`;

  if (blobConfigured()) {
    const blob = await put(`${folder}/${name}`, file, {
      access: "public",
      contentType: file.type,
      cacheControlMaxAge: 60 * 60 * 24 * 365, // names are unique, so cache for a year
    });
    return blob.url;
  }

  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(UPLOAD_DIR, name), Buffer.from(await file.arrayBuffer()));
  return LOCAL_URL_PREFIX + name;
}

/** Deletes an image we stored. External image URLs are left alone. */
export async function deleteImage(url: string | null | undefined) {
  if (!url) return;
  try {
    if (url.startsWith(LOCAL_URL_PREFIX)) {
      await unlink(path.join(UPLOAD_DIR, path.basename(url)));
    } else if (new URL(url).hostname.endsWith(BLOB_HOST_SUFFIX) && blobConfigured()) {
      await del(url);
    }
  } catch (e) {
    // A missing file shouldn't block saving or deleting the product.
    console.warn("Could not delete image", url, e);
  }
}
