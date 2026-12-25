"use client";

// The /products page keeps the search and filter in the URL (CAT-6).
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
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
      <ProductGrid products={products} query={query} category={category} atTop />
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

// Reads the address in its own Suspense boundary. Were the list inside it, React
// would replace the server's cards, and their pictures, when JavaScript loads.
function ReadAddress({ onChange }: { onChange: (search: string) => void }) {
  const search = useSearchParams().toString();
  useEffect(() => onChange(search), [search, onChange]);
  return null;
}

export function ProductsCatalogue(props: Props) {
  // Empty at first, which is the prerendered HTML: every card (CAT-8).
  const [search, setSearch] = useState("");
  const params = new URLSearchParams(search);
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
    <>
      <Suspense>
        <ReadAddress onChange={setSearch} />
      </Suspense>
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
    </>
  );
}
