"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { copy, mainLinks, quoteHref } from "@/lib/copy";

// <details> works without JavaScript. The script only closes it after a choice.
export function MobileMenu() {
  const pathname = usePathname();
  const close = (event: React.MouseEvent<HTMLElement>) => {
    event.currentTarget.closest("details")?.removeAttribute("open");
  };

  return (
    <details key={pathname} className="contents md:hidden">
      <summary className="flex min-h-11 cursor-pointer list-none items-center rounded border-[1.5px] border-navy px-4 text-base font-semibold [&::-webkit-details-marker]:hidden">
        {copy.menu}
      </summary>
      <nav aria-label={copy.mainNavLabel} className="flex w-full basis-full flex-col text-base font-semibold">
        {mainLinks.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            onClick={close}
            aria-current={pathname === link.href ? "page" : undefined}
            className="flex min-h-11 items-center aria-[current=page]:underline"
          >
            {link.label}
          </Link>
        ))}
        <Link
          href={quoteHref}
          onClick={close}
          className="mt-2 flex min-h-11 items-center justify-center rounded bg-navy px-5 text-white"
        >
          {copy.nav.quote}
        </Link>
      </nav>
    </details>
  );
}
