"use client";

// The /products page keeps the search and filter in the URL (CAT-6).
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { CategoryFilter, ProductGrid, SearchBox } from "./parts";
import type { CatalogueProduct, CategoryRef } from "./types";

type Props = { products: CatalogueProduct[]; categories: CategoryRef[] };

type ViewProps = Props & {
  query: string;
  category: string;
  onQuery: (query: string) => void;
  onCategory: (category: string) => void;
};

function View({ products, categories, query, category, onQuery, onCategory }: ViewProps) {
  return (
    <>
      <div className="mb-7 flex flex-wrap items-end justify-between gap-5">
        <SearchBox value={query} onChange={onQuery} />
        <CategoryFilter categories={categories} active={category} onChange={onCategory} />
      </div>
      <ProductGrid products={products} query={query} category={category} />
    </>
  );
}

function address(query: string, category: string) {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (category !== "all") params.set("category", category);
  const search = params.toString();
  return search ? `?${search}` : window.location.pathname;
}

function FromUrl(props: Props) {
  const params = useSearchParams();
  const urlQuery = params.get("q") ?? "";
  const requested = params.get("category");
  const category = props.categories.some((c) => c.slug === requested) ? requested! : "all";

  // Local state keeps typing smooth. It follows the URL after back or forward.
  const [query, setQuery] = useState(urlQuery);
  const [seen, setSeen] = useState(urlQuery);
  if (seen !== urlQuery) {
    setSeen(urlQuery);
    setQuery(urlQuery);
  }

  return (
    <View
      {...props}
      query={query}
      category={category}
      // Typing replaces the history entry. Choosing a category adds one.
      onQuery={(next) => {
        setQuery(next);
        window.history.replaceState(null, "", address(next, category));
      }}
      onCategory={(next) => window.history.pushState(null, "", address(query, next))}
    />
  );
}

export function ProductsCatalogue(props: Props) {
  const ignore = () => {};
  return (
    // The fallback is the prerendered HTML: every card, without JavaScript (CAT-8).
    <Suspense fallback={<View {...props} query="" category="all" onQuery={ignore} onCategory={ignore} />}>
      <FromUrl {...props} />
    </Suspense>
  );
}
