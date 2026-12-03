import { Suspense } from "react";

export const metadata = { title: { default: "Admin", template: "%s · Admin" } };

export default function AdminRoot({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-muted" aria-label="Loading">
          <span className="size-8 animate-spin rounded-full border-2 border-white/20 border-t-lime" />
        </div>
      }
    >
      {children}
    </Suspense>
  );
}
