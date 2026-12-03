"use client";

import { startTransition, useActionState } from "react";
import type { ActionState } from "@/lib/action-state";

/**
 * Generic form wrapper for Server Actions that return ActionState.
 * Submits via onSubmit (rather than the `action` prop) so React does not
 * reset the inputs when validation fails.
 */
export function ActionForm({
  action,
  children,
  className,
  confirmMessage,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  children: React.ReactNode;
  className?: string;
  confirmMessage?: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const fieldErrors = Object.entries(state.fieldErrors ?? {}).filter(
    ([, v]) => v && v.length > 0,
  );

  return (
    <form
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        if (confirmMessage && !window.confirm(confirmMessage)) return;
        const data = new FormData(e.currentTarget);
        startTransition(() => formAction(data));
      }}
    >
      {state.error && (
        <div role="alert" className="alert-error col-span-full basis-full">
          {state.error}
          {fieldErrors.length > 0 && (
            <ul className="mt-1 list-disc pl-5">
              {fieldErrors.map(([field, msgs]) => (
                <li key={field}>{msgs!.join(", ")}</li>
              ))}
            </ul>
          )}
        </div>
      )}
      {state.success && !pending && (
        <div role="status" className="alert-success col-span-full basis-full">
          {state.success}
        </div>
      )}
      <fieldset disabled={pending} className="contents">
        {children}
      </fieldset>
    </form>
  );
}
