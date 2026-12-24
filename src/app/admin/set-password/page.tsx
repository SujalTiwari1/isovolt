import { SetPasswordForm } from "@/features/admin/forms";
import { heading } from "@/features/admin/ui";
import { copy } from "@/lib/copy";

// Public: the one-time link is the permission.
export default function SetPasswordPage() {
  return (
    <div className="max-w-md">
      <h1 className={`${heading} mb-6`}>{copy.admin.setPassword}</h1>
      <SetPasswordForm />
    </div>
  );
}
