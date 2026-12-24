"use client";

import { useState } from "react";
import { copy } from "@/lib/copy";
import { CategoryFilter, ProductGrid, SearchBox } from "./parts";
import type { CatalogueProduct, CategoryRef } from "./types";

type Props = {
  products: CatalogueProduct[];
  categories: CategoryRef[];
  headline: string;
  intro: string;
  pictures: React.ReactNode;
};

/** The banner search and the product range below it share one state. */
export function HomeCatalogue({ products, categories, headline, intro, pictures }: Props) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");

  return (
    <>
      <section className="bg-yellow">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-end gap-x-10 gap-y-8 px-6 pt-16">
          <div className="min-w-0 flex-[1_1_440px] pb-16 max-md:pb-0">
            <h1 className="text-[clamp(36px,4.4vw,58px)] leading-[1.06] font-extrabold tracking-[-0.02em] text-balance">
              {headline}
            </h1>
            <p className="mt-5 mb-7 max-w-[32em] text-[19px]">{intro}</p>
            <SearchBox value={query} onChange={setQuery} />
          </div>
          {pictures}
        </div>
      </section>
      <section aria-labelledby="range" className="mx-auto max-w-[1240px] px-6 pt-16 pb-20">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-5">
          <h2 id="range" className="text-[clamp(28px,3vw,40px)] leading-tight font-extrabold">{copy.catalogue.range}</h2>
          <CategoryFilter categories={categories} active={category} onChange={setCategory} />
        </div>
        <ProductGrid products={products} query={query} category={category} />
      </section>
    </>
  );
}
