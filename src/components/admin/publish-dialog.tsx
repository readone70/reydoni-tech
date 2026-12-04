"use client";

import { useRef } from "react";
import { useFormStatus } from "react-dom";
import { Eye, Rocket, TriangleAlert, X } from "lucide-react";
import { publishSiteContent } from "@/app/actions/site";

function PublishNow() {
  const { pending } = useFormStatus();
  return (
    <button className="s-btn" disabled={pending}>
      <Rocket className="size-5" aria-hidden /> {pending ? "Publishing…" : "Publish now"}
    </button>
  );
}

/**
 * "Publish…" button and the confirmation it opens: a reminder to check the
 * preview first, the sections that will change, then the real Publish button.
 */
export function PublishDialog({ changed }: { changed: string[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className="btn" onClick={() => dialog.current?.showModal()}>
        <Rocket className="size-4" aria-hidden /> Publish…
      </button>

      <dialog
        ref={dialog}
        aria-labelledby="publish-title"
        className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-3xl bg-panel p-0 text-white backdrop:bg-black/70 backdrop:backdrop-blur-sm"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close(); // click outside closes
        }}
      >
        <div className="space-y-5 p-6">
          <div className="flex items-start justify-between gap-4">
            <h2 id="publish-title" className="text-2xl font-bold tracking-tight">Publish your changes?</h2>
            <button type="button" className="btn-icon" onClick={() => dialog.current?.close()} aria-label="Close">
              <X className="size-4" />
            </button>
          </div>

          <div role="note" className="flex gap-3 rounded-2xl border border-amber-400/40 bg-amber-400/10 p-4 text-sm">
            <TriangleAlert className="mt-0.5 size-5 shrink-0 text-amber-300" aria-hidden />
            <div className="space-y-1">
              <p className="font-semibold text-amber-200">Check your changes before you publish</p>
              <p className="text-white/80">
                Open the preview and look over each page you changed: texts, photos, links and prices. Once you publish,
                everyone visiting your store sees these changes straight away.
              </p>
            </div>
          </div>

          {changed.length > 0 && (
            <div>
              <p className="mb-2 text-sm text-muted">These parts of your store will change:</p>
              <ul className="flex flex-wrap gap-2">
                {changed.map((label) => (
                  <li key={label} className="rounded-full bg-white/10 px-3 py-1 text-sm">{label}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-white/10 pt-5">
            <a href="/admin/preview" target="_blank" className="btn-secondary mr-auto">
              <Eye className="size-4" aria-hidden /> Open preview
            </a>
            <button type="button" className="btn-secondary" onClick={() => dialog.current?.close()}>
              Not yet
            </button>
            <form action={publishSiteContent}>
              <PublishNow />
            </form>
          </div>
        </div>
      </dialog>
    </>
  );
}
