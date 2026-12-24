// Server logging with Pino: one JSON object per line on stdout.
// Never log personal data (SEC-6). The redaction below is a safety net only.
import "server-only";
import pino, { type DestinationStream } from "pino";
import { logLevel } from "./env";

const PRIVATE_KEYS = new Set(
  [
    "name", "company", "email", "mobile", "message", "coverNote", "originalName", "filename",
    "data", "token", "password", "secret", "authorization", "cookie", "set-cookie",
    "uri", "connectionString", "ip",
  ].map((key) => key.toLowerCase()),
);

function redact(value: unknown, depth = 0): unknown {
  if (depth > 6) return "[truncated]";
  if (Array.isArray(value)) return value.map((item) => redact(item, depth + 1));
  // Leave errors, dates and other class instances for Pino's serializers.
  if (value === null || typeof value !== "object" || Object.getPrototypeOf(value) !== Object.prototype) {
    return value;
  }
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [
      key,
      PRIVATE_KEYS.has(key.toLowerCase()) ? "[redacted]" : redact(item, depth + 1),
    ]),
  );
}

// Catches addresses and connection strings inside messages and error stacks.
const scrub = (line: string) =>
  line
    .replace(/mongodb(\+srv)?:\/\/[^\s"\\]+/gi, "[redacted]")
    .replace(/(?<!\\)[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi, "[redacted]");

export function createLogger(level: string, destination?: DestinationStream) {
  return pino(
    {
      level,
      base: { service: "isovolt-web" },
      timestamp: pino.stdTimeFunctions.isoTime,
      formatters: {
        level: (label) => ({ level: label }),
        log: (object) => redact(object) as Record<string, unknown>,
      },
      serializers: { err: pino.stdSerializers.err },
      hooks: { streamWrite: scrub },
    },
    destination,
  );
}

export const logger = createLogger(logLevel());
