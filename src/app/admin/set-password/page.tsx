import { SetPasswordForm } from "@/features/admin/forms";
import { AuthCard } from "@/features/admin/ui";
import { copy } from "@/lib/copy";

// Public: the one-time link is the permission.
export default function SetPasswordPage() {
  return (
    <AuthCard title={copy.admin.setPassword}>
      <SetPasswordForm />
    </AuthCard>
  );
}
