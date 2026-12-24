import { copy } from "@/lib/copy";
import { SiteImage } from "./SiteImage";

export function Logo({ width, height }: { width: number; height: number }) {
  return <SiteImage src="/brand/logo.svg" alt={copy.logoAlt} width={width} height={height} unoptimized />;
}
