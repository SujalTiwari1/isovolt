"use client";

import Link from "next/link";
import { SiteImage } from "@/components/SiteImage";
import { copy, quoteHref } from "@/lib/copy";
import { searchProducts } from "./search";
import type { CatalogueProduct, CategoryRef } from "./types";

export function SearchBox({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <div role="search" className="w-full max-w-[480px]">
      <label htmlFor="catalogue-search" className="mb-2 block font-bold">{copy.catalogue.searchLabel}</label>
      <input
        id="catalogue-search"
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={copy.catalogue.searchPlaceholder}
        className="w-full rounded border-2 border-navy bg-white px-[18px] py-4 text-[17px]"
      />
    </div>
  );
}

export function CategoryFilter(props: { categories: CategoryRef[]; active: string; onChange: (slug: string) => void }) {
  const options = [{ slug: "all", name: copy.catalogue.all }, ...props.categories];
  return (
    <div role="group" aria-label={copy.catalogue.filterLabel} className="flex flex-wrap gap-2">
      {options.map((option) => (
        <button
          key={option.slug}
          type="button"
          aria-pressed={props.active === option.slug}
          onClick={() => props.onChange(option.slug)}
          className="min-h-11 cursor-pointer rounded border-[1.5px] border-navy bg-white px-[18px] text-base font-semibold aria-pressed:bg-navy aria-pressed:text-white"
        >
          {option.name}
        </button>
      ))}
    </div>
  );
}

export function ProductGrid(props: {
  products: CatalogueProduct[];
  query: string;
  category: string;
  /** Where the grid is at the top of the page, its first pictures load at once. */
  atTop?: boolean;
}) {
  const results = searchProducts(props.products, props.query, props.category);

  if (results.length === 0) {
    return (
      <div role="status" className="rounded-md bg-mist p-6">
        <p>{props.products.length === 0 ? copy.catalogue.empty : copy.catalogue.noMatches}</p>
        <Link href={quoteHref} className="inline-flex min-h-11 items-center font-semibold underline">
          {copy.nav.quote}
        </Link>
      </div>
    );
  }

  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(max(150px,17%),1fr))] gap-5">
      {results.map(({ product, match }, index) => (
        <li key={product.slug} className="flex">
          <Link
            href={`/products/${product.slug}${match ? `#${match.key}` : ""}`}
            className="flex w-full flex-col overflow-hidden rounded-md border border-line bg-white"
          >
            <span className="flex h-[210px] items-center justify-center bg-mist p-[22px]">
              {product.image && (
                <SiteImage
                  src={product.image.url}
                  alt=""
                  width={240}
                  height={240}
                  // Never shown larger than 166 px.
                  sizes="180px"
                  loading={props.atTop && index < 4 ? "eager" : "lazy"}
                  fetchPriority={props.atTop && index < 2 ? "high" : "auto"}
                  className="max-h-[166px] w-auto max-w-full object-contain"
                />
              )}
            </span>
            <span className="block px-[18px] pt-4 pb-5">
              <strong className="block text-lg leading-tight break-words">{product.name}</strong>
              {product.shortSpec && <span className="mt-1.5 block text-base text-muted">{product.shortSpec}</span>}
              {match && <span className="mt-1.5 block text-base font-semibold">{match.partNumber}</span>}
            </span>
          </Link>
        </li>
      ))}
      <li className="flex">
        <Link href={quoteHref} className="flex min-h-[210px] w-full flex-col justify-end gap-2 rounded-md bg-yellow px-[18px] py-5">
          <strong className="text-[22px] leading-tight">{copy.catalogue.customTitle}</strong>
          <span className="text-base">{copy.catalogue.customBody}</span>
        </Link>
      </li>
    </ul>
  );
}
