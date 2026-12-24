// Every index in PRD 4.3. Safe to run again.
import "server-only";
import type { Db, IndexDescription } from "mongodb";

export async function createIndexes(db: Db) {
  const expiry: IndexDescription = { key: { expiresAt: 1 }, expireAfterSeconds: 0 };
  const submissions: IndexDescription[] = [
    { key: { submissionId: 1 }, unique: true },
    { key: { status: 1, createdAt: -1 } },
    expiry,
  ];

  await db.collection("quoteRequests").createIndexes(submissions);
  await db.collection("applications").createIndexes(submissions);
  await db.collection("files").createIndexes([{ key: { ownerId: 1 } }, expiry]);
  await db.collection("adminUsers").createIndexes([{ key: { email: 1 }, unique: true }]);
  for (const name of ["adminSessions", "passwordLinks"]) {
    await db.collection(name).createIndexes([{ key: { tokenHash: 1 }, unique: true }, { key: { userId: 1 } }, expiry]);
  }
  await db.collection("rateLimits").createIndexes([{ key: { key: 1 }, unique: true }, expiry]);
}
