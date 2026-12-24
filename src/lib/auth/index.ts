// Who is signed in. Every admin page, action and download calls this itself.
import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { adminEnv, isDevelopment } from "@/lib/env";
import { getDb } from "@/server/db/client";
import { endSession, SESSION_SECONDS, userForSession } from "./users";

const COOKIE = "isovolt_admin";

export const owner = () => {
  const env = adminEnv();
  return { email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD };
};

export const sessionToken = async () => (await cookies()).get(COOKIE)?.value ?? "";

export async function getAdmin() {
  const token = await sessionToken();
  return token ? userForSession(getDb().db, owner(), token) : null;
}

export async function requireAdmin() {
  return (await getAdmin()) ?? redirect("/admin/sign-in");
}

export async function requireOwner() {
  const admin = await requireAdmin();
  if (admin.role !== "owner") redirect("/admin");
  return admin;
}

export async function setSessionCookie(token: string) {
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: !isDevelopment(),
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
}

export async function signOut() {
  const token = await sessionToken();
  if (token) await endSession(getDb().db, token);
  (await cookies()).delete(COOKIE);
}
