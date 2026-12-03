import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-[50vh] flex-col items-start justify-center gap-6">
      <p className="display-xl">404</p>
      <p className="text-xl text-muted">We couldn&apos;t find that page or product.</p>
      <Link href="/shop" className="s-btn">Browse the shop <ArrowRight className="size-5" /></Link>
    </div>
  );
}
