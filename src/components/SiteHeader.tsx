import Link from "next/link";
import { copy, mainLinks, quoteHref } from "@/lib/copy";
import { Logo } from "./Logo";
import { MobileMenu } from "./MobileMenu";
import { NavLink } from "./NavLink";

export function SiteHeader() {
  return (
    <header>
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-x-8 gap-y-3 px-6 py-[18px]">
        <Link href="/" aria-label={copy.homeLinkLabel} className="flex">
          <Logo width={172} height={46} />
        </Link>
        <nav aria-label={copy.mainNavLabel} className="hidden items-center gap-x-[26px] text-base font-semibold md:flex">
          {mainLinks.map((link) => (
            <NavLink
              key={link.href}
              href={link.href}
              className="flex min-h-11 items-center border-b-[3px] border-transparent pt-[3px] hover:text-alert aria-[current=page]:border-yellow"
            >
              {link.label}
            </NavLink>
          ))}
          <Link href={quoteHref} className="flex min-h-12 items-center rounded bg-navy px-5 text-white">
            {copy.nav.quote}
          </Link>
        </nav>
        <MobileMenu />
      </div>
    </header>
  );
}
