import type { Metadata } from "next";
import { ComingSoon } from "@/components/ComingSoon";
import { copy } from "@/lib/copy";

// Not to be indexed while it has no content.
export const metadata: Metadata = { title: copy.nav.careers, robots: { index: false } };

export default function CareersPage() {
  return <ComingSoon title={copy.nav.careers} />;
}
