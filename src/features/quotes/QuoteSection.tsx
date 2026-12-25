// The "Request a quote" block of the design: contact details beside the form.
import { copy } from "@/lib/copy";
import { quoteEnv } from "@/lib/env";
import { getContactDetails } from "@/sanity/queries";
import { QuoteForm, type QuoteChoice } from "./QuoteForm";

type Props = { choices?: QuoteChoice[]; selected?: QuoteChoice[]; heading?: "h1" | "h2" };

/** A link once the client gives the real value, and the placeholder until then. */
function Value({ text, placeholder, href }: { text?: string; placeholder: string; href: (value: string) => string }) {
  return text ? <a href={href(text)} className="underline">{text}</a> : placeholder;
}

export async function QuoteSection({ choices, selected, heading: Heading = "h2" }: Props) {
  const details = await getContactDetails();
  const fallback = copy.contact;

  return (
    <section id="quote" aria-labelledby="quote-title" className="mx-auto flex max-w-[1240px] flex-wrap gap-x-16 gap-y-10 px-6 pt-[72px] pb-20">
      <div className="min-w-0 flex-[1_1_320px]">
        <Heading id="quote-title" className="mb-5 text-[clamp(28px,3vw,40px)] leading-tight font-extrabold">
          {copy.nav.quote}
        </Heading>
        <address className="not-italic">
          <strong className="block">{details?.companyName || fallback.companyName}</strong>
          <span className="block whitespace-pre-line">{details?.address || fallback.address}</span>
          <span className="mt-4 block break-words">
            {fallback.phone}: <Value text={details?.phone} placeholder="[PHONE]" href={(phone) => `tel:${phone.replace(/\s/g, "")}`} />
          </span>
          <span className="block break-words">
            {fallback.whatsapp}:{" "}
            <Value text={details?.whatsapp} placeholder="[WHATSAPP]" href={(number) => `https://wa.me/${number.replace(/\D/g, "")}`} />
          </span>
          <span className="block break-words">
            {fallback.email}: <Value text={details?.email} placeholder="[EMAIL]" href={(email) => `mailto:${email}`} />
          </span>
        </address>
        {details?.mapLink && (
          <a href={details.mapLink} target="_blank" rel="noreferrer" className="mt-2 inline-flex min-h-11 items-center font-semibold underline">
            {fallback.map}
          </a>
        )}
        {!!details?.socialLinks?.length && (
          <ul aria-label={fallback.social} className="flex flex-wrap gap-x-5">
            {details.socialLinks.map((link) => (
              <li key={link.url}>
                <a href={link.url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center font-semibold underline">
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="min-w-0 flex-[1_1_520px]">
        <QuoteForm siteKey={quoteEnv().NEXT_PUBLIC_TURNSTILE_SITE_KEY} choices={choices} selected={selected} />
      </div>
    </section>
  );
}
