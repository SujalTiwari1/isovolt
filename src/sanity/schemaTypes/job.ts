import { defineField, defineType } from "sanity";
import { languageField, seoField, slugField } from "./shared";

export const job = defineType({
  name: "job",
  title: "Job opening",
  type: "document",
  fields: [
    defineField({ name: "title", title: "Job title", type: "string", validation: (rule) => rule.required() }),
    slugField("title"),
    defineField({ name: "location", title: "Location", type: "string", validation: (rule) => rule.required() }),
    defineField({
      name: "employmentType",
      title: "Employment type",
      type: "string",
      options: { list: ["Full time", "Part time", "Contract", "Internship"] },
      validation: (rule) => rule.required(),
    }),
    defineField({ name: "description", title: "Description", type: "richText", validation: (rule) => rule.required() }),
    defineField({ name: "requirements", title: "Requirements", type: "richText" }),
    defineField({
      name: "postedAt",
      title: "Date posted",
      type: "date",
      initialValue: () => new Date().toISOString().slice(0, 10),
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "closingDate",
      title: "Closing date",
      description: "The last day to apply. Leave empty to keep the job open until you switch it off.",
      type: "date",
    }),
    defineField({
      name: "isOpen",
      title: "Accepting applications",
      description: "Switch off to close the job straight away.",
      type: "boolean",
      initialValue: true,
    }),
    seoField,
    languageField,
  ],
  preview: { select: { title: "title", subtitle: "location" } },
});
