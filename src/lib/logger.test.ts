import { describe, expect, it } from "vitest";
import { createLogger } from "./logger";

function capture() {
  const lines: string[] = [];
  const logger = createLogger("info", { write: (line: string) => void lines.push(line) });
  return { logger, output: () => lines.join("") };
}

describe("logger", () => {
  it("writes one JSON object with a level name and time", () => {
    const { logger, output } = capture();
    logger.info({ route: "/x" }, "done");
    const entry = JSON.parse(output());
    expect(entry).toMatchObject({ level: "info", msg: "done", route: "/x" });
    expect(Number.isNaN(Date.parse(entry.time))).toBe(false);
  });

  it("redacts personal data and secrets by field name", () => {
    const { logger, output } = capture();
    logger.info({
      email: "buyer@example.com",
      request: { mobile: "0500000000", message: "private text", token: "abc123token" },
      headers: { authorization: "Bearer abc", cookie: "session=abc" },
    });
    expect(output()).not.toMatch(/buyer@|0500000000|private text|abc123token|Bearer|session=/);
  });

  it("removes addresses and connection strings from errors and messages", () => {
    const { logger, output } = capture();
    const error = new Error("failed for buyer@example.com at mongodb+srv://u:p@host/db");
    logger.error({ err: error }, "could not reach %s", "mongodb://u:p@host");
    logger.warn("bounced: other@example.com");
    expect(output()).not.toMatch(/example\.com|u:p@/);
    expect(JSON.parse(output().split("\n")[0]).err.type).toBe("Error");
  });
});
