import { defineArrayMember, defineField, defineType } from "sanity";
import { checkSizeValues, checkUniqueKeys } from "../validation";
import { languageField, orderField, seoField, slugField } from "./shared";

const englishKey = (description: string) =>
  defineField({
    name: "key",
    title: "Key",
    description,
    type: "string",
    validation: (rule) =>
      rule.required().regex(/^[a-zA-Z0-9-]+$/).error("Use English letters, numbers and hyphens only."),
  });

const column = defineArrayMember({
  name: "column",
  title: "Column",
  type: "object",
  fields: [
    englishKey("A short code that links values to this column, such as height. Do not change it later."),
    defineField({ name: "label", title: "Heading", type: "string", validation: (rule) => rule.required() }),
    defineField({ name: "unit", title: "Unit", description: "Such as mm or V.", type: "string" }),
  ],
  preview: { select: { title: "label", subtitle: "unit" } },
});

const sizeValue = defineArrayMember({
  name: "sizeValue",
  title: "Value",
  type: "object",
  fields: [
    defineField({
      name: "columnKey",
      title: "Column key",
      description: "The key of one of the table columns above.",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({ name: "value", title: "Value", type: "string", validation: (rule) => rule.required() }),
  ],
  preview: { select: { title: "value", subtitle: "columnKey" } },
});

const size = defineArrayMember({
  name: "size",
  title: "Size",
  type: "object",
  fields: [
    englishKey(
      "Unique name for this size, such as conical-insulators-co-1011. It is used in links, so do not change it later.",
    ),
    defineField({ name: "partNumber", title: "Part number", type: "string", validation: (rule) => rule.required() }),
    defineField({ name: "values", title: "Table values", type: "array", of: [sizeValue] }),
    defineField({ name: "heightMm", title: "Height in mm", description: "A number, used to tell sizes apart.", type: "number" }),
    defineField({ name: "thread", title: "Thread", description: "Such as M8.", type: "string" }),
    defineField({ name: "voltageAc", title: "AC voltage", description: "A number in volts.", type: "number" }),
  ],
  preview: { select: { title: "partNumber", subtitle: "key" } },
});

export const product = defineType({
  name: "product",
  title: "Product",
  type: "document",
  fields: [
    defineField({ name: "name", title: "Name", type: "string", validation: (rule) => rule.required() }),
    slugField("name"),
    defineField({
      name: "category",
      title: "Category",
      type: "reference",
      to: [{ type: "category" }],
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "shortSpec",
      title: "Short summary",
      description: "One line shown on the product card, such as \"11 sizes, 25 to 110 mm high\".",
      type: "string",
    }),
    defineField({ name: "description", title: "Description", type: "richText" }),
    defineField({
      name: "images",
      title: "Photos",
      description: "The first photo is the main one.",
      type: "array",
      of: [defineArrayMember({ type: "imageWithAlt" })],
      validation: (rule) => rule.required().min(1).error("Add a main photo."),
    }),
    defineField({
      name: "drawing",
      title: "Dimension drawing",
      type: "imageWithAlt",
      // Optional: the required-asset rule applies only once a drawing is started.
      validation: (rule) => rule.custom((value) => (value && !(value as { asset?: unknown }).asset ? "Upload the drawing or remove it." : true)),
    }),
    defineField({
      name: "columns",
      title: "Table columns",
      description: "The measurements this product's table shows. Leave empty to list part numbers only.",
      type: "array",
      of: [column],
      validation: (rule) => rule.custom((columns) => checkUniqueKeys(columns as { key?: string }[] | undefined)),
    }),
    defineField({
      name: "sizes",
      title: "Sizes",
      type: "array",
      of: [size],
      validation: (rule) =>
        rule.custom((sizes, context) => {
          const list = sizes as Parameters<typeof checkSizeValues>[0];
          const columns = context.document?.columns as { key?: string }[] | undefined;
          const unique = checkUniqueKeys(list);
          return unique === true ? checkSizeValues(list, columns) : unique;
        }),
    }),
    defineField({ name: "notes", title: "Notes", type: "array", of: [defineArrayMember({ type: "string" })] }),
    orderField,
    seoField,
    languageField,
  ],
  orderings: [{ name: "order", title: "Position", by: [{ field: "order", direction: "asc" }] }],
  preview: { select: { title: "name", subtitle: "shortSpec", media: "images.0" } },
});
