import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "./db";
import { cachedUnlessPreview } from "./preview";
import { parseSiteContent, SITE_SECTION_LABELS, type SiteContent, type SiteSection } from "./site-content";

export const SITE_TAG = "site";
export const SITE_CONTENT_ID = "main";

async function readSiteContent(preview: boolean) {
  const row = await db.siteContent.findUnique({ where: { id: SITE_CONTENT_ID } });
  return parseSiteContent(preview ? (row?.draft ?? row?.data) : row?.data);
}

async function cachedPublishedSiteContent() {
  "use cache";
  cacheLife("days");
  cacheTag(SITE_TAG);
  return readSiteContent(false);
}

/**
 * Storefront content. Visitors get the published version, cached until an admin
 * publishes (updateTag(SITE_TAG)). In preview (Draft Mode, turned on from the admin)
 * this reads the database on every request and returns the unpublished draft instead.
 */
export const getSiteContent = cachedUnlessPreview(cachedPublishedSiteContent, () => readSiteContent(true));

/** Always the live version, even in preview. Use wherever money is charged (checkout). */
export const getPublishedSiteContent = cachedUnlessPreview(cachedPublishedSiteContent, () => readSiteContent(false));

/** For the admin: live read of the published and draft versions, uncached. */
export async function loadSiteContentForAdmin() {
  const row = await db.siteContent.findUnique({ where: { id: SITE_CONTENT_ID } });
  const published = parseSiteContent(row?.data);
  const draft = row?.draft == null ? null : parseSiteContent(row.draft);
  const changed = draft
    ? (Object.keys(SITE_SECTION_LABELS) as SiteSection[]).filter(
        (k) => JSON.stringify(draft[k]) !== JSON.stringify(published[k]),
      )
    : [];
  return {
    published,
    /** What the admin form edits: the draft if there is one, else the live content. */
    working: draft ?? published,
    hasDraft: draft !== null,
    changed,
    publishedAt: row?.publishedAt ?? null,
    draftSavedAt: draft ? row!.updatedAt : null,
  };
}

export type { SiteContent };
