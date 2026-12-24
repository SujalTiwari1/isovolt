import { redirect } from "next/navigation";
import { SignInForm } from "@/features/admin/forms";
import { heading } from "@/features/admin/ui";
import { getAdmin } from "@/lib/auth";
import { copy } from "@/lib/copy";

export default async function SignInPage() {
  if (await getAdmin()) redirect("/admin");
  return (
    <div className="max-w-md">
      <h1 className={`${heading} mb-6`}>{copy.admin.signIn}</h1>
      <SignInForm />
    </div>
  );
}
