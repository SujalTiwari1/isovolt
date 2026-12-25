// Downloads a private file (ADMIN-4, SEC-4).
import { ObjectId } from "mongodb";
import { getAdmin } from "@/lib/auth";
import { findFile } from "@/lib/files/store";
import { logger } from "@/lib/logger";
import { getDb } from "@/server/db/client";

const privateHeaders = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };

export async function GET(_request: Request, { params }: RouteContext<"/api/admin/files/[id]">) {
  const admin = await getAdmin();
  if (!admin) return new Response(null, { status: 401, headers: privateHeaders });

  const { id } = await params;
  const file = ObjectId.isValid(id) ? await findFile(getDb().db, new ObjectId(id)) : null;
  if (!file) return new Response(null, { status: 404, headers: privateHeaders });

  logger.info({ adminId: String(admin._id), fileId: id }, "file downloaded");
  // The name was cleaned when stored; encoding keeps non-English letters intact.
  const name = encodeURIComponent(file.originalName).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16)}`);

  return new Response(new Uint8Array(file.data.buffer), {
    headers: {
      ...privateHeaders,
      "Content-Type": file.contentType,
      "Content-Disposition": `attachment; filename*=UTF-8''${name}`,
    },
  });
}
