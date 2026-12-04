"use server";

import { refresh, updateTag } from "next/cache";
import { draftMode } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { parsePriceToCents } from "@/lib/format";
import { deleteImage, saveImage } from "@/lib/uploads";
import { SITE_CONTENT_ID, SITE_TAG } from "@/lib/site";
import { parseSiteContent, SiteContentSchema, type SiteContent, type SiteSection } from "@/lib/site-content";
import type { ActionState } from "@/lib/action-state";

/*
 * Saving a card writes to the draft only; the live store keeps showing the
 * published content until publishSiteContent() copies the draft over.
 */

const str = (formData: FormData, key: string) => String(formData.get(key) ?? "");
const checked = (formData: FormData, key: string) => formData.get(key) === "on";
const json = (c: SiteContent) => c as unknown as Prisma.InputJsonValue;

/** Turns a zod error into the form's error message + one line per problem. */
function invalid(error: z.ZodError): ActionState {
  const messages = [...new Set(error.issues.map((i) => i.message))];
  return { error: "Please fix the errors below.", fieldErrors: { form: messages } };
}

async function loadContent() {
  const row = await db.siteContent.findUnique({ where: { id: SITE_CONTENT_ID } });
  const published = parseSiteContent(row?.data);
  const draft = row?.draft == null ? null : parseSiteContent(row.draft);
  return { published, draft, working: draft ?? published };
}

const SAVED_MESSAGE = "Saved as a draft. Preview it, then publish when you're happy. The live store hasn't changed yet.";

async function saveSection<K extends SiteSection>(section: K, value: unknown): Promise<{ state: ActionState; saved?: SiteContent[K] }> {
  const parsed = SiteContentSchema.shape[section].safeParse(value);
  if (!parsed.success) return { state: invalid(parsed.error) };
  const { published, working } = await loadContent();
  const next = { ...working, [section]: parsed.data } as SiteContent;
  // Editing everything back to the live version leaves nothing to publish.
  const draft = JSON.stringify(next) === JSON.stringify(published) ? null : json(next);
  await db.siteContent.upsert({
    where: { id: SITE_CONTENT_ID },
    create: { id: SITE_CONTENT_ID, draft: draft ?? undefined },
    update: { draft: draft ?? Prisma.DbNull },
  });
  refresh(); // update the publish bar on the admin page
  return {
    state: { success: draft ? SAVED_MESSAGE : "Saved. This matches the live store, so there is nothing to publish." },
    saved: parsed.data as SiteContent[K],
  };
}

/* ------------------------------ simple sections ----------------------------- */

export async function saveGeneral(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const { state } = await saveSection("general", {
    storeName: str(formData, "storeName"),
    description: str(formData, "description"),
  });
  return state;
}

export async function saveAnnouncement(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const { state } = await saveSection("announcement", {
    enabled: checked(formData, "enabled"),
    text: str(formData, "text"),
    mode: str(formData, "mode") || "cycle",
  });
  return state;
}

export async function saveShipping(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const flatRateCents = parsePriceToCents(str(formData, "flatRate") || "0");
  const freeThresholdCents = parsePriceToCents(str(formData, "freeThreshold") || "0");
  if (flatRateCents === null) return { error: "Shipping rate must look like 9.99" };
  if (freeThresholdCents === null) return { error: "Free-shipping minimum must look like 100.00" };
  const { state } = await saveSection("shipping", {
    flatRateCents,
    freeShippingEnabled: checked(formData, "freeShippingEnabled"),
    freeThresholdCents,
  });
  return state;
}

export async function saveHome(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  // Three card slots; a slot left without a title is hidden on the store.
  const promises = [0, 1, 2]
    .map((i) => ({
      icon: str(formData, `promise-${i}-icon`),
      title: str(formData, `promise-${i}-title`).trim(),
      text: str(formData, `promise-${i}-text`),
    }))
    .filter((p) => p.title);
  const { state } = await saveSection("home", {
    categoriesHeading: str(formData, "categoriesHeading"),
    featuredHeading: str(formData, "featuredHeading"),
    newHeading: str(formData, "newHeading"),
    promises,
  });
  return state;
}

export async function saveFooter(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const { state } = await saveSection("footer", { about: str(formData, "about") });
  return state;
}

/* ----------------------------------- hero ----------------------------------- */

/** Images we stored ourselves (uploads / Blob), as opposed to bundled /hero photos or external links. */
const isOurUpload = (url: string) => url.startsWith("/uploads/") || url.includes(".blob.vercel-storage.com");

export async function saveHero(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const { published, working: before } = await loadContent();
  const uploaded: string[] = [];

  // The editor posts one "slideKey" per slide, in display order; each slide's fields are prefixed with its key.
  const slides = [];
  for (const key of formData.getAll("slideKey").map(String)) {
    const f = (name: string) => `slide-${key}-${name}`;
    const current = str(formData, f("image"));
    const typedUrl = str(formData, f("imageUrl")).trim();
    const file = formData.get(f("imageFile"));

    let image = current;
    if (typedUrl) {
      if (!/^(https?:\/\/|\/)/.test(typedUrl)) return { error: "Image URLs must start with http(s):// or /" };
      image = typedUrl;
    }
    if (file instanceof File && file.size > 0) {
      try {
        image = await saveImage(file, "site");
        uploaded.push(image);
      } catch (e) {
        await Promise.all(uploaded.map(deleteImage));
        return { error: (e as Error).message };
      }
    }

    // Zoom framing was tuned for the original photo, so drop it when the photo changes.
    const keepFraming = image === current;
    const zoom = Number(str(formData, f("zoom")));
    slides.push({
      image,
      label: str(formData, f("label")),
      categorySlug: str(formData, f("category")),
      position: str(formData, f("position")) || "50% 50%",
      flip: checked(formData, f("flip")),
      ...(keepFraming && zoom > 1 ? { zoom, zoomOrigin: str(formData, f("zoomOrigin")) || undefined } : {}),
    });
  }

  const { state, saved } = await saveSection("hero", {
    headline: str(formData, "headline"),
    blurb: str(formData, "blurb"),
    slides,
  });
  if (!saved) {
    await Promise.all(uploaded.map(deleteImage)); // don't keep orphaned uploads
    return state;
  }
  // Remove uploads that neither the draft nor the live store uses any more.
  const inUse = new Set([...saved.slides, ...published.hero.slides].map((s) => s.image));
  await Promise.all(
    before.hero.slides.map((s) => s.image).filter((url) => !inUse.has(url) && isOurUpload(url)).map(deleteImage),
  );
  return state;
}

/* ---------------------------- publish & preview ---------------------------- */

const heroImages = (c: SiteContent) => c.hero.slides.map((s) => s.image);

/** Deletes uploads used by `from` that `keep` no longer uses. */
async function deleteUnused(from: SiteContent, keep: SiteContent) {
  const inUse = new Set(heroImages(keep));
  await Promise.all(heroImages(from).filter((url) => !inUse.has(url) && isOurUpload(url)).map(deleteImage));
}

/** Puts the draft live. */
export async function publishSiteContent() {
  await requireAdmin();
  const { published, draft } = await loadContent();
  if (!draft) redirect("/admin/content");
  await db.siteContent.update({
    where: { id: SITE_CONTENT_ID },
    data: { data: json(draft), draft: Prisma.DbNull, publishedAt: new Date() },
  });
  updateTag(SITE_TAG);
  await deleteUnused(published, draft);
  redirect("/admin/content?published=1");
}

/** Throws the draft away; the form goes back to the live content. */
export async function discardSiteDraft() {
  await requireAdmin();
  const { published, draft } = await loadContent();
  if (draft) {
    await db.siteContent.update({ where: { id: SITE_CONTENT_ID }, data: { draft: Prisma.DbNull } });
    await deleteUnused(draft, published);
  }
  redirect(`/admin/content?discarded=${Date.now()}`);
}

/** Leaves preview: this browser sees the live store again. */
export async function exitPreview(formData: FormData) {
  (await draftMode()).disable();
  redirect(formData.get("to") === "admin" ? "/admin/content" : "/");
}
