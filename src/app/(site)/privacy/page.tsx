import type { Metadata } from "next";
import { ComingSoon } from "@/components/ComingSoon";
import { copy } from "@/lib/copy";

// Not to be indexed while it has no content.
export const metadata: Metadata = { title: copy.nav.privacy, robots: { index: false } };

export default function PrivacyPage() {
  return <ComingSoon title={copy.nav.privacy} />;
}
