import type { SchemaTypeDefinition } from "sanity";
import { category } from "./category";
import { job } from "./job";
import { page } from "./page";
import { product } from "./product";
import { imageWithAlt, richText, seo } from "./shared";
import { siteSettings } from "./siteSettings";

export const schema: { types: SchemaTypeDefinition[] } = {
  types: [category, product, job, page, siteSettings, imageWithAlt, richText, seo],
};
