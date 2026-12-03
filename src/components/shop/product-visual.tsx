/* eslint-disable @next/next/no-img-element */
import { Cable, Headphones, Laptop, Package, Smartphone, Tablet, Watch, type LucideProps } from "lucide-react";

/** Illustration for a category (falls back to a generic box for new categories). */
export function CategoryIcon({ slug, ...props }: LucideProps & { slug?: string | null }) {
  switch (slug) {
    case "phones":
      return <Smartphone {...props} />;
    case "laptops":
      return <Laptop {...props} />;
    case "tablets":
      return <Tablet {...props} />;
    case "audio":
      return <Headphones {...props} />;
    case "wearables":
      return <Watch {...props} />;
    case "accessories":
      return <Cable {...props} />;
    default:
      return <Package {...props} />;
  }
}

/**
 * Product image on a light tile. Products without a photo get a large
 * category illustration so the grid still looks intentional.
 */
export function ProductVisual({
  src,
  alt,
  categorySlug,
  size = "md",
}: {
  src: string | null;
  alt: string;
  categorySlug?: string | null;
  size?: "sm" | "md" | "lg";
}) {
  if (src) {
    return (
      <img
        src={src}
        alt={alt}
        className="absolute inset-0 size-full object-cover transition duration-500 group-hover:scale-[1.04]"
      />
    );
  }
  const iconSize = { sm: "w-1/2", md: "w-[42%]", lg: "w-[38%]" }[size];
  return (
    <div
      role="img"
      aria-label={alt}
      className="absolute inset-0 flex items-center justify-center bg-[radial-gradient(circle_at_50%_42%,#ffffff_0%,transparent_68%)]"
    >
      <CategoryIcon
        slug={categorySlug}
        aria-hidden
        strokeWidth={1}
        className={`${iconSize} h-auto text-neutral-800 transition duration-500 group-hover:-rotate-6 group-hover:scale-105`}
      />
    </div>
  );
}
