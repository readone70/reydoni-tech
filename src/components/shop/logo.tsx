import { getSiteContent } from "@/lib/site";

/**
 * "Linked devices" mark: a solid lime tile overlapping an outlined one.
 * The outline uses currentColor so it follows the surrounding text colour.
 * Mirrored in the favicon (src/app/icon.svg) — keep them in sync.
 */
export function LogoMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <rect x="2.5" y="2.5" width="12" height="12" rx="4" fill="var(--color-lime)" />
      <rect x="9.5" y="9.5" width="12" height="12" rx="4" fill="none" stroke="currentColor" strokeWidth="2.6" />
    </svg>
  );
}

/** Mark + wordmark. The first word of the store name (edited in /admin/content) is bold, the rest lighter. */
export async function Logo({ className = "" }: { className?: string }) {
  const { general } = await getSiteContent();
  const [first, ...rest] = general.storeName.split(" ");
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark className="size-7" />
      <span className="text-xl tracking-tight">
        <span className="font-bold">{first}</span>
        {rest.length > 0 && <span className="font-normal opacity-70"> {rest.join(" ")}</span>}
      </span>
    </span>
  );
}
