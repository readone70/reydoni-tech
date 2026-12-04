"use client";

import { useEffect, useState, type ReactNode } from "react";

/** How often the bar comes back, and how long it stays each time. */
const EVERY_MS = 30 * 60 * 1000;
const SHOW_MS = 60 * 1000;
/** When this visitor's cycle started, so page changes and reloads don't restart it. */
const STORAGE_KEY = "announcement-cycle-start";

function cycleStart(now: number) {
  const saved = Number(localStorage.getItem(STORAGE_KEY));
  // Missing, unreadable, or in the future (clock changed): start a new cycle now.
  if (!saved || saved > now) {
    localStorage.setItem(STORAGE_KEY, String(now));
    return now;
  }
  return saved;
}

/**
 * Promo strip above the header. In "cycle" mode a visitor sees it for SHOW_MS on arrival, then
 * it slides away and returns for SHOW_MS every EVERY_MS ("always" keeps it shown). Hidden until the
 * browser has decided, so it never flashes in and straight out.
 */
export function AnnouncementBar({ mode = "cycle", children }: { mode?: "cycle" | "always"; children: ReactNode }) {
  const [cycleVisible, setVisible] = useState(false);
  const visible = mode === "always" || cycleVisible;

  useEffect(() => {
    if (mode === "always") return;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const now = Date.now();
      let start: number;
      try {
        start = cycleStart(now);
      } catch {
        start = now; // storage blocked: fall back to this page view
      }
      const intoCycle = (now - start) % EVERY_MS;
      const show = intoCycle < SHOW_MS;
      setVisible(show);
      // Wake up exactly when the bar should next appear or disappear.
      timer = setTimeout(tick, show ? SHOW_MS - intoCycle : EVERY_MS - intoCycle);
    };
    tick();
    return () => clearTimeout(timer);
  }, [mode]);

  return (
    <div
      aria-hidden={!visible}
      inert={!visible}
      className={`grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(.2,.7,.2,1)] motion-reduce:transition-none ${
        visible ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
      }`}
    >
      <div className="overflow-hidden">{children}</div>
    </div>
  );
}
