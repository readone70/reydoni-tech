import { draftMode } from "next/headers";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/auth";

/**
 * Turns on preview for this browser (Draft Mode) and opens the store, which then
 * shows the unpublished site content. Admins only: the cookie it sets is what
 * reveals drafts. Leave preview with the banner's "Exit preview" button.
 */
export async function GET() {
  if (!(await getAdmin())) redirect("/admin/login");
  (await draftMode()).enable();
  redirect("/");
}
