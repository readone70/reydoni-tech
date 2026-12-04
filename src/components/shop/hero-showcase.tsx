"use client";

/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { ArrowRight } from "lucide-react";

export type HeroSlide = {
  /** Path under /public. */
  image: string;
  /** Short name of the gadget, shown in the pill. */
  label: string;
  /** Category the pill links to. */
  categorySlug: string;
  categoryName: string;
  /** Mirror the photo so the gadget sits on the right, away from the headline. */
  flip?: boolean;
  /** CSS object-position, to keep the gadget in frame when the hero crops. */
  position?: string;
  /**
   * Enlarge the photo around `zoomOrigin`, for photos whose gadget sits dead centre:
   * zooming from the left edge pushes the gadget right, out from under the headline.
   */
  zoom?: number;
  zoomOrigin?: string;
};

/** Curated hero photos (credits in public/hero/CREDITS.md). Alternate colours so neighbours contrast. */
export const HERO_SLIDES: HeroSlide[] = [
  { image: "/hero/iphone-navy.jpg", label: "iPhone", categorySlug: "phones", categoryName: "phones", position: "50% 20%", zoom: 1.5, zoomOrigin: "0% 10%" },
  { image: "/hero/earbuds-yellow.jpg", label: "Earbuds", categorySlug: "audio", categoryName: "audio", position: "50% 40%" },
  { image: "/hero/smartwatch-yellow.jpg", label: "Smartwatches", categorySlug: "wearables", categoryName: "wearables", flip: true, position: "0% 55%" },
  { image: "/hero/laptop-pink.jpg", label: "Laptops", categorySlug: "laptops", categoryName: "laptops", position: "50% 60%" },
];

/** How long each photo stays on screen, in ms. Kept in sync with the progress bar. */
const SLIDE_MS = 6000;

/**
 * Home hero whose background cycles through curated gadget photos. The headline and
 * copy are passed in as children (rendered on the server); this component only
 * owns the background, the category pill and the slide controls.
 */
export function HeroShowcase({ slides = HERO_SLIDES, children }: { slides?: HeroSlide[]; children: ReactNode }) {
  const [index, setIndex] = useState(0);
  // The slide being faded out: it stays fully visible underneath while the new one fades in on top,
  // so the cross-fade never dips to the section background.
  const [prev, setPrev] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // Stop the clock while the tab is in the background.
  useEffect(() => {
    const onVisibility = () => setPaused(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const count = slides.length;
  const current = slides[index];
  const autoplay = count > 1 && !reducedMotion;
  const go = (i: number) => {
    if (i === index) return;
    setPrev(index);
    setIndex(i);
  };
  const next = () => go((index + 1) % count);

  return (
    <section
      className="relative isolate flex min-h-[82vh] flex-col overflow-hidden rounded-[56px] bg-[#8ab8f0] text-white"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      {/* Background photos, cross-fading */}
      <div aria-hidden className="absolute inset-0 -z-20">
        {slides.map((s, i) => {
          const active = i === index;
          const leaving = i === prev;
          return (
          <div
            key={s.image}
            className={`absolute inset-0 overflow-hidden ${s.flip ? "-scale-x-100" : ""} ${
              active
                ? "z-10 opacity-100 transition-opacity duration-[1200ms] ease-[cubic-bezier(.4,0,.2,1)]"
                : leaving
                  ? "z-0 opacity-100"
                  : "z-0 opacity-0"
            }`}
          >
            <div
              className="size-full"
              style={s.zoom ? { transform: `scale(${s.zoom})`, transformOrigin: s.zoomOrigin ?? "50% 50%" } : undefined}
            >
              <img
                src={s.image}
                alt=""
                loading={i === 0 ? "eager" : "lazy"}
                fetchPriority={i === 0 ? "high" : "auto"}
                className={`size-full object-cover ${active || leaving ? "hero-kenburns" : ""}`}
                style={{ objectPosition: s.position, animationPlayState: paused && active ? "paused" : "running" }}
              />
            </div>
          </div>
          );
        })}
      </div>

      {/* Soft scrims so type stays readable on any photo */}
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-black/55 via-black/20 to-transparent" />
      <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-1/2 bg-gradient-to-b from-black/45 to-transparent" />
      <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-1/3 bg-gradient-to-t from-black/50 to-transparent" />

      {children}

      <div className="flex flex-wrap items-end justify-between gap-4 p-7 pt-0 md:p-12 md:pt-0">
        {current ? (
          <Link
            key={current.image}
            href={`/shop?category=${current.categorySlug}`}
            aria-live="polite"
            className="hero-rise group inline-flex max-w-full items-center gap-4 rounded-full bg-white/20 py-2 pl-6 pr-2 text-lg font-medium backdrop-blur-md transition hover:bg-white/30 md:text-xl"
          >
            <span className="truncate">{current.label}</span>
            <span className="inline-flex shrink-0 items-center gap-2 rounded-full bg-lime px-5 py-2.5 text-base font-semibold text-black">
              Shop {current.categoryName}
              <ArrowRight className="size-4 transition group-hover:translate-x-0.5" aria-hidden />
            </span>
          </Link>
        ) : (
          <Link href="/shop" className="s-btn">
            Shop all <ArrowRight className="size-5" />
          </Link>
        )}

        {count > 1 && (
          <div className="flex items-center gap-2" role="group" aria-label="Choose hero photo">
            {slides.map((s, i) => (
              <button
                key={s.image}
                type="button"
                onClick={() => go(i)}
                aria-label={`Show ${s.label}`}
                aria-current={i === index}
                className="group/dot py-3"
              >
                <span className="block h-1 w-8 overflow-hidden rounded-full bg-white/30 transition group-hover/dot:bg-white/50 md:w-12">
                  {i === index && (
                    <span
                      key={index}
                      className={`block h-full rounded-full bg-white ${autoplay ? "hero-progress" : "w-full"}`}
                      style={{
                        animationDuration: `${SLIDE_MS}ms`,
                        animationPlayState: paused ? "paused" : "running",
                      }}
                      onAnimationEnd={next}
                    />
                  )}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
