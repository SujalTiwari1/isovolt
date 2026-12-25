// One MongoDB client, reused across requests and hot reloads.
import "server-only";
import { MongoClient } from "mongodb";
import { quoteEnv } from "@/lib/env";

const shared = globalThis as typeof globalThis & { mongoClient?: MongoClient };

export function getDb() {
  const env = quoteEnv();
  // The driver connects on first use.
  shared.mongoClient ??= new MongoClient(env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
  return { client: shared.mongoClient, db: shared.mongoClient.db(env.MONGODB_DB) };
}
