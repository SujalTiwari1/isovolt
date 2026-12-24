"use client";

import { copy } from "@/lib/copy";

export default function SiteError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div role="alert" className="mx-auto max-w-[1240px] px-6 py-16">
      <h1 className="text-[clamp(28px,3vw,40px)] leading-tight font-extrabold">{copy.error.title}</h1>
      <p className="mt-4">{copy.error.body}</p>
      <button type="button" onClick={reset} className="mt-4 min-h-11 cursor-pointer rounded bg-navy px-5 font-semibold text-white">
        {copy.error.retry}
      </button>
    </div>
  );
}
