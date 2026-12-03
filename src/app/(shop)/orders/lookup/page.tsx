import { PackageSearch } from "lucide-react";
import { ActionForm } from "@/components/action-form";
import { lookupOrder } from "@/app/actions/checkout";

export const metadata = { title: "Track order" };

export default function LookupPage() {
  return (
    <div className="mx-auto max-w-xl space-y-8 pt-6">
      <h1 className="display-lg">Track your order</h1>
      <ActionForm action={lookupOrder} className="s-card flex flex-col gap-5">
        <div>
          <label className="label" htmlFor="orderNumber">Order number</label>
          <input id="orderNumber" name="orderNumber" placeholder="GH-261203-ABC123" required className="input uppercase placeholder:normal-case" />
        </div>
        <div>
          <label className="label" htmlFor="email">Email used at checkout</label>
          <input id="email" name="email" type="email" required className="input" />
        </div>
        <button className="s-btn w-full py-4 text-lg">
          <PackageSearch className="size-5" aria-hidden /> Find my order
        </button>
      </ActionForm>
    </div>
  );
}
