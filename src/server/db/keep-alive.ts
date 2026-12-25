// A daily call from Vercel, so that a free cluster is not paused (PRD 5.3).
import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { cronSecret } from "@/lib/env";
import { logger } from "@/lib/logger";
import { getDb } from "./client";

const hash = (value: string) => createHash("sha256").update(value).digest();

export async function pingDatabase(request: Request) {
  const secret = cronSecret();
  const given = request.headers.get("authorization") ?? "";
  if (!secret || !timingSafeEqual(hash(given), hash(`Bearer ${secret}`))) {
    return Response.json({ ok: false }, { status: 401 });
  }
  try {
    await getDb().db.command({ ping: 1 });
    return Response.json({ ok: true });
  } catch (error) {
    logger.error({ err: error }, "database check failed");
    return Response.json({ ok: false }, { status: 500 });
  }
}
