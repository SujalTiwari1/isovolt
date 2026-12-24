"use client";

/** Configuration for Sanity Studio, mounted at src/app/studio/[[...tool]]/page.tsx. */
import { visionTool } from "@sanity/vision";
import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";

import { publicEnv } from "./src/lib/env";
import { schema } from "./src/sanity/schemaTypes";
import { structure } from "./src/sanity/structure";

const env = publicEnv();

export default defineConfig({
  basePath: "/studio",
  projectId: env.NEXT_PUBLIC_SANITY_PROJECT_ID,
  dataset: env.NEXT_PUBLIC_SANITY_DATASET,
  schema: {
    ...schema,
    // Site settings is a single document: no "create another".
    templates: (templates) => templates.filter((template) => template.schemaType !== "siteSettings"),
  },
  document: {
    actions: (actions, { schemaType }) =>
      schemaType === "siteSettings"
        ? actions.filter((action) => !["duplicate", "delete", "unpublish"].includes(action.action ?? ""))
        : actions,
  },
  plugins: [
    structureTool({ structure }),
    // Vision is for querying with GROQ from inside the Studio.
    visionTool({ defaultApiVersion: env.NEXT_PUBLIC_SANITY_API_VERSION }),
  ],
});
