import { defineField, defineType } from "sanity";

/** Every document carries its language, so that Arabic can be added later (PRD 4.6). */
export const languageField = defineField({
  name: "language",
  type: "string",
  initialValue: "en",
  hidden: true,
  readOnly: true,
});

export const slugField = (source: string) =>
  defineField({
    name: "slug",
    title: "Web address",
    description: "The last part of the page's address. Press Generate. Changing it later breaks old links.",
    type: "slug",
    options: { source },
    validation: (rule) => rule.required(),
  });

export const orderField = defineField({
  name: "order",
  title: "Position in lists",
  description: "Lower numbers appear first. Leave gaps, such as 10, 20, 30.",
  type: "number",
});

export const seoField = defineField({
  name: "seo",
  title: "Search engines",
  type: "seo",
  options: { collapsible: true, collapsed: true },
});

export const seo = defineType({
  name: "seo",
  title: "Search engines",
  type: "object",
  fields: [
    defineField({
      name: "title",
      title: "Page title",
      description: "Shown in search results. If empty, the name is used.",
      type: "string",
      validation: (rule) => rule.max(60).warning("Search engines cut titles longer than about 60 characters."),
    }),
    defineField({
      name: "description",
      title: "Page description",
      description: "One or two sentences shown under the title in search results.",
      type: "text",
      rows: 3,
      validation: (rule) => rule.max(160).warning("Search engines cut descriptions longer than about 160 characters."),
    }),
  ],
});

export const imageWithAlt = defineType({
  name: "imageWithAlt",
  title: "Image",
  type: "image",
  options: { hotspot: true },
  fields: [
    defineField({
      name: "alt",
      title: "Description of the image",
      description: "Read aloud to people who cannot see it, such as \"Conical insulators\".",
      type: "string",
      validation: (rule) =>
        rule.custom((alt, context) =>
          (context.parent as { asset?: unknown } | undefined)?.asset && !alt?.trim()
            ? "Describe the image."
            : true,
        ),
    }),
  ],
  validation: (rule) => rule.assetRequired(),
});

export const richText = defineType({
  name: "richText",
  title: "Text",
  type: "array",
  of: [{ type: "block" }],
});
