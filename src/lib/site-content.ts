import { z } from "zod";
import { formatMoney } from "./format";

/**
 * Everything on the storefront the store owner can edit from /admin/content.
 * Stored as one JSON document (SiteContent row "main"). Every field has a
 * default, so a new store, or a field added in a later release, falls back to
 * the values below until the owner saves their own.
 *
 * Shared by the admin form (client) and the storefront (server): no server-only imports.
 */

const text = (max: number, fallback: string) => z.string().trim().max(max).default(fallback);
const required = (max: number, fallback: string, label: string) =>
  z.string().trim().min(1, `${label} can't be empty`).max(max, `${label} must be ${max} characters or fewer`).default(fallback);

export const PROMISE_ICONS = {
  truck: "Delivery truck",
  banknote: "Cash",
  "package-search": "Package tracking",
  "shield-check": "Shield",
  "rotate-ccw": "Returns",
  headphones: "Support",
  "badge-percent": "Discount",
  clock: "Clock",
} as const;
export type PromiseIcon = keyof typeof PROMISE_ICONS;

/** Where the hero photo is anchored when the hero crops it. */
export const FOCUS_OPTIONS = {
  "50% 50%": "Centre",
  "50% 20%": "Top",
  "50% 80%": "Bottom",
  "0% 50%": "Left",
  "100% 50%": "Right",
} as const;

const Slide = z.object({
  image: z.string().trim().min(1, "Every hero slide needs a photo"),
  label: required(40, "", "Slide label"),
  /** "" links to the whole shop. */
  categorySlug: z.string().trim().max(80).default(""),
  position: z.string().trim().max(40).default("50% 50%"),
  flip: z.boolean().default(false),
  /** Framing tuned for the bundled photos; reset when the photo changes. */
  zoom: z.number().min(1).max(3).optional(),
  zoomOrigin: z.string().max(40).optional(),
});
export type SiteSlide = z.infer<typeof Slide>;

const PromiseCard = z.object({
  icon: z.enum(Object.keys(PROMISE_ICONS) as [PromiseIcon, ...PromiseIcon[]]).default("truck"),
  title: required(40, "", "Card title"),
  text: text(140, ""),
});

export const SiteContentSchema = z.object({
  general: z
    .object({
      storeName: required(40, "Reydoni Tech", "Store name"),
      /** Search-engine description and the default social share text. */
      description: text(200, "Phones, laptops, audio and accessories"),
    })
    .prefault({}),
  announcement: z
    .object({
      enabled: z.boolean().default(true),
      text: text(140, "Free shipping over {free_shipping} · Pay on delivery available"),
      /** "cycle": 1 minute on arrival, then 1 minute every 30. "always": stays visible. */
      mode: z.enum(["cycle", "always"]).default("cycle"),
    })
    .prefault({}),
  shipping: z
    .object({
      flatRateCents: z.number().int().min(0).max(1_000_000).default(999),
      freeShippingEnabled: z.boolean().default(true),
      freeThresholdCents: z.number().int().min(0).max(100_000_000).default(10000),
    })
    .prefault({}),
  hero: z
    .object({
      headline: required(80, "Gadgets that pull their weight.", "Headline"),
      blurb: text(240, "Phones, laptops, audio and wearables we'd use ourselves. Honest prices, fast shipping, and pay on delivery."),
      slides: z
        .array(Slide)
        .max(8, "Up to 8 hero slides")
        .default([
          { image: "/hero/iphone-navy.jpg", label: "iPhone", categorySlug: "phones", position: "50% 20%", flip: false, zoom: 1.5, zoomOrigin: "0% 10%" },
          { image: "/hero/earbuds-yellow.jpg", label: "Earbuds", categorySlug: "audio", position: "50% 40%", flip: false },
          { image: "/hero/smartwatch-yellow.jpg", label: "Smartwatches", categorySlug: "wearables", position: "0% 55%", flip: true },
          { image: "/hero/laptop-pink.jpg", label: "Laptops", categorySlug: "laptops", position: "50% 60%", flip: false },
        ]),
    })
    .prefault({}),
  home: z
    .object({
      categoriesHeading: required(60, "Shop by category ↘", "Heading"),
      featuredHeading: required(60, "Featured", "Heading"),
      newHeading: required(60, "Just landed ↘", "Heading"),
      promises: z
        .array(PromiseCard)
        .max(3)
        .default([
          { icon: "truck", title: "Free shipping", text: "On every order over {free_shipping}." },
          { icon: "banknote", title: "Pay on delivery", text: "Or by bank transfer. No card needed to order." },
          { icon: "package-search", title: "Track anytime", text: "Follow your order with its number and your email." },
        ]),
    })
    .prefault({}),
  footer: z
    .object({
      about: text(300, "Phones, laptops, audio and the accessories that tie them together. Picked, stocked and shipped by people who use them."),
    })
    .prefault({}),
});

export type SiteContent = z.infer<typeof SiteContentSchema>;
export type SiteSection = keyof SiteContent;

/** Names the admin sees for each section, in page order. */
export const SITE_SECTION_LABELS: Record<SiteSection, string> = {
  general: "Store",
  announcement: "Announcement bar",
  hero: "Home hero",
  home: "Home sections",
  shipping: "Shipping",
  footer: "Footer",
};

export const DEFAULT_SITE_CONTENT: SiteContent = SiteContentSchema.parse({});

/** Reads stored JSON leniently: a section that no longer validates falls back to its defaults. */
export function parseSiteContent(raw: unknown): SiteContent {
  const data = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const out = { ...DEFAULT_SITE_CONTENT } as Record<string, unknown>;
  for (const key of Object.keys(SiteContentSchema.shape) as SiteSection[]) {
    const parsed = SiteContentSchema.shape[key].safeParse(data[key] ?? {});
    if (parsed.success) out[key] = parsed.data;
  }
  return out as SiteContent;
}

/** The free-shipping threshold, or null when free shipping is off. */
export function freeShippingThreshold(shipping: SiteContent["shipping"]) {
  return shipping.freeShippingEnabled ? shipping.freeThresholdCents : null;
}

export function shippingFor(subtotalCents: number, shipping: SiteContent["shipping"]) {
  if (subtotalCents === 0) return 0;
  const threshold = freeShippingThreshold(shipping);
  return threshold !== null && subtotalCents >= threshold ? 0 : shipping.flatRateCents;
}

/** Placeholders the owner can type into texts. Kept in sync with the hint in the admin form. */
export function fillTokens(value: string, content: Pick<SiteContent, "shipping" | "general">) {
  return value
    .replaceAll("{free_shipping}", formatMoney(content.shipping.freeThresholdCents))
    .replaceAll("{shipping_rate}", formatMoney(content.shipping.flatRateCents))
    .replaceAll("{store_name}", content.general.storeName);
}
