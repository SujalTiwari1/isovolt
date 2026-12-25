"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** A menu link that marks the section the visitor is in. */
export function NavLink({ href, ...props }: React.ComponentProps<typeof Link> & { href: string }) {
  const pathname = usePathname();
  const current = pathname === href || pathname.startsWith(`${href}/`);
  return <Link href={href} aria-current={current ? "page" : undefined} {...props} />;
}
