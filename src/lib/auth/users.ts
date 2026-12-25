// Admin accounts, sessions and one-time password links.
// The main admin ("owner") comes from ADMIN_EMAIL and ADMIN_PASSWORD.
import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { ObjectId, type Db } from "mongodb";
import { hashPassword, verifyPassword } from "./password";

export type Owner = { email: string; password: string };

export type AdminUser = {
  _id: ObjectId;
  email: string;
  role: "owner" | "admin";
  passwordHash?: string;
  /** Hash of ADMIN_PASSWORD when it was last applied, to notice a change. */
  envHash?: string;
  createdAt: Date;
};

export const SESSION_SECONDS = 8 * 60 * 60;
const LINK_SECONDS = 24 * 60 * 60;

const users = (db: Db) => db.collection<AdminUser>("adminUsers");
const sessions = (db: Db) => db.collection<{ tokenHash: string; userId: ObjectId; expiresAt: Date }>("adminSessions");
const links = (db: Db) => db.collection<{ tokenHash: string; userId: ObjectId; expiresAt: Date }>("passwordLinks");

const normalise = (email: string) => email.trim().toLowerCase();
const newToken = () => randomBytes(32).toString("base64url");
// Tokens are long and random, so a plain hash is enough.
const digest = (token: string) => createHash("sha256").update(token).digest("hex");
const after = (seconds: number) => new Date(Date.now() + seconds * 1000);

/** Creates the owner's account, or resets its password when ADMIN_PASSWORD changes. */
async function syncOwner(db: Db, owner: Owner) {
  const email = normalise(owner.email);
  const existing = await users(db).findOne({ email });
  if (existing?.envHash && (await verifyPassword(owner.password, existing.envHash))) return;

  const hash = await hashPassword(owner.password);
  const user = await users(db).findOneAndUpdate(
    { email },
    { $set: { role: "owner", passwordHash: hash, envHash: hash }, $setOnInsert: { createdAt: new Date() } },
    { upsert: true, returnDocument: "after" },
  );
  await sessions(db).deleteMany({ userId: user!._id });
}

const allowed = (user: AdminUser, owner: Owner) => user.role !== "owner" || user.email === normalise(owner.email);

/** Returns a session token, or null without saying which part was wrong. */
export async function signIn(db: Db, owner: Owner, email: string, password: string) {
  if (normalise(email) === normalise(owner.email)) await syncOwner(db, owner);

  const user = await users(db).findOne({ email: normalise(email) });
  const correct = await verifyPassword(password, user?.passwordHash);
  if (!user || !correct || !allowed(user, owner)) return null;

  const token = newToken();
  await sessions(db).insertOne({ tokenHash: digest(token), userId: user._id, expiresAt: after(SESSION_SECONDS) });
  return token;
}

export async function userForSession(db: Db, owner: Owner, token: string) {
  const session = await sessions(db).findOne({ tokenHash: digest(token), expiresAt: { $gt: new Date() } });
  if (!session) return null;
  const user = await users(db).findOne({ _id: session.userId });
  if (!user || !allowed(user, owner)) return null;
  // A new ADMIN_PASSWORD must end the owner's sessions even before anyone signs in.
  if (user.role === "owner" && !(await ownerUnchanged(user, owner))) return null;
  return { _id: user._id, email: user.email, role: user.role };
}

// Checking scrypt on every page would be slow, so remember the last good pair.
let checked = "";
async function ownerUnchanged(user: AdminUser, owner: Owner) {
  const pair = `${user.envHash}:${digest(owner.password)}`;
  if (pair !== checked && (await verifyPassword(owner.password, user.envHash))) checked = pair;
  return pair === checked;
}

export async function endSession(db: Db, token: string) {
  await sessions(db).deleteOne({ tokenHash: digest(token) });
}

/**
 * A one-time link token for a new colleague, or to reset a password.
 * Null for the owner, whose password comes from the environment.
 */
export async function createInvite(db: Db, owner: Owner, email: string) {
  if (normalise(email) === normalise(owner.email)) return null;
  const user = await users(db).findOneAndUpdate(
    { email: normalise(email) },
    { $setOnInsert: { role: "admin", createdAt: new Date() } },
    { upsert: true, returnDocument: "after" },
  );
  const token = newToken();
  await links(db).deleteMany({ userId: user!._id });
  await links(db).insertOne({ tokenHash: digest(token), userId: user!._id, expiresAt: after(LINK_SECONDS) });
  return token;
}

export async function setPasswordWithLink(db: Db, token: string, password: string) {
  // Finding and deleting in one step makes the link single-use.
  const link = await links(db).findOneAndDelete({ tokenHash: digest(token), expiresAt: { $gt: new Date() } });
  if (!link) return false;
  await users(db).updateOne({ _id: link.userId }, { $set: { passwordHash: await hashPassword(password) } });
  await sessions(db).deleteMany({ userId: link.userId });
  return true;
}

/** Signs out every other session. `keep` is the current session token. */
export async function changePassword(db: Db, userId: ObjectId, current: string, next: string, keep = "") {
  const user = await users(db).findOne({ _id: userId });
  if (!user || !(await verifyPassword(current, user.passwordHash))) return false;
  await users(db).updateOne({ _id: userId }, { $set: { passwordHash: await hashPassword(next) } });
  await sessions(db).deleteMany({ userId, tokenHash: { $ne: digest(keep) } });
  return true;
}

export async function listAdmins(db: Db) {
  const all = await users(db).find().sort({ createdAt: 1 }).toArray();
  return all.map((user) => ({ _id: user._id, email: user.email, role: user.role, active: !!user.passwordHash }));
}

export async function removeAdmin(db: Db, id: ObjectId) {
  const { deletedCount } = await users(db).deleteOne({ _id: id, role: "admin" });
  if (!deletedCount) return;
  await sessions(db).deleteMany({ userId: id });
  await links(db).deleteMany({ userId: id });
}
