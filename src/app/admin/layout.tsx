import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Logo } from "@/components/Logo";
import { signOutAction } from "@/features/admin/actions";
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
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-[1100px] flex-wrap items-center gap-x-6 gap-y-2 px-6 py-3">
          <Logo width={132} height={35} />
          {admin && (
            <nav aria-label={copy.admin.title} className="flex flex-wrap items-center gap-x-5 font-semibold">
              {links.map((link) => (
                <Link key={link.href} href={link.href} prefetch={false} className="flex min-h-11 items-center">
                  {link.label}
                </Link>
              ))}
              <form action={signOutAction}>
                <button className="min-h-11 cursor-pointer underline">{copy.admin.signOut}</button>
              </form>
            </nav>
          )}
        </div>
      </header>
      <main className="mx-auto w-full max-w-[1100px] flex-1 px-6 py-8">{children}</main>
    </>
  );
}
