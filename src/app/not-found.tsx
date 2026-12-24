import Link from "next/link";
import { SiteShell } from "@/components/SiteShell";
import { copy, quoteHref } from "@/lib/copy";

export default function NotFound() {
  return (
    <SiteShell>
      <div className="mx-auto max-w-[1240px] px-6 py-16">
        <h1 className="text-[clamp(28px,3vw,40px)] leading-tight font-extrabold">{copy.notFound.title}</h1>
        <p className="mt-4">{copy.notFound.body}</p>
        <p className="mt-4 flex flex-wrap gap-x-6 font-semibold underline">
          <Link href="/products" className="flex min-h-11 items-center">
            {copy.notFound.products}
          </Link>
          <Link href={quoteHref} className="flex min-h-11 items-center">
            {copy.notFound.contact}
          </Link>
        </p>
      </div>
    </SiteShell>
  );
}
