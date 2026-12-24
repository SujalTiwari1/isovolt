import { createImageUrlBuilder, type SanityImageSource } from "@sanity/image-url";
import { publicEnv } from "@/lib/env";

const env = publicEnv();
const builder = createImageUrlBuilder({
  projectId: env.NEXT_PUBLIC_SANITY_PROJECT_ID,
  dataset: env.NEXT_PUBLIC_SANITY_DATASET,
});

export const urlFor = (source: SanityImageSource) => builder.image(source);
