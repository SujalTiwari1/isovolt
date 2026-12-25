import { describe, expect, it } from "vitest";
import { cleanFileName, detectCvType, detectDrawingType } from "./type";

const bytes = (...values: number[]) => new Uint8Array(values);
const text = (value: string) => new TextEncoder().encode(value);

describe("detectDrawingType", () => {
  it("recognises PDF, PNG and JPEG from their content", () => {
    expect(detectDrawingType(text("%PDF-1.7\n"))).toBe("application/pdf");
    expect(detectDrawingType(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))).toBe("image/png");
    expect(detectDrawingType(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe("image/jpeg");
  });

  it("refuses anything else, whatever it is called", () => {
    expect(detectDrawingType(text("<html><script>"))).toBeNull();
    expect(detectDrawingType(bytes(0x4d, 0x5a, 0x90))).toBeNull();
    expect(detectDrawingType(bytes())).toBeNull();
  });
});

describe("cleanFileName", () => {
  it("removes paths, quotes and control characters", () => {
    expect(cleanFileName('C:\\x\\..\\my "drawing"\r\n.pdf')).toBe("my drawing.pdf");
    expect(cleanFileName("../../etc/passwd")).toBe("passwd");
  });

  it("is never empty and never very long", () => {
    expect(cleanFileName('""')).toBe("file");
    expect(cleanFileName("a".repeat(300)).length).toBe(100);
  });
});

describe("detectCvType", () => {
  const join = (...parts: (string | number[])[]) =>
    new Uint8Array(parts.flatMap((part) => [...(typeof part === "string" ? text(part) : part)]));
  const zip = [0x50, 0x4b, 0x03, 0x04];
  const ole = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];
  const wide = (value: string) => [...value].flatMap((c) => [c.charCodeAt(0), 0]);

  it("recognises PDF, DOC and DOCX from their content", () => {
    expect(detectCvType(text("%PDF-1.7"))).toBe("application/pdf");
    expect(detectCvType(join(ole, wide("WordDocument")))).toBe("application/msword");
    expect(detectCvType(join(zip, "[Content_Types].xml word/document.xml"))).toBe(
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    );
  });

  it("refuses other files that look alike, such as spreadsheets and archives", () => {
    expect(detectCvType(join(zip, "[Content_Types].xml xl/workbook.xml"))).toBeNull();
    expect(detectCvType(join(zip, "photo.jpg"))).toBeNull();
    expect(detectCvType(join(ole, wide("Workbook")))).toBeNull();
    expect(detectCvType(join([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBeNull();
  });
});
