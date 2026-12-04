"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutGrid, Package, PackagePlus, PanelsTopLeft, ReceiptText, Tags } from "lucide-react";

const ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutGrid, exact: true },
  { href: "/admin/orders", label: "Orders", icon: ReceiptText, badge: "orders" },
  { href: "/admin/products", label: "Products", icon: Package, exact: true, also: /^\/admin\/products\/(?!new)/ },
  { href: "/admin/products/new", label: "Add product", icon: PackagePlus, exact: true },
  { href: "/admin/categories", label: "Categories", icon: Tags },
  { href: "/admin/content", label: "Site content", icon: PanelsTopLeft },
] as const;

function isActive(pathname: string | null, item: (typeof ITEMS)[number]) {
  if (!pathname) return false;
  if ("also" in item && item.also.test(pathname)) return true;
  return "exact" in item && item.exact ? pathname === item.href : pathname.startsWith(item.href);
}

type NavProps = { pendingOrders: number; layout: "sidebar" | "bar" };

/** Sidebar (desktop) / scrolling pill row (mobile) with the current page highlighted. */
export function AdminNav(props: NavProps) {
  return <NavList {...props} pathname={usePathname()} />;
}

/** Same nav without reading the URL: used as the Suspense fallback. */
export function NavList({ pendingOrders, layout, pathname = null }: NavProps & { pathname?: string | null }) {
  return (
    <nav className={layout === "sidebar" ? "flex flex-col gap-1" : "flex gap-2 overflow-x-auto [scrollbar-width:none]"}>
      {ITEMS.map((item) => {
        const active = isActive(pathname, item);
        const Icon = item.icon;
        const badge = "badge" in item && pendingOrders > 0 ? pendingOrders : null;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={
              layout === "sidebar"
                ? `flex items-center gap-3 rounded-full px-4 py-2.5 text-[15px] transition ${
                    active ? "bg-white font-semibold text-black" : "text-white/70 hover:bg-white/5 hover:text-white"
                  }`
                : `s-pill shrink-0 py-1.5 ${active ? "s-pill-active" : ""}`
            }
          >
            <Icon className="size-[18px] shrink-0" aria-hidden />
            {item.label}
            {badge && (
              <span className="ml-auto flex min-w-6 items-center justify-center rounded-full bg-lime px-1.5 text-xs font-bold leading-6 text-black">
                {badge}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
