import { ToolDefinition } from "./tool-catalog";

export function normalizeCatalogText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[đĐ]/gu, "d")
    .toLowerCase();
}

export function searchCatalog<T extends ToolDefinition>(
  tools: readonly T[],
  query: string,
): readonly T[] {
  const key = normalizeCatalogText(query);
  return tools.filter((tool) =>
    [tool.name, ...tool.keywords].some((value) =>
      normalizeCatalogText(value).includes(key),
    ),
  );
}
