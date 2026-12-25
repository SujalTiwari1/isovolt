import { ContentPage } from "@/features/pages/ContentPage";
import { editableMetadata } from "@/features/seo/metadata";
import { copy } from "@/lib/copy";

export const generateMetadata = () =>
  editableMetadata("about", { path: "/about", title: copy.nav.about, description: copy.about.pageDescription });

export default function AboutPage() {
  return <ContentPage slug="about" title={copy.nav.about} fallback={copy.about.sections} />;
}
