// Salted scrypt hashes, using only Node.js.
import "server-only";
import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";

export const MIN_PASSWORD_LENGTH = 12;
export const MAX_PASSWORD_LENGTH = 200;

// OWASP's recommended cost for scrypt.
const OPTIONS: ScryptOptions = { N: 2 ** 17, r: 8, p: 1, maxmem: 256 * 1024 * 1024 };

const derive = (password: string, salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(password.normalize("NFKC"), salt, 64, OPTIONS, (error, key) => (error ? reject(error) : resolve(key))),
  );

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `${salt.toString("base64")}:${(await derive(password, salt)).toString("base64")}`;
}

// Compared against when there is no account, so that both cases take as long.
const DUMMY = `${Buffer.alloc(16).toString("base64")}:${Buffer.alloc(64).toString("base64")}`;

export async function verifyPassword(password: string, stored: string | undefined) {
  const [salt, expected] = (stored ?? DUMMY).split(":").map((part) => Buffer.from(part, "base64"));
  const actual = await derive(password, salt);
  return timingSafeEqual(actual, expected) && stored !== undefined;
}
