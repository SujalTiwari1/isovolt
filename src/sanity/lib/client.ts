import { createClient } from "next-sanity";
import { publicEnv } from "@/lib/env";

const env = publicEnv();

export const client = createClient({
  projectId: env.NEXT_PUBLIC_SANITY_PROJECT_ID,
  dataset: env.NEXT_PUBLIC_SANITY_DATASET,
  apiVersion: env.NEXT_PUBLIC_SANITY_API_VERSION,
  // Pages are cached and refreshed by tag, so read fresh data from the API.
  useCdn: false,
});
