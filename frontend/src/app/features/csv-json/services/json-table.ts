import { JsonNode, printJson } from "../../../shared/json/json-document";
import { Table } from "./csv";

export type JsonTableResult =
  | {
      readonly ok: true;
      /** null: rows were arrays, so there is no header line to write. */
      readonly headers: readonly string[] | null;
      readonly rows: readonly (readonly string[])[];
      readonly nested: number;
    }
  | { readonly ok: false; readonly error: string };

/** Accepts an array of objects, an array of arrays, or one object (one row). Nested values become compact JSON text. */
export function jsonToTable(root: JsonNode): JsonTableResult {
  const items =
    root.kind === "array" ? root.items : root.kind === "object" ? [root] : [];
  if (!items.length)
    return {
      ok: false,
      error:
        root.kind === "array"
          ? "Mảng rỗng, không có dòng nào để chuyển."
          : "Cần một mảng các đối tượng, ví dụ [{\"tên\": \"An\"}].",
    };
  let nested = 0;
  const cell = (n: JsonNode | undefined): string => {
    if (!n || (n.kind === "literal" && n.raw === "null")) return "";
    if (n.kind === "string") return JSON.parse(n.raw) as string;
    if (n.kind === "literal") return n.raw;
    nested++;
    return printJson(n, "");
  };
  if (items.every((i) => i.kind === "array"))
    return {
      ok: true,
      headers: null,
      rows: items.map((i) => (i.kind === "array" ? i.items.map(cell) : [])),
      nested,
    };
  const wrong = items.findIndex((i) => i.kind !== "object");
  if (wrong >= 0)
    return {
      ok: false,
      error: `Phần tử thứ ${wrong + 1} của mảng không phải đối tượng. Mọi phần tử phải cùng là đối tượng hoặc cùng là mảng.`,
    };
  const columns = new Map<string, number>();
  for (const item of items)
    if (item.kind === "object")
      for (const e of item.entries)
        if (!columns.has(e.key)) columns.set(e.key, columns.size);
  if (!columns.size)
    return { ok: false, error: "Các đối tượng đều rỗng, không có cột nào." };
  const rows = items.map((item) => {
    const row = Array<string>(columns.size).fill("");
    if (item.kind === "object")
      for (const e of item.entries) row[columns.get(e.key)!] = cell(e.value);
    return row;
  });
  return { ok: true, headers: [...columns.keys()], rows, nested };
}

/** CRLF line ends. `guard` puts ' before cells that Excel would run as a formula; plain numbers are left alone. */
export function writeCsv(
  rows: readonly (readonly string[])[],
  delimiter: string,
  guard: boolean,
): string {
  const write = (raw: string): string => {
    const value =
      guard && /^[=+\-@\t\r]/.test(raw) && !/^[+-]?\d+(?:[.,]\d+)*$/.test(raw)
        ? "'" + raw
        : raw;
    return value.includes(delimiter) || /["\r\n]|^\s|\s$/.test(value)
      ? `"${value.replace(/"/g, '""')}"`
      : value;
  };
  return rows
    .map((r) => (r.length === 1 && !r[0] ? '""' : r.map(write).join(delimiter)))
    .join("\r\n");
}
export const previewTable = (
  headers: readonly string[] | null,
  rows: readonly (readonly string[])[],
): Table => ({
  headers:
    headers ??
    Array.from(
      { length: rows.reduce((w, r) => Math.max(w, r.length), 0) },
      (_, i) => `Cột ${i + 1}`,
    ),
  rows,
});
