import { ToolDefinition } from "./tool-catalog";

export function normalizeCatalogText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[đĐ]/gu, "d")
    .toLowerCase();
}

/**
 * Accent-insensitive search by words: every typed word must appear in the name or a keyword. Tools whose name starts
 * with the query come first, then names that contain it, then keywords; typing the right accents wins a tie (FR-01-N07).
 */
export function searchCatalog<T extends ToolDefinition>(
  tools: readonly T[],
  query: string,
): readonly T[] {
  const key = normalizeCatalogText(query).trim();
  if (!key) return tools;
  const words = key.split(/\s+/),
    typed = query.normalize("NFC").trim().toLowerCase();
  return tools
    .map((tool) => ({ tool, rank: rank(tool, key, words, typed) }))
    .filter(({ rank }) => rank < Infinity)
    .sort((a, b) => a.rank - b.rank)
    .map(({ tool }) => tool);
}

function rank(
  tool: ToolDefinition,
  key: string,
  words: readonly string[],
  typed: string,
): number {
  const name = normalizeCatalogText(tool.name),
    keywords = tool.keywords.map(normalizeCatalogText);
  const all = [name, ...keywords].join("\n");
  if (!words.every((word) => all.includes(word))) return Infinity;
  const exact = [tool.name, ...tool.keywords].some((text) =>
    text.normalize("NFC").toLowerCase().includes(typed),
  )
    ? 0
    : 0.5;
  if (name === key) return exact;
  if (name.startsWith(key)) return 1 + exact;
  if ((" " + name).includes(" " + key)) return 2 + exact;
  if (name.includes(key)) return 3 + exact;
  if (keywords.some((k) => k.startsWith(key))) return 4 + exact;
  if (keywords.some((k) => k.includes(key))) return 5 + exact;
  return 6 + exact;
}
