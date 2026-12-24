// A stricter content security policy for /admin: scripts need this response's
// nonce. This is not the access check: every page calls requireAdmin() itself.
import { NextResponse, type NextRequest } from "next/server";
import { isDevelopment } from "@/lib/env";
import { adminPolicy } from "@/lib/security-headers";

export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const policy = adminPolicy(nonce, isDevelopment());

  // Next.js reads the nonce from the request header and adds it to its scripts.
  const headers = new Headers(request.headers);
  headers.set("Content-Security-Policy", policy);

  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", policy);
  return response;
}

export const config = { matcher: ["/admin/:path*"] };
