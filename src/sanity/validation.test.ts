import { describe, expect, it } from "vitest";
import { checkSizeValues, checkUniqueKeys } from "./validation";

const columns = [{ key: "height" }, { key: "thread" }];
const value = (columnKey: string) => ({ columnKey, value: "1" });

describe("checkSizeValues", () => {
  it("accepts values for the product's columns, including missing ones", () => {
    expect(checkSizeValues([{ partNumber: "A", values: [value("height")] }], columns)).toBe(true);
  });

  it("rejects a value for a column the product does not have", () => {
    expect(checkSizeValues([{ partNumber: "A-1", values: [value("width")] }], columns)).toMatch(/A-1.*width/);
  });

  it("rejects two values for one column", () => {
    const sizes = [{ partNumber: "A-1", values: [value("height"), value("height")] }];
    expect(checkSizeValues(sizes, columns)).toMatch(/A-1.*height/);
  });

  it("accepts a product with no columns and no values", () => {
    expect(checkSizeValues([{ partNumber: "A" }], undefined)).toBe(true);
  });
});

describe("checkUniqueKeys", () => {
  it("allows a repeated part number but not a repeated key", () => {
    expect(checkUniqueKeys([{ key: "a-1" }, { key: "a-2" }])).toBe(true);
    expect(checkUniqueKeys([{ key: "a-1" }, { key: "a-1" }])).toMatch(/a-1/);
  });
});
