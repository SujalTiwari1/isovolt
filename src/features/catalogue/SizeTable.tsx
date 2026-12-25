import Link from "next/link";
import { copy, quoteHref } from "@/lib/copy";
import type { Column, Size } from "./types";

type Props = {
  productSlug: string;
  columns: Column[];
  sizes: Size[];
  /** Off for the sample table on the home page. */
  actions?: boolean;
};

const heading = (column: Column) => (column.unit ? `${column.label} (${column.unit})` : column.label);

const quoteLink = (productSlug: string, sizeKey: string) =>
  `${quoteHref}?product=${encodeURIComponent(productSlug)}&size=${encodeURIComponent(sizeKey)}`;

function QuoteButton({ productSlug, size }: { productSlug: string; size: Size }) {
  return (
    <Link
      href={quoteLink(productSlug, size.key)}
      aria-label={`${copy.nav.quote}: ${size.partNumber}`}
      className="inline-flex min-h-11 items-center rounded border-[1.5px] border-navy px-3 text-sm font-semibold whitespace-nowrap"
    >
      {copy.nav.quote}
    </Link>
  );
}

export function SizeTable({ productSlug, columns, sizes, actions = true }: Props) {
  // PROD-4: without columns, list the part numbers.
  if (columns.length === 0) {
    return (
      <ul className="divide-y divide-line rounded-md border border-line bg-white">
        {sizes.map((size) => (
          <li
            key={size.key}
            id={actions ? size.key : undefined}
            className="flex flex-wrap items-center justify-between gap-3 px-4 py-2 target:bg-yellow/25"
          >
            <a href={`#${size.key}`} className="inline-flex min-h-11 items-center font-bold">
              {size.partNumber}
            </a>
            {actions && <QuoteButton productSlug={productSlug} size={size} />}
          </li>
        ))}
      </ul>
    );
  }

  // The sample on the home page is tighter, so that every column fits beside the text.
  const pad = actions ? "px-4 py-3.5" : "px-3 py-3";
  const cell = `border-b border-line ${pad} text-start max-md:whitespace-nowrap`;
  const head = `${pad} text-start align-bottom`;
  // The part number stays in view while a phone scrolls the other columns.
  const pinned = "max-md:sticky max-md:start-0 max-md:z-10";

  return (
    <>
    <p className="mb-2 text-[15px] text-muted md:hidden">{copy.product.swipe}</p>
    {/* Scrolls inside its own box on a phone (PROD-3). Focusable for keyboard users. */}
    <div role="region" aria-label={copy.product.sizes} tabIndex={0} className="relative overflow-x-auto">
      <table className={`w-full min-w-[520px] border-separate border-spacing-0 rounded-md bg-white tabular-nums ${actions ? "text-base" : "text-[15px]"}`}>
        <thead>
          <tr className="bg-navy text-white">
            <th scope="col" className={`${head} ${pinned} bg-navy`}>{copy.product.partNumber}</th>
            {columns.map((column) => (
              <th key={column.key} scope="col" className={head}>{heading(column)}</th>
            ))}
            {actions && (
              <th scope="col" className={pad}>
                <span className="sr-only">{copy.nav.quote}</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {sizes.map((size) => (
            <tr key={size.key} id={actions ? size.key : undefined} className="group scroll-mt-4 target:bg-yellow/25">
              <th scope="row" className={`${cell} ${pinned} bg-white font-bold whitespace-nowrap group-target:max-md:bg-[#fef0c3]`}>
                {actions ? (
                  <a href={`#${size.key}`} className="inline-flex min-h-11 items-center">{size.partNumber}</a>
                ) : (
                  size.partNumber
                )}
              </th>
              {columns.map((column) => (
                <td key={column.key} className={cell}>
                  {size.values?.find((value) => value.columnKey === column.key)?.value ?? "–"}
                </td>
              ))}
              {actions && (
                <td className={cell}>
                  <QuoteButton productSlug={productSlug} size={size} />
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    </>
  );
}
