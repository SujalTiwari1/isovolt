import type { Metadata } from "next";
import { connection } from "next/server";
import { Logo } from "@/components/Logo";
import { NavLink } from "@/components/NavLink";
import { signOutAction } from "@/features/admin/actions";
import { secondaryButton } from "@/features/admin/ui";
import { getAdmin } from "@/lib/auth";
import { copy } from "@/lib/copy";

export const metadata: Metadata = { title: copy.admin.title, robots: { index: false, follow: false } };

const links = [
  { href: "/admin/quote-requests", label: copy.admin.kinds["quote-requests"] },
  { href: "/admin/applications", label: copy.admin.kinds.applications },
  { href: "/admin/account", label: copy.admin.account },
];

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  // A nonce can only be added to a page rendered for this request.
  await connection();
  // Decides what to show only. Access is checked by each page.
  const admin = await getAdmin();

  return (
    <>
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-[1100px] flex-wrap items-center gap-x-8 gap-y-2 px-6 py-3">
          <Logo width={132} height={35} />
          {admin && (
            <>
              <nav aria-label={copy.admin.title} className="flex flex-wrap items-center gap-x-2 font-semibold">
                {links.map((link) => (
                  <NavLink
                    key={link.href}
                    href={link.href}
                    prefetch={false}
                    className="flex min-h-11 items-center rounded px-3 hover:bg-mist aria-[current=page]:bg-navy aria-[current=page]:text-white"
                  >
                    {link.label}
                  </NavLink>
                ))}
              </nav>
              <form action={signOutAction} className="ms-auto">
                <button className={secondaryButton}>{copy.admin.signOut}</button>
              </form>
            </>
          )}
        </div>
      </header>
      <div className="flex flex-1 flex-col bg-mist">
        <main className="mx-auto w-full max-w-[1100px] flex-1 px-6 py-8">{children}</main>
      </div>
    </>
  );
}
