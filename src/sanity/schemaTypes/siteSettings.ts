import { defineArrayMember, defineField, defineType } from "sanity";
import { languageField, seoField } from "./shared";

export const siteSettings = defineType({
  name: "siteSettings",
  title: "Site settings",
  type: "document",
  // Everything here is public. Never add alert addresses or other private data.
  fields: [
    defineField({ name: "companyName", title: "Company name", type: "string" }),
    defineField({ name: "address", title: "Address", type: "text", rows: 4 }),
    defineField({ name: "phone", title: "Phone", description: "Shown on the website.", type: "string" }),
    defineField({ name: "whatsapp", title: "WhatsApp number", description: "Shown on the website.", type: "string" }),
    defineField({ name: "email", title: "Public email", description: "Shown on the website.", type: "string", validation: (rule) => rule.email() }),
    defineField({ name: "mapLink", title: "Map link", type: "url" }),
    defineField({
      name: "socialLinks",
      title: "Social media links",
      type: "array",
      of: [
        defineArrayMember({
          name: "socialLink",
          title: "Link",
          type: "object",
          fields: [
            defineField({ name: "label", title: "Name", type: "string", validation: (rule) => rule.required() }),
            defineField({ name: "url", title: "Address", type: "url", validation: (rule) => rule.required() }),
          ],
        }),
      ],
    }),
    defineField({
      name: "home",
      title: "Home page text",
      type: "object",
      fields: [
        defineField({ name: "headline", title: "Main heading", type: "string" }),
        defineField({ name: "intro", title: "Text under the heading", type: "text", rows: 3 }),
        defineField({ name: "supportHeading", title: "Technical support heading", type: "string" }),
        defineField({ name: "supportText", title: "Technical support text", type: "text", rows: 4 }),
        defineField({
          name: "heroImages",
          title: "Banner pictures",
          description: "Up to three product pictures with a clear background, shown left to right.",
          type: "array",
          of: [defineArrayMember({ type: "imageWithAlt" })],
          validation: (rule) => rule.max(3),
        }),
        defineField({
          name: "supportImage",
          title: "Technical support picture",
          type: "imageWithAlt",
          validation: (rule) => rule.custom((value) => (value && !(value as { asset?: unknown }).asset ? "Upload the picture or remove it." : true)),
        }),
      ],
    }),
    defineField({
      name: "privacyVersion",
      title: "Privacy text version",
      description: "Change this whenever the privacy page changes, such as 2026-12-24. It is stored with each application.",
      type: "string",
    }),
    seoField,
    languageField,
  ],
  preview: { prepare: () => ({ title: "Site settings" }) },
});
