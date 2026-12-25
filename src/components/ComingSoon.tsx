import Link from "next/link";
import { copy, quoteHref } from "@/lib/copy";

/** Stands in for a menu page until its milestone builds it. */
export function ComingSoon({ title }: { title: string }) {
  const link = "inline-flex min-h-11 items-center font-semibold underline";
  return (
    <div className="mx-auto max-w-[1240px] px-6 pt-16 pb-28">
      <h1 className="text-[clamp(28px,3vw,40px)] leading-tight font-extrabold">{title}</h1>
      <p className="mt-4 text-[19px]">{copy.comingSoon}</p>
      <p className="mt-6 flex flex-wrap gap-x-8">
        <Link href="/products" className={link}>{copy.notFound.products}</Link>
        <Link href={quoteHref} className={link}>{copy.notFound.contact}</Link>
      </p>
    </div>
  );
}
