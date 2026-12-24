// Publishing rules that need more than one field (CMS-3). Each returns true or
// the message that Studio shows to the editor.

type Size = { key?: string; partNumber?: string; values?: { columnKey?: string }[] };

export function checkSizeValues(sizes: Size[] | undefined, columns: { key?: string }[] | undefined) {
  const known = new Set((columns ?? []).map((column) => column.key));

  for (const size of sizes ?? []) {
    const seen = new Set<string | undefined>();
    for (const { columnKey } of size.values ?? []) {
      const where = `Size ${size.partNumber ?? "(no part number)"}`;
      if (!known.has(columnKey)) return `${where} has a value for "${columnKey}", which is not a table column.`;
      if (seen.has(columnKey)) return `${where} has two values for "${columnKey}".`;
      seen.add(columnKey);
    }
  }
  return true;
}

export function checkUniqueKeys(items: { key?: string }[] | undefined) {
  const seen = new Set<string>();
  for (const { key } of items ?? []) {
    if (!key) continue;
    if (seen.has(key)) return `The key "${key}" is used twice. Each one must be different.`;
    seen.add(key);
  }
  return true;
}
