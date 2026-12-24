import { removeAdminAction } from "@/features/admin/actions";
import { ChangePasswordForm, InviteForm } from "@/features/admin/forms";
import { Confirm, confirmLabel, dangerButton, heading } from "@/features/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { listAdmins } from "@/lib/auth/users";
import { copy } from "@/lib/copy";
import { getDb } from "@/server/db/client";

const text = copy.admin;

export default async function AccountPage() {
  const admin = await requireAdmin();
  const admins = admin.role === "owner" ? await listAdmins(getDb().db) : [];

  return (
    <div className="max-w-md">
      <h1 className={heading}>{text.account}</h1>
      <p className="mt-2 break-words">{admin.email}</p>
      <h2 className="mt-8 mb-3 text-xl font-bold">{text.changePassword}</h2>
      <ChangePasswordForm />

      {admin.role === "owner" && (
        <>
          <h2 className="mt-10 mb-3 text-xl font-bold">{text.admins}</h2>
          <InviteForm />
          <ul className="mt-6 divide-y divide-line">
            {admins
              .filter((other) => other.role === "admin")
              .map((other) => (
                <li key={String(other._id)} className="grid gap-2 py-4">
                  <span className="font-semibold break-words">
                    {other.email}
                    {!other.active && <span className="font-normal text-muted"> ({text.invited})</span>}
                  </span>
                  <InviteForm email={other.email} />
                  <Confirm label={text.remove} question={text.removeQuestion}>
                    <form action={removeAdminAction}>
                      <input type="hidden" name="id" value={String(other._id)} />
                      <button className={dangerButton}>{confirmLabel}</button>
                    </form>
                  </Confirm>
                </li>
              ))}
          </ul>
        </>
      )}
    </div>
  );
}
