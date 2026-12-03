import { redirect } from "next/navigation";
import { LogIn } from "lucide-react";
import { getAdmin } from "@/lib/auth";
import { ActionForm } from "@/components/action-form";
import { Logo } from "@/components/shop/logo";
import { login } from "@/app/actions/admin";

export const metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await getAdmin()) redirect("/admin");
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Logo className="mb-8 justify-center text-white" />
        <ActionForm action={login} className="s-card flex flex-col gap-5">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Admin sign in</h1>
            <p className="mt-1 text-muted">Manage products, categories and orders.</p>
          </div>
          <div>
            <label className="label" htmlFor="email">Email</label>
            <input id="email" name="email" type="email" autoComplete="username" required className="input" />
          </div>
          <div>
            <label className="label" htmlFor="password">Password</label>
            <input id="password" name="password" type="password" autoComplete="current-password" required className="input" />
          </div>
          <button className="s-btn w-full py-3.5">
            <LogIn className="size-5" aria-hidden /> Sign in
          </button>
        </ActionForm>
      </div>
    </main>
  );
}
