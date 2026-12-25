export function JsonLd({ data }: { data: object }) {
  // "<" is escaped so that text from the CMS cannot close the script.
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
