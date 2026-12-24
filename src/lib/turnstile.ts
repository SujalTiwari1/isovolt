import "server-only";

/** `id` lets Cloudflare accept the same token again when one submission is retried. */
export async function passesSpamCheck(secret: string, token: string, id: string) {
  if (!token) return false;
  const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: new URLSearchParams({ secret, response: token, idempotency_key: id }),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  const result = (await response.json()) as { success?: boolean };
  return result.success === true;
}
