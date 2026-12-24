import Image, { type ImageProps } from "next/image";

/** The only image component. */
export function SiteImage({ alt, ...props }: ImageProps) {
  return <Image alt={alt} {...props} />;
}
