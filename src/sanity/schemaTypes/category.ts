import { defineField, defineType } from "sanity";
import { languageField, orderField, slugField } from "./shared";

export const category = defineType({
  name: "category",
  title: "Category",
  type: "document",
  fields: [
    defineField({ name: "name", title: "Name", type: "string", validation: (rule) => rule.required() }),
    slugField("name"),
    orderField,
    languageField,
  ],
  orderings: [{ name: "order", title: "Position", by: [{ field: "order", direction: "asc" }] }],
});
