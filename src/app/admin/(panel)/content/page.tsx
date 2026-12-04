import Link from "next/link";
import { CircleCheck, ExternalLink, Eye, PencilLine, Save, Undo2 } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { loadSiteContentForAdmin } from "@/lib/site";
import { PROMISE_ICONS, SITE_SECTION_LABELS } from "@/lib/site-content";
import { centsToInput, formatDate } from "@/lib/format";
import { ActionForm } from "@/components/action-form";
import { ConfirmButton } from "@/components/confirm-button";
import { PublishDialog } from "@/components/admin/publish-dialog";
import { PageHeader } from "@/components/admin/page-header";
import { Toggle } from "@/components/admin/toggle";
import { HeroSlidesEditor } from "@/components/admin/hero-slides-editor";
import { discardSiteDraft, saveAnnouncement, saveFooter, saveGeneral, saveHero, saveHome, saveShipping } from "@/app/actions/site";

export const metadata = { title: "Site content" };

const SECTIONS = Object.entries(SITE_SECTION_LABELS).map(([id, label]) => ({ id, label }));

const TOKENS_HINT = (
  <>
    You can write <code className="text-white">{"{free_shipping}"}</code>, <code className="text-white">{"{shipping_rate}"}</code> or{" "}
    <code className="text-white">{"{store_name}"}</code> and the store fills in the current value.
  </>
);

function Section({ id, title, subtitle, children }: { id: string; title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="a-card scroll-mt-24 space-y-4">
      <div>
        <h2 className="text-lg font-semibold">{title}</h2>
        {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
      </div>
      {children}
    </section>
  );
}

function SaveButton({ label = "Save draft" }: { label?: string }) {
  return (
    <div className="flex justify-end">
      <button className="btn-secondary">
        <Save className="size-4" aria-hidden /> {label}
      </button>
    </div>
  );
}

/** Draft status with Preview / Discard / Publish, kept in view while editing. */
function PublishBar({ site }: { site: Awaited<ReturnType<typeof loadSiteContentForAdmin>> }) {
  if (!site.hasDraft) {
    return (
      <div className="a-card flex flex-wrap items-center gap-3 p-4 md:p-4">
        <CircleCheck className="size-5 shrink-0 text-lime" aria-hidden />
        <p className="min-w-0 flex-1 text-sm">
          <span className="font-semibold">Your store is up to date.</span>{" "}
          <span className="text-muted">
            Edits you save are kept as a draft until you publish them
            {site.publishedAt ? ` · Last published ${formatDate(site.publishedAt)}` : ""}.
          </span>
        </p>
      </div>
    );
  }
  const changed = site.changed.map((k) => SITE_SECTION_LABELS[k]);
  return (
    <div className="a-card flex flex-wrap items-center gap-3 border border-amber-400/40 p-4 md:p-4">
      <PencilLine className="size-5 shrink-0 text-amber-300" aria-hidden />
      <div className="min-w-0 flex-1 text-sm">
        <p className="font-semibold">Unpublished changes</p>
        <p className="text-muted">
          {changed.length > 0 ? `${changed.join(", ")} · ` : ""}
          Saved {site.draftSavedAt ? formatDate(site.draftSavedAt) : ""}. Visitors still see the live version.
        </p>
      </div>
      <a href="/admin/preview" target="_blank" className="btn-secondary">
        <Eye className="size-4" aria-hidden /> Preview
      </a>
      <form action={discardSiteDraft}>
        <ConfirmButton
          message="Discard all unpublished changes? The form goes back to what's live on your store. This can't be undone."
          className="btn-secondary"
        >
          <Undo2 className="size-4" aria-hidden /> Discard
        </ConfirmButton>
      </form>
      <PublishDialog changed={changed} />
    </div>
  );
}

export default async function SiteContentPage({ searchParams }: PageProps<"/admin/content">) {
  await requireAdmin();
  // Read live (not the storefront cache) so the form always shows what was last saved.
  const [site, categories, sp] = await Promise.all([
    loadSiteContentForAdmin(),
    db.category.findMany({ orderBy: { name: "asc" }, select: { slug: true, name: true } }),
    searchParams,
  ]);
  const c = site.working;
  // A discard redirects with a fresh value here, which remounts every card's form so it
  // shows the live values again instead of keeping what was typed.
  const formsKey = String(sp.discarded ?? "");
  const promiseSlots = [0, 1, 2].map((i) => c.home.promises[i]);

  return (
    <div className="max-w-4xl">
      <PageHeader
        title="Site content"
        subtitle="The words, photos and shipping rules shown around your store. Save any card as a draft, preview it, then publish."
        actions={
          <Link href="/" target="_blank" className="btn-secondary">
            <ExternalLink className="size-4" aria-hidden /> View store
          </Link>
        }
      />

      {sp.published && !site.hasDraft && (
        <p role="status" className="alert-success mb-4">Published. Your store now shows the new content.</p>
      )}
      {sp.discarded && !site.hasDraft && (
        <p role="status" className="alert-success mb-4">Draft discarded. The form shows what&apos;s live again.</p>
      )}

      <div className="sticky top-[7.5rem] z-20 -mx-1 mb-4 space-y-2 bg-ink/90 px-1 py-2 backdrop-blur lg:top-0">
        <PublishBar site={site} />
        <nav aria-label="Sections" className="flex gap-2 overflow-x-auto [scrollbar-width:none]">
          {SECTIONS.map((s) => (
            <a key={s.id} href={`#${s.id}`} className="s-pill shrink-0 py-1.5">
              {s.label}
              {site.changed.includes(s.id as (typeof site.changed)[number]) && (
                <span className="ml-1.5 inline-block size-2 rounded-full bg-amber-300" aria-label="(unpublished changes)" />
              )}
            </a>
          ))}
        </nav>
      </div>

      <div className="space-y-4">
        <Section id="general" title="Store" subtitle="Your store's name appears in the logo, footer and browser tab.">
          <ActionForm key={formsKey} action={saveGeneral} className="space-y-4">
            <div>
              <label className="label" htmlFor="storeName">Store name</label>
              <input id="storeName" name="storeName" required maxLength={40} defaultValue={c.general.storeName} className="input" />
            </div>
            <div>
              <label className="label" htmlFor="description">Short description</label>
              <textarea id="description" name="description" rows={2} maxLength={200} defaultValue={c.general.description} className="input" />
              <p className="mt-1 text-xs text-muted">Shown by search engines and when someone shares a link to your store.</p>
            </div>
            <SaveButton />
          </ActionForm>
        </Section>

        <Section id="announcement" title="Announcement bar" subtitle="The thin strip above the menu.">
          <ActionForm key={formsKey} action={saveAnnouncement} className="space-y-4">
            <Toggle name="enabled" label="Show the announcement bar" defaultChecked={c.announcement.enabled} />
            <div>
              <label className="label" htmlFor="announcementText">Message</label>
              <input id="announcementText" name="text" maxLength={140} defaultValue={c.announcement.text} className="input" />
              <p className="mt-1 text-xs text-muted">{TOKENS_HINT} Text after a “·” is hidden on phones.</p>
            </div>
            <div>
              <label className="label" htmlFor="mode">When to show it</label>
              <select id="mode" name="mode" defaultValue={c.announcement.mode} className="input">
                <option value="cycle">For 1 minute when someone arrives, then 1 minute every 30 minutes</option>
                <option value="always">All the time</option>
              </select>
            </div>
            <SaveButton />
          </ActionForm>
        </Section>

        <Section id="hero" title="Home hero" subtitle="The big banner at the top of the home page. Photos rotate every few seconds.">
          <ActionForm key={formsKey} action={saveHero} className="space-y-4">
            <div>
              <label className="label" htmlFor="headline">Headline</label>
              <input id="headline" name="headline" required maxLength={80} defaultValue={c.hero.headline} className="input" />
            </div>
            <div>
              <label className="label" htmlFor="blurb">Text beside the category links</label>
              <textarea id="blurb" name="blurb" rows={2} maxLength={240} defaultValue={c.hero.blurb} className="input" />
            </div>
            <div>
              <p className="label">Slides</p>
              {/* Remount after each save so the editor starts from what was stored (and drops chosen files). */}
              <HeroSlidesEditor key={JSON.stringify(c.hero.slides)} slides={c.hero.slides} categories={categories} />
            </div>
            <SaveButton />
          </ActionForm>
        </Section>

        <Section id="home" title="Home sections" subtitle="Headings on the home page and the three cards at the bottom.">
          <ActionForm key={formsKey} action={saveHome} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="label" htmlFor="categoriesHeading">Categories heading</label>
                <input id="categoriesHeading" name="categoriesHeading" required maxLength={60} defaultValue={c.home.categoriesHeading} className="input" />
              </div>
              <div>
                <label className="label" htmlFor="featuredHeading">Featured heading</label>
                <input id="featuredHeading" name="featuredHeading" required maxLength={60} defaultValue={c.home.featuredHeading} className="input" />
              </div>
              <div>
                <label className="label" htmlFor="newHeading">New arrivals heading</label>
                <input id="newHeading" name="newHeading" required maxLength={60} defaultValue={c.home.newHeading} className="input" />
              </div>
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              {promiseSlots.map((p, i) => (
                <fieldset key={i} className="space-y-3 rounded-2xl bg-panel-2 p-4">
                  <legend className="sr-only">Card {i + 1}</legend>
                  <p className="text-sm font-semibold">Card {i + 1}</p>
                  <div>
                    <label className="label" htmlFor={`promise-${i}-icon`}>Icon</label>
                    <select id={`promise-${i}-icon`} name={`promise-${i}-icon`} defaultValue={p?.icon ?? "truck"} className="input">
                      {Object.entries(PROMISE_ICONS).map(([value, label]) => (
                        <option key={value} value={value}>{label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="label" htmlFor={`promise-${i}-title`}>Title</label>
                    <input id={`promise-${i}-title`} name={`promise-${i}-title`} maxLength={40} defaultValue={p?.title ?? ""} className="input" placeholder="Leave empty to hide" />
                  </div>
                  <div>
                    <label className="label" htmlFor={`promise-${i}-text`}>Text</label>
                    <textarea id={`promise-${i}-text`} name={`promise-${i}-text`} rows={3} maxLength={140} defaultValue={p?.text ?? ""} className="input" />
                  </div>
                </fieldset>
              ))}
            </div>
            <p className="text-xs text-muted">{TOKENS_HINT}</p>
            <SaveButton />
          </ActionForm>
        </Section>

        <Section id="shipping" title="Shipping" subtitle="Charged at checkout once published (preview never changes what customers pay). Orders already placed keep the shipping they were charged.">
          <ActionForm key={formsKey} action={saveShipping} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="flatRate">Shipping rate (USD)</label>
                <input id="flatRate" name="flatRate" inputMode="decimal" required defaultValue={centsToInput(c.shipping.flatRateCents)} className="input" />
              </div>
              <div>
                <label className="label" htmlFor="freeThreshold">Free shipping from (USD)</label>
                <input id="freeThreshold" name="freeThreshold" inputMode="decimal" required defaultValue={centsToInput(c.shipping.freeThresholdCents)} className="input" />
              </div>
            </div>
            <Toggle
              name="freeShippingEnabled"
              label="Offer free shipping"
              hint="Orders at or above the amount above ship free. Turn off to always charge the rate."
              defaultChecked={c.shipping.freeShippingEnabled}
            />
            <SaveButton />
          </ActionForm>
        </Section>

        <Section id="footer" title="Footer" subtitle="The panel at the bottom of every store page.">
          <ActionForm key={formsKey} action={saveFooter} className="space-y-4">
            <div>
              <label className="label" htmlFor="about">About text</label>
              <textarea id="about" name="about" rows={3} maxLength={300} defaultValue={c.footer.about} className="input" />
            </div>
            <SaveButton />
          </ActionForm>
        </Section>
      </div>
    </div>
  );
}
