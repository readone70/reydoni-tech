import Link from "next/link";
import { Eye } from "lucide-react";
import { exitPreview } from "@/app/actions/site";
import { isPreview } from "@/lib/preview";

/**
 * Shown only to an admin previewing unpublished site content (Draft Mode).
 * Not cached: Draft Mode reads as off while prerendering, so visitors get
 * nothing here and the page shell stays static (see src/lib/preview.ts).
 */
export async function PreviewBanner() {
  if (!(await isPreview())) return null;
  return (
    <div role="status" className="bg-amber-300 text-black">
      <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-x-4 gap-y-2 px-5 py-2 text-sm sm:px-8 md:px-12 lg:px-16 xl:px-20">
        <Eye className="size-4 shrink-0" aria-hidden />
        <p className="min-w-0 flex-1">
          <span className="font-semibold">Preview: unpublished changes.</span>{" "}
          Only you can see this. Customers still see the live store, and checkout uses the live shipping rates.
        </p>
        <Link href="/admin/content" className="rounded-full bg-black px-4 py-1.5 font-semibold text-white hover:bg-black/80">
          Back to editing
        </Link>
        <form action={exitPreview}>
          <button className="rounded-full border border-black/40 px-4 py-1.5 font-semibold hover:bg-black/10">Exit preview</button>
        </form>
      </div>
    </div>
  );
}
