import Link from "next/link";
import { Suspense } from "react";
import { ExternalLink, LogOut } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { logout } from "@/app/actions/admin";
import { Logo } from "@/components/shop/logo";
import { AdminNav, NavList } from "@/components/admin/nav";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  // Auth first: it reads the session cookie, which also marks this render as per-request
  // before any database work starts.
  const admin = await requireAdmin();
  const pendingOrders = await db.order.count({ where: { status: "PENDING" } });
  const initial = (admin.name || admin.email).charAt(0).toUpperCase();

  return (
    <div className="min-h-screen lg:flex">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col p-4 lg:flex">
        <div className="flex h-full flex-col rounded-3xl bg-panel p-4">
          <Link href="/admin" className="mb-1 px-3 pt-2">
            <Logo />
          </Link>
          <p className="mb-6 px-3 text-xs font-medium uppercase tracking-widest text-muted">Admin</p>
          <Suspense fallback={<NavList pendingOrders={pendingOrders} layout="sidebar" />}>
            <AdminNav pendingOrders={pendingOrders} layout="sidebar" />
          </Suspense>
          <Link href="/" target="_blank" className="mt-4 flex items-center gap-3 rounded-full px-4 py-2.5 text-[15px] text-white/70 hover:bg-white/5 hover:text-white">
            <ExternalLink className="size-[18px]" aria-hidden /> View store
          </Link>
          <div className="mt-auto flex items-center gap-3 rounded-2xl bg-panel-2 p-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-lime font-bold text-black">{initial}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{admin.name}</p>
              <p className="truncate text-xs text-muted">{admin.email}</p>
            </div>
            <form action={logout}>
              <button className="btn-icon" aria-label="Sign out" title="Sign out">
                <LogOut className="size-4" />
              </button>
            </form>
          </div>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 space-y-3 bg-ink/90 p-4 backdrop-blur lg:hidden">
        <div className="flex items-center justify-between">
          <Link href="/admin"><Logo /></Link>
          <form action={logout}>
            <button className="btn-icon" aria-label="Sign out"><LogOut className="size-4" /></button>
          </form>
        </div>
        <Suspense fallback={<NavList pendingOrders={pendingOrders} layout="bar" />}>
          <AdminNav pendingOrders={pendingOrders} layout="bar" />
        </Suspense>
      </header>

      <main className="min-w-0 flex-1 px-4 pb-16 pt-2 lg:px-6 lg:pt-8">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
