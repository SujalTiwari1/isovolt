import { revalidateTag } from "next/cache";
import type { NextRequest } from "next/server";
import { parseBody } from "next-sanity/webhook";
import { serverEnv } from "@/lib/env";
import { logger } from "@/lib/logger";

export async function POST(request: NextRequest) {
  const { isValidSignature, body } = await parseBody<{ _type?: string }>(request, serverEnv().SANITY_WEBHOOK_SECRET);

  if (!isValidSignature) return Response.json({ ok: false }, { status: 401 });
  if (!body?._type) return Response.json({ ok: false }, { status: 400 });

  revalidateTag(body._type, { expire: 0 });
  logger.info({ type: body._type }, "content revalidated");
  return Response.json({ ok: true });
}