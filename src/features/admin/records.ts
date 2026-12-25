// Quote requests and applications. Callers must have called requireAdmin().
import "server-only";
import { ObjectId } from "mongodb";
import { deleteFile, findFileDetails } from "@/lib/files/store";
import { getDb } from "@/server/db/client";

export const kinds = { "quote-requests": "quoteRequests", applications: "applications" } as const;
export type Kind = keyof typeof kinds;
export const isKind = (value: string): value is Kind => Object.hasOwn(kinds, value);

export const statuses = ["new", "in progress", "closed"] as const;
export type Status = (typeof statuses)[number];
export const isStatus = (value: unknown): value is Status => statuses.includes(value as Status);

export const PAGE_SIZE = 25;

export type AdminRecord = {
  _id: ObjectId;
  name: string;
  email: string;
  mobile?: string;
  company?: string;
  message?: string;
  coverNote?: string;
  jobTitle?: string;
  consentAt?: Date;
  privacyVersion?: string;
  items?: { sizeKey: string; productName: string; partNumber: string; heightMm?: number; quantity?: number }[];
  fileId?: ObjectId;
  status: Status;
  emailStatus: "pending" | "sent" | "failed";
  createdAt: Date;
  expiresAt: Date;
};

const collection = (kind: Kind) => getDb().db.collection<AdminRecord>(kinds[kind]);

export async function listRecords(kind: Kind, status: Status | undefined, page: number) {
  const filter = status ? { status } : {};
  const [records, total] = await Promise.all([
    collection(kind)
      .find(filter, { projection: { name: 1, email: 1, jobTitle: 1, status: 1, emailStatus: 1, createdAt: 1 } })
      .sort({ createdAt: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .toArray(),
    collection(kind).countDocuments(filter),
  ]);
  return { records, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

export async function getRecord(kind: Kind, id: string) {
  if (!ObjectId.isValid(id)) return null;
  const record = await collection(kind).findOne({ _id: new ObjectId(id) });
  if (!record) return null;
  const file = record.fileId ? await findFileDetails(getDb().db, record.fileId) : null;
  return { record, file };
}

export async function setStatus(kind: Kind, id: string, status: Status) {
  if (!ObjectId.isValid(id)) return;
  await collection(kind).updateOne({ _id: new ObjectId(id) }, { $set: { status } });
}

/** Removes the record and its file together (ADMIN-5). */
export async function deleteRecord(kind: Kind, id: string) {
  if (!ObjectId.isValid(id)) return;
  const { client, db } = getDb();
  await client.withSession((session) =>
    session.withTransaction(async () => {
      const record = await collection(kind).findOneAndDelete({ _id: new ObjectId(id) }, { session });
      if (record?.fileId) await deleteFile(db, session, record.fileId);
    }),
  );
}
