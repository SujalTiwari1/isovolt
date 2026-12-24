// Sign-in, sessions and invitations against the Docker test database.
import { randomUUID } from "node:crypto";
import { MongoClient, type Db } from "mongodb";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  changePassword, createInvite, listAdmins, removeAdmin, setPasswordWithLink, signIn, userForSession,
} from "../../src/lib/auth/users";
import { createIndexes } from "../../src/server/db/indexes";

const client = new MongoClient("mongodb://127.0.0.1:27018/?replicaSet=rs0&directConnection=true");
let db: Db;
const owner = { email: "owner@example.com", password: "first-owner-password" };
const PASSWORD = "a-colleague-password";

beforeAll(async () => {
  await client.connect();
  db = client.db(`test_auth_${randomUUID().slice(0, 8)}`);
  await createIndexes(db);
});
afterAll(async () => {
  await db.dropDatabase();
  await client.close();
});
beforeEach(async () => {
  await Promise.all(["adminUsers", "adminSessions", "passwordLinks"].map((n) => db.collection(n).deleteMany({})));
});

const invite = async (email = "colleague@example.com") => (await createInvite(db, owner, email))!;

describe("the main admin from the environment", () => {
  it("signs in with the configured password, ignoring case in the address", async () => {
    const token = await signIn(db, owner, "Owner@Example.com", owner.password);
    expect(await userForSession(db, owner, token!)).toMatchObject({ email: owner.email, role: "owner" });
  });

  it("refuses a wrong password and an unknown address", async () => {
    expect(await signIn(db, owner, owner.email, "wrong-password-here")).toBeNull();
    expect(await signIn(db, owner, "nobody@example.com", owner.password)).toBeNull();
  });

  it("keeps a changed password until the configured one changes", async () => {
    const token = (await signIn(db, owner, owner.email, owner.password))!;
    const user = (await userForSession(db, owner, token))!;
    expect(await changePassword(db, user._id, owner.password, "my-new-password-1")).toBe(true);
    expect(await signIn(db, owner, owner.email, owner.password)).toBeNull();
    expect(await signIn(db, owner, owner.email, "my-new-password-1")).not.toBeNull();

    // Forgotten: a new ADMIN_PASSWORD takes over and ends the old sessions.
    const reset = { ...owner, password: "reset-from-settings" };
    const fresh = await signIn(db, reset, owner.email, reset.password);
    expect(fresh).not.toBeNull();
    expect(await signIn(db, reset, owner.email, "my-new-password-1")).toBeNull();
    expect(await userForSession(db, reset, token)).toBeNull();
  });

  it("stops working if the configured address changes", async () => {
    const token = (await signIn(db, owner, owner.email, owner.password))!;
    expect(await userForSession(db, { ...owner, email: "new@example.com" }, token)).toBeNull();
  });

  it("stores no password or session token as written", async () => {
    const token = (await signIn(db, owner, owner.email, owner.password))!;
    const stored = JSON.stringify([
      await db.collection("adminUsers").find().toArray(),
      await db.collection("adminSessions").find().toArray(),
    ]);
    expect(stored).not.toContain(owner.password);
    expect(stored).not.toContain(token);
  });
});

describe("invited admins", () => {
  it("set a password with a link that works once", async () => {
    const link = await invite();
    expect(await setPasswordWithLink(db, link, PASSWORD)).toBe(true);
    expect(await setPasswordWithLink(db, link, "another-password-1")).toBe(false);
    const token = await signIn(db, owner, "colleague@example.com", PASSWORD);
    expect(await userForSession(db, owner, token!)).toMatchObject({ role: "admin" });
  });

  it("cannot use an expired or replaced link", async () => {
    const first = await invite();
    const second = await invite();
    expect(await setPasswordWithLink(db, first, PASSWORD)).toBe(false);
    await db.collection("passwordLinks").updateMany({}, { $set: { expiresAt: new Date(Date.now() - 1000) } });
    expect(await setPasswordWithLink(db, second, PASSWORD)).toBe(false);
  });

  it("is signed out by a password reset and by removal", async () => {
    await setPasswordWithLink(db, await invite(), PASSWORD);
    let token = (await signIn(db, owner, "colleague@example.com", PASSWORD))!;
    await setPasswordWithLink(db, await invite(), "a-newer-password-1");
    expect(await userForSession(db, owner, token)).toBeNull();

    token = (await signIn(db, owner, "colleague@example.com", "a-newer-password-1"))!;
    const [colleague] = (await listAdmins(db)).filter((a) => a.role === "admin");
    await removeAdmin(db, colleague._id);
    expect(await userForSession(db, owner, token)).toBeNull();
    expect(await signIn(db, owner, "colleague@example.com", "a-newer-password-1")).toBeNull();
  });

  it("cannot replace or remove the main admin", async () => {
    expect(await createInvite(db, owner, owner.email)).toBeNull();
    const token = (await signIn(db, owner, owner.email, owner.password))!;
    const user = (await userForSession(db, owner, token))!;
    await removeAdmin(db, user._id);
    expect(await userForSession(db, owner, token)).not.toBeNull();
  });
});
