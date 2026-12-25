// The draft privacy text (PRD 6.2). It describes what this code does, so change
// both together. The client must confirm it before launch (SEC-9).
import { copy } from "@/lib/copy";
import type { Section } from "./ContentPage";

export function privacySections(days: { quote: number; drawing: number; application: number }): Section[] {
  const fill = (text: string) =>
    text.replace(/\{(quote|drawing|application)\}/g, (_, key: keyof typeof days) => String(days[key]));

  return copy.privacy.sections.map((section) => ({ heading: section.heading, body: section.body.map(fill) }));
}
