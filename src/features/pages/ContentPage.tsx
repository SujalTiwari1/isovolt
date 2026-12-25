import { PortableText, type PortableTextBlock } from "next-sanity";
import { getPage } from "@/sanity/queries";

export type Section = { readonly heading: string; readonly body: readonly string[] };

/** A text page: the editor's version if there is one, otherwise the built-in text. */
export async function ContentPage({ slug, title, fallback }: { slug: string; title: string; fallback: readonly Section[] }) {
  const page = await getPage(slug);
  const sections: readonly { heading?: string; body?: PortableTextBlock[] | readonly string[] }[] = page?.sections?.length
    ? page.sections
    : fallback;

  return (
    <div className="mx-auto max-w-[760px] px-6 pt-12 pb-24">
      <h1 className="text-[clamp(28px,3vw,40px)] leading-tight font-extrabold break-words">{page?.title || title}</h1>
      {sections.map((section, index) => (
        <section key={index} className="mt-8">
          {section.heading && <h2 className="text-2xl font-extrabold">{section.heading}</h2>}
          <div className="mt-3 space-y-3">
            {section.body?.every((item) => typeof item === "string") ? (
              section.body.map((paragraph) => <p key={paragraph}>{paragraph}</p>)
            ) : (
              <PortableText value={section.body as PortableTextBlock[]} />
            )}
          </div>
        </section>
      ))}
    </div>
  );
}
