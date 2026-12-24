// The "Request a quote" block of the design: contact details beside the form.
import { copy } from "@/lib/copy";
import { quoteEnv } from "@/lib/env";
import { getContactDetails } from "@/sanity/queries";
import { QuoteForm, type QuoteChoice } from "./QuoteForm";

type Props = { choices?: QuoteChoice[]; selected?: QuoteChoice[]; heading?: "h1" | "h2" };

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
          <span className="mt-4 block break-words">{fallback.phone}: {details?.phone || "[PHONE]"}</span>
          <span className="block break-words">{fallback.whatsapp}: {details?.whatsapp || "[WHATSAPP]"}</span>
          <span className="block break-words">{fallback.email}: {details?.email || "[EMAIL]"}</span>
        </address>
      </div>
      <div className="min-w-0 flex-[1_1_520px]">
        <QuoteForm siteKey={quoteEnv().NEXT_PUBLIC_TURNSTILE_SITE_KEY} choices={choices} selected={selected} />
      </div>
    </section>
  );
}
