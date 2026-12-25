// The only code that stores or reads private files.
import "server-only";
import { createHash } from "node:crypto";
import { Binary, type ClientSession, type Db, type ObjectId } from "mongodb";
import { cleanFileName } from "./type";

export type StoredFile = {
  _id: ObjectId;
  originalName: string;
  contentType: string;
  size: number;
  sha256: string;
  data: Binary;
  ownerCollection: "quoteRequests" | "applications";
  ownerId: ObjectId;
  createdAt: Date;
  expiresAt: Date;
};

type NewFile = Pick<StoredFile, "_id" | "contentType" | "ownerCollection" | "ownerId" | "createdAt" | "expiresAt"> & {
  name: string;
  bytes: Uint8Array;
};

export async function storeFile(db: Db, session: ClientSession, { name, bytes, ...file }: NewFile) {
  await db.collection<StoredFile>("files").insertOne(
    {
      ...file,
      originalName: cleanFileName(name),
      size: bytes.byteLength,
      sha256: createHash("sha256").update(bytes).digest("hex"),
      data: new Binary(bytes),
    },
    { session },
  );
}

export const findFile = (db: Db, id: ObjectId) => db.collection<StoredFile>("files").findOne({ _id: id });

/** Everything except the content. */
export const findFileDetails = (db: Db, id: ObjectId) =>
  db.collection<StoredFile>("files").findOne({ _id: id }, { projection: { data: 0 } });

export const deleteFile = (db: Db, session: ClientSession, id: ObjectId) =>
  db.collection<StoredFile>("files").deleteOne({ _id: id }, { session });
