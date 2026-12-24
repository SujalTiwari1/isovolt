import Link from "next/link";
import { copy, footerLinks } from "@/lib/copy";
import { Logo } from "./Logo";

export function SiteFooter() {
  return (
    <footer className="bg-yellow">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-4 px-6 py-7">
        <Logo width={150} height={40} />
        <nav aria-label={copy.footerNavLabel} className="flex flex-wrap gap-x-[26px] text-base font-semibold">
          {footerLinks.map((link) => (
            <Link key={link.href} href={link.href} className="flex min-h-11 min-w-11 items-center">
              {link.label}
            </Link>
          ))}
        </nav>
        <span lang="ar" dir="rtl" className="font-arabic text-lg">
          {copy.companyNameArabic}
        </span>
      </div>
    </footer>
  );
}
