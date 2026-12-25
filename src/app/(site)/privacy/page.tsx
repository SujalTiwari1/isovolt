import { ContentPage } from "@/features/pages/ContentPage";
import { privacySections } from "@/features/pages/privacy";
import { editableMetadata } from "@/features/seo/metadata";
import { copy } from "@/lib/copy";
import { quoteEnv } from "@/lib/env";

export const generateMetadata = () =>
  editableMetadata("privacy", { path: "/privacy", title: copy.nav.privacy, description: copy.privacy.pageDescription });

export default function PrivacyPage() {
  const env = quoteEnv();
  const sections = privacySections({
    quote: env.RETENTION_QUOTE_DAYS,
    drawing: env.RETENTION_DRAWING_DAYS,
    application: env.RETENTION_APPLICATION_DAYS,
  });
  return <ContentPage slug="privacy" title={copy.nav.privacy} fallback={sections} />;
}
