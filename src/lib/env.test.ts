import { describe, expect, it } from "vitest";
import { parsePublicEnv, parseSeedEnv, parseServerEnv } from "./env";

const valid = {
  NEXT_PUBLIC_SANITY_PROJECT_ID: "abc123",
  NEXT_PUBLIC_SANITY_DATASET: "development",
  NEXT_PUBLIC_SANITY_API_VERSION: "2026-12-24",
};

describe("parsePublicEnv", () => {
  it("returns the values when all are present", () => {
    expect(parsePublicEnv(valid)).toEqual(valid);
  });

  it("names every missing variable", () => {
    expect(() => parsePublicEnv({})).toThrow(
      /NEXT_PUBLIC_SANITY_PROJECT_ID[\s\S]*NEXT_PUBLIC_SANITY_DATASET[\s\S]*NEXT_PUBLIC_SANITY_API_VERSION/,
    );
  });

  it("rejects an API version that is not a date", () => {
    expect(() => parsePublicEnv({ ...valid, NEXT_PUBLIC_SANITY_API_VERSION: "v1" })).toThrow(
      /NEXT_PUBLIC_SANITY_API_VERSION/,
    );
  });
});

describe("parseServerEnv", () => {
  it("requires the webhook secret", () => {
    expect(() => parseServerEnv({})).toThrow(/SANITY_WEBHOOK_SECRET/);
  });
});

describe("parseSeedEnv", () => {
  it("requires the write token", () => {
    expect(() => parseSeedEnv(valid)).toThrow(/SANITY_WRITE_TOKEN/);
  });

  it("never puts a value in the error message", () => {
    const source = { ...valid, NEXT_PUBLIC_SANITY_API_VERSION: "secret-value" };
    expect(() => parseSeedEnv(source)).toThrow(expect.not.stringContaining("secret-value"));
  });
});
