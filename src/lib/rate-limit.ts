// Fixed one-hour windows. Only a keyed hash of the address is stored (SEC-3).
import "server-only";
import { createHmac } from "node:crypto";
import type { Db } from "mongodb";

const HOUR = 3_600_000;

export async function allowRequest(db: Db, form: string, ip: string, secret: string, limit = 5) {
  const window = Math.floor(Date.now() / HOUR);
  const hash = createHmac("sha256", secret).update(ip).digest("hex");

  const entry = await db.collection<{ key: string; count: number; expiresAt: Date }>("rateLimits").findOneAndUpdate(
    { key: `${form}:${window}:${hash}` },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((window + 1) * HOUR) } },
    { upsert: true, returnDocument: "after" },
  );
  return (entry?.count ?? 1) <= limit;
}

/** Forgets the current window, for example after a successful sign-in. */
export async function clearLimit(db: Db, form: string, ip: string, secret: string) {
  const window = Math.floor(Date.now() / HOUR);
  const hash = createHmac("sha256", secret).update(ip).digest("hex");
  await db.collection("rateLimits").deleteOne({ key: `${form}:${window}:${hash}` });
}
