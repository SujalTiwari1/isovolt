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
