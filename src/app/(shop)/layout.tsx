import Link from "next/link";
import { Suspense } from "react";
import { PackageSearch, ShoppingBag } from "lucide-react";
import { cartCount } from "@/lib/cart";
import { getCategories } from "@/lib/catalog";
import { getSiteContent } from "@/lib/site";
import { fillTokens } from "@/lib/site-content";
import { Logo } from "@/components/shop/logo";
import { AnnouncementBar } from "@/components/shop/announcement-bar";
import { PreviewBanner } from "@/components/shop/preview-banner";

async function CartCount() {
  const count = await cartCount();
  return <>{count}</>;
}

function CartPill() {
  return (
    <Link
      href="/cart"
      className="inline-flex items-center gap-2 rounded-full bg-lime py-1.5 pl-4 pr-1.5 font-semibold text-black transition hover:bg-lime-dim"
      aria-label="Cart"
    >
      <ShoppingBag className="size-5" aria-hidden />
      <span className="flex min-w-7 items-center justify-center rounded-full border-[1.5px] border-black px-1.5 text-sm leading-6">
        <Suspense fallback="0">
          <CartCount />
        </Suspense>
      </span>
    </Link>
  );
}

async function CategoryLinks({ className }: { className: string }) {
  const categories = await getCategories();
  return (
    <>
      <Link href="/shop" className={className}>Shop all</Link>
      {categories.map((c) => (
        <Link key={c.id} href={`/shop?category=${c.slug}`} className={className}>
          {c.name}
        </Link>
      ))}
    </>
  );
}

/** Text after the first " · " is extra detail, hidden on small screens. */
function AnnouncementText({ text }: { text: string }) {
  const [main, ...more] = text.split(" · ");
  return (
    <p className="bg-lime px-4 py-2 text-center text-sm font-medium text-black">
      {main}
      {more.length > 0 && <span className="hidden sm:inline"> · {more.join(" · ")}</span>}
    </p>
  );
}

export default async function ShopLayout({ children }: LayoutProps<"/">) {
  const content = await getSiteContent();
  const { general, announcement, footer } = content;
  const announcementText = fillTokens(announcement.text, content).trim();
  return (
    <div className="flex min-h-screen flex-col">
      <PreviewBanner />
      {announcement.enabled && announcementText && (
        <AnnouncementBar mode={announcement.mode}>
          <AnnouncementText text={announcementText} />
        </AnnouncementBar>
      )}

      <header className="sticky top-0 z-40 bg-ink/85 backdrop-blur-md [view-transition-name:site-header]">
        <div className="mx-auto flex max-w-[1400px] items-center gap-6 px-5 py-4 sm:px-8 md:px-12 lg:px-16 xl:px-20">
          <Link href="/" aria-label={`${general.storeName} home`}>
            <Logo />
          </Link>
          <nav className="mx-auto hidden items-center gap-7 text-[17px] text-white/85 lg:flex">
            <CategoryLinks className="transition hover:text-white" />
          </nav>
          <div className="ml-auto flex items-center gap-2 lg:ml-0">
            <Link href="/orders/lookup" className="hidden items-center gap-2 rounded-full px-3 py-2 text-white/80 hover:text-white sm:inline-flex">
              <PackageSearch className="size-5" aria-hidden /> Track order
            </Link>
            <CartPill />
          </div>
        </div>
        {/* Mobile category row */}
        <nav className="flex gap-2 overflow-x-auto px-5 pb-3 sm:px-8 md:px-12 [scrollbar-width:none] lg:hidden">
          <CategoryLinks className="s-pill shrink-0 py-1.5" />
        </nav>
      </header>

      <main className="mx-auto w-full max-w-[1400px] flex-1 px-5 pb-24 pt-4 sm:px-8 md:px-12 lg:px-16 xl:px-20">{children}</main>

      <footer className="mx-auto w-full max-w-[1400px] px-5 pb-6 sm:px-8 md:px-12 lg:px-16 xl:px-20">
        <div className="rounded-[28px] bg-panel p-8 md:p-12">
          <div className="grid gap-10 md:grid-cols-[2fr_1fr_1fr]">
            <div>
              <Logo className="text-white" />
              {footer.about && <p className="mt-4 max-w-sm whitespace-pre-line text-muted">{fillTokens(footer.about, content)}</p>}
            </div>
            <div>
              <p className="s-eyebrow mb-3">Shop</p>
              <div className="flex flex-col items-start gap-2 text-muted">
                <CategoryLinks className="hover:text-white" />
              </div>
            </div>
            <div>
              <p className="s-eyebrow mb-3">Help</p>
              <ul className="space-y-2 text-muted">
                <li><Link href="/orders/lookup" className="hover:text-white">Track your order</Link></li>
                <li><Link href="/cart" className="hover:text-white">Your cart</Link></li>
              </ul>
            </div>
          </div>
          <p className="mt-12 select-none text-[clamp(3rem,12vw,10rem)] font-bold leading-none tracking-[-0.05em] text-white/[0.06]">
            {general.storeName}
          </p>
          <p className="mt-4 text-sm text-muted">© {general.storeName}. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
