import { redirect } from "next/navigation";
import { SignInForm } from "@/features/admin/forms";
import { AuthCard } from "@/features/admin/ui";
import { getAdmin } from "@/lib/auth";
import { copy } from "@/lib/copy";

export default async function SignInPage() {
  if (await getAdmin()) redirect("/admin");
  return (
    <AuthCard title={copy.admin.signIn}>
      <SignInForm />
    </AuthCard>
  );
}
