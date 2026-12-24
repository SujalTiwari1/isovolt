import { defineArrayMember, defineField, defineType } from "sanity";
import { languageField, seoField, slugField } from "./shared";

export const page = defineType({
  name: "page",
  title: "Page",
  type: "document",
  fields: [
    defineField({ name: "title", title: "Title", type: "string", validation: (rule) => rule.required() }),
    slugField("title"),
    defineField({
      name: "sections",
      title: "Sections",
      type: "array",
      of: [
        defineArrayMember({
          name: "section",
          title: "Section",
          type: "object",
          fields: [
            defineField({ name: "heading", title: "Heading", type: "string" }),
            defineField({ name: "body", title: "Text", type: "richText" }),
          ],
          preview: { select: { title: "heading" } },
        }),
      ],
    }),
    seoField,
    languageField,
  ],
});
