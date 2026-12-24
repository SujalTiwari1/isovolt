// Loads data/products.json into the development dataset. Safe to run again:
// it updates the same documents and leaves other fields and documents alone.
import { createReadStream } from "node:fs";
import { readFile } from "node:fs/promises";
import { basename } from "node:path";
import { createClient } from "next-sanity";
import { seedEnv } from "../src/lib/env.ts";
import { assertDevelopmentDataset, buildDocuments, buildSiteSettings, type CatalogueData } from "./seed-documents.ts";

const env = seedEnv();
assertDevelopmentDataset(env.NEXT_PUBLIC_SANITY_DATASET);

const client = createClient({
  projectId: env.NEXT_PUBLIC_SANITY_PROJECT_ID,
  dataset: env.NEXT_PUBLIC_SANITY_DATASET,
  apiVersion: env.NEXT_PUBLIC_SANITY_API_VERSION,
  token: env.SANITY_WRITE_TOKEN,
  useCdn: false,
});

const data: CatalogueData = JSON.parse(await readFile("data/products.json", "utf8"));

// Sanity names an asset after its content, so uploading again adds no copies.
async function upload(path: string) {
  const asset = await client.assets.upload("image", createReadStream(path), { filename: basename(path) });
  console.log(`Uploaded ${path}`);
  return asset._id;
}

const assets: Record<string, string> = {};
for (const path of new Set(data.products.map((product) => product.image))) {
  assets[path] = await upload(path);
}

const settings = buildSiteSettings({
  hero: [await upload("design/assets/epoxy.png"), await upload("design/assets/oct.png"), await upload("design/assets/conical.png")],
  support: await upload("design/assets/photo.jpg"),
});

const transaction = client.transaction();
for (const document of buildDocuments(data, assets)) {
  const { _id, _type, ...fields } = document;
  transaction.createIfNotExists({ _id, _type }).patch(_id, (patch) => patch.set(fields));
}
// Only fills empty fields, so that the client's own pictures are never replaced.
const { _id, _type, language, home } = settings;
transaction
  .createIfNotExists({ _id, _type, language })
  .patch(_id, (patch) => patch.setIfMissing({ home: {} }))
  .patch(_id, (patch) =>
    patch.setIfMissing({ "home.heroImages": home.heroImages, "home.supportImage": home.supportImage }),
  );
await transaction.commit();

console.log(`Seeded ${data.categories.length} categories and ${data.products.length} products into "${env.NEXT_PUBLIC_SANITY_DATASET}".`);

console.log("\nFor the client to review (not uploaded):");
for (const product of data.products) {
  for (const note of product.needsClientReview ?? []) console.log(`- ${product.name}: ${note}`);
}
