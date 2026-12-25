// File type and name checks (SEC-2). Shared by the browser and the server.
export const MAX_FILE_BYTES = 4 * 1024 * 1024;

const signatures: [string, number[]][] = [
  ["application/pdf", [0x25, 0x50, 0x44, 0x46, 0x2d]],
  ["image/png", [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]],
  ["image/jpeg", [0xff, 0xd8, 0xff]],
];

/** Decides from the first bytes, never from the name or the browser's claim. */
export function detectDrawingType(data: Uint8Array) {
  return signatures.find(([, magic]) => magic.every((byte, i) => data[i] === byte))?.[0] ?? null;
}

export function cleanFileName(name: string) {
  const base = name.split(/[\\/]/).pop() ?? "";
  const safe = base.replace(/[\p{Cc}"';<>]/gu, "").trim();
  return safe.slice(-100) || "file";
}

const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

const starts = (data: Uint8Array, magic: number[]) => magic.every((byte, i) => data[i] === byte);

/** Whether the bytes of `text` appear anywhere in the file. */
function contains(data: Uint8Array, text: string, wide = false) {
  const needle = [...text].flatMap((c) => (wide ? [c.charCodeAt(0), 0] : [c.charCodeAt(0)]));
  for (let at = data.indexOf(needle[0]); at >= 0; at = data.indexOf(needle[0], at + 1)) {
    if (needle.every((byte, i) => data[at + i] === byte)) return true;
  }
  return false;
}

/** PDF, DOC or DOCX (JOB-4). Word files share their first bytes with other formats. */
export function detectCvType(data: Uint8Array) {
  if (detectDrawingType(data) === "application/pdf") return "application/pdf";
  // DOCX is a zip that lists this entry. DOC is a compound file with this stream.
  if (starts(data, [0x50, 0x4b, 0x03, 0x04]) && contains(data, "word/document.xml")) return DOCX;
  if (starts(data, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]) && contains(data, "WordDocument", true)) {
    return "application/msword";
  }
  return null;
}
