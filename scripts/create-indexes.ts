// Creates the MongoDB indexes. Run with `npm run db:indexes`.
import { MongoClient } from "mongodb";
import { quoteEnv } from "../src/lib/env.ts";
import { createIndexes } from "../src/server/db/indexes.ts";

const env = quoteEnv();
const client = new MongoClient(env.MONGODB_URI);
try {
  await createIndexes(client.db(env.MONGODB_DB));
  console.log(`Indexes are ready in the "${env.MONGODB_DB}" database.`);
} finally {
  await client.close();
}
