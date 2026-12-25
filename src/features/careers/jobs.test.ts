import { describe, expect, it } from "vitest";
import { isJobOpen } from "./jobs";

// 22:00 UTC on the 10th is already the 11th in Saudi Arabia.
const evening = new Date("2027-03-10T22:00:00Z");
const noon = new Date("2027-03-10T09:00:00Z");

describe("isJobOpen", () => {
  it("is open with no closing date", () => {
    expect(isJobOpen({ isOpen: true }, noon)).toBe(true);
  });

  it("is closed when switched off, whatever the date", () => {
    expect(isJobOpen({ isOpen: false, closingDate: "2030-01-01" }, noon)).toBe(false);
  });

  it("stays open through the closing date, in Saudi time", () => {
    expect(isJobOpen({ isOpen: true, closingDate: "2027-03-10" }, noon)).toBe(true);
    expect(isJobOpen({ isOpen: true, closingDate: "2027-03-10" }, evening)).toBe(false);
  });
});
