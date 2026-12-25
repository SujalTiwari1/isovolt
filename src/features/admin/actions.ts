"use server";

// Every export here can be called by anyone, so each one checks access itself.
import { ObjectId } from "mongodb";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { owner, requireAdmin, requireOwner, sessionToken, setSessionCookie, signOut } from "@/lib/auth";
import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from "@/lib/auth/password";
import { changePassword, createInvite, removeAdmin, setPasswordWithLink, signIn } from "@/lib/auth/users";
import { copy } from "@/lib/copy";
import { quoteEnv } from "@/lib/env";
import { logger } from "@/lib/logger";
import { allowRequest, clearLimit } from "@/lib/rate-limit";
import { getDb } from "@/server/db/client";
import { deleteRecord, isKind, isStatus, setStatus } from "./records";

export type FormState = { error?: string; done?: boolean; link?: string };

const text = copy.admin;
const field = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
};
const newPassword = z.string().min(MIN_PASSWORD_LENGTH).max(MAX_PASSWORD_LENGTH);

export async function signInAction(_: FormState, form: FormData): Promise<FormState> {
  const { RATE_LIMIT_SECRET } = quoteEnv();
  const { db } = getDb();
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "unknown";

  if (!(await allowRequest(db, "signin", ip, RATE_LIMIT_SECRET))) return { error: text.tooMany };
  const password = field(form, "password").slice(0, MAX_PASSWORD_LENGTH);
  const token = await signIn(db, owner(), field(form, "email"), password);
  if (!token) {
    logger.warn("admin sign-in refused");
    return { error: text.wrongSignIn };
  }
  await clearLimit(db, "signin", ip, RATE_LIMIT_SECRET);
  await setSessionCookie(token);
  redirect("/admin");
}

export async function signOutAction() {
  await signOut();
  redirect("/admin/sign-in");
}

export async function setStatusAction(form: FormData) {
  const admin = await requireAdmin();
  const [kind, id, status] = [field(form, "kind"), field(form, "id"), field(form, "status")];
  if (!isKind(kind) || !isStatus(status)) return;
  await setStatus(kind, id, status);
  logger.info({ adminId: String(admin._id), recordId: id, status }, "record status changed");
  revalidatePath(`/admin/${kind}/${id}`);
}

export async function deleteAction(form: FormData) {
  const admin = await requireAdmin();
  const [kind, id] = [field(form, "kind"), field(form, "id")];
  if (!isKind(kind)) return;
  await deleteRecord(kind, id);
  logger.info({ adminId: String(admin._id), recordId: id }, "record deleted");
  redirect(`/admin/${kind}`);
}

export async function inviteAction(_: FormState, form: FormData): Promise<FormState> {
  await requireOwner();
  const email = z.email().max(200).safeParse(field(form, "email").trim());
  if (!email.success) return { error: copy.quote.errors.email };

  const token = await createInvite(getDb().db, owner(), email.data);
  if (!token) return { error: text.ownerLink };
  revalidatePath("/admin/account");
  // The token is after "#", which browsers never send to a server or its logs.
  return { link: `${new URL("/admin/set-password", quoteEnv().NEXT_PUBLIC_SITE_URL).href}#${token}` };
}

export async function removeAdminAction(form: FormData) {
  await requireOwner();
  const id = field(form, "id");
  if (ObjectId.isValid(id)) await removeAdmin(getDb().db, new ObjectId(id));
  revalidatePath("/admin/account");
}

export async function changePasswordAction(_: FormState, form: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const next = newPassword.safeParse(field(form, "password"));
  if (!next.success) return { error: text.shortPassword };
  const current = field(form, "current").slice(0, MAX_PASSWORD_LENGTH);
  const changed = await changePassword(getDb().db, admin._id, current, next.data, await sessionToken());
  return changed ? { done: true } : { error: text.wrongCurrent };
}

/** Public: the one-time token is the permission. */
export async function setPasswordAction(_: FormState, form: FormData): Promise<FormState> {
  const next = newPassword.safeParse(field(form, "password"));
  if (!next.success) return { error: text.shortPassword };
  const done = await setPasswordWithLink(getDb().db, field(form, "token"), next.data);
  return done ? { done: true } : { error: text.badLink };
}
