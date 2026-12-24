import { JsonNode } from "../../../shared/json/json-document";

export const DELIMITERS = [",", ";", "\t", "|"] as const;
export type Delimiter = (typeof DELIMITERS)[number];
export type CsvResult =
  | { readonly ok: true; readonly rows: readonly (readonly string[])[] }
  | { readonly ok: false; readonly error: string };

/** RFC 4180 with LF, CRLF or CR line ends. Blank lines are skipped; a lone `""` is a real empty cell. */
export function parseCsv(
  source: string,
  delimiter: string,
  maxRows = Infinity,
): CsvResult {
  const text = source.replace(/^\uFEFF/, ""),
    rows: string[][] = [];
  let row: string[] = [],
    at = 0,
    line = 1;
  while (at <= text.length && rows.length < maxRows) {
    let field = "",
      quoted = false;
    if (text[at] === '"') {
      quoted = true;
      const openedAt = line;
      for (at++; ; at++) {
        const c = text[at];
        if (c === undefined)
          return {
            ok: false,
            error: `Dấu nháy kép mở ở dòng ${openedAt} chưa được đóng.`,
          };
        if (c === '"') {
          if (text[at + 1] !== '"') break;
          at++;
        }
        if (c === "\n" || (c === "\r" && text[at + 1] !== "\n")) line++;
        field += c;
      }
      at++;
      const next = text[at];
      if (
        next !== undefined &&
        next !== delimiter &&
        next !== "\n" &&
        next !== "\r"
      )
        return {
          ok: false,
          error: `Dòng ${line} có ký tự sau dấu nháy kép đóng. Dấu nháy bên trong ô phải viết đôi ("").`,
        };
    } else {
      const start = at;
      while (
        at < text.length &&
        text[at] !== delimiter &&
        text[at] !== "\n" &&
        text[at] !== "\r"
      )
        at++;
      field = text.slice(start, at);
    }
    row.push(field);
    if (text[at] === delimiter) {
      at++;
      continue;
    }
    if (row.length > 1 || field || quoted) rows.push(row);
    row = [];
    line++;
    if (at >= text.length) break;
    at += text[at] === "\r" && text[at + 1] === "\n" ? 2 : 1;
  }
  return { ok: true, rows };
}

/** Excel writes "sep=;" as a first line on request; it names the delimiter and is not data. */
export function readSepLine(text: string): {
  delimiter: string | null;
  body: string;
} {
  const m = /^\uFEFF?sep=([^\r\n])(?:\r\n|\r|\n|$)/i.exec(text);
  return m
    ? { delimiter: m[1], body: text.slice(m[0].length) }
    : { delimiter: null, body: text };
}
/** The delimiter that splits the first rows into the same number of columns, preferring more columns. */
export function detectDelimiter(text: string): Delimiter {
  let best: Delimiter = ",",
    bestScore = 0;
  for (const d of DELIMITERS) {
    const result = parseCsv(text, d, 30);
    if (!result.ok || !result.rows.length) continue;
    const widths = result.rows.map((r) => r.length),
      width = widths[0];
    if (width < 2) continue;
    const same = widths.filter((w) => w === width).length / widths.length,
      score = same * 1000 + Math.min(width, 100);
    if (score > bestScore) {
      best = d;
      bestScore = score;
    }
  }
  return best;
}

export interface Table {
  readonly headers: readonly string[];
  readonly rows: readonly (readonly string[])[];
}
/** Empty names become "Cột N"; repeated names get " (2)" so no column is lost as a JSON key. */
export function toTable(
  rows: readonly (readonly string[])[],
  hasHeader: boolean,
): Table & { readonly ragged: number } {
  const body = hasHeader ? rows.slice(1) : rows,
    named = hasHeader ? (rows[0] ?? []) : [],
    width = rows.reduce((w, r) => Math.max(w, r.length), 0),
    used = new Set<string>();
  const headers = Array.from({ length: width }, (_, i) => {
    const base = named[i]?.trim() || `Cột ${i + 1}`;
    let name = base;
    for (let n = 2; used.has(name); n++) name = `${base} (${n})`;
    used.add(name);
    return name;
  });
  const expected = hasHeader ? named.length : width;
  return {
    headers,
    rows: body.map((r) =>
      r.length === width ? r : headers.map((_, i) => r[i] ?? ""),
    ),
    ragged: body.filter((r) => r.length !== expected).length,
  };
}

/** Numbers keep their text; "0901…" and numbers over 15 digits stay strings because a number type would damage them. */
function typed(cell: string): JsonNode {
  const t = cell.trim();
  if (!t) return { kind: "literal", raw: "null" };
  if (/^(?:true|false)$/i.test(t))
    return { kind: "literal", raw: t.toLowerCase() };
  if (
    /^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(t) &&
    t.replace(/\D/g, "").length <= 15
  )
    return { kind: "literal", raw: t };
  return text(cell);
}
const text = (value: string): JsonNode => ({
  kind: "string",
  raw: JSON.stringify(value),
});
/** Objects by column name, or arrays when the file has no header row. */
export function tableToJson(
  table: Table,
  asObjects: boolean,
  inferTypes: boolean,
): JsonNode {
  const cell = inferTypes ? typed : text,
    keys = table.headers.map((key) => ({ key, raw: JSON.stringify(key) }));
  return {
    kind: "array",
    items: table.rows.map((row) =>
      asObjects
        ? {
            kind: "object",
            entries: keys.map((k, i) => ({
              ...k,
              offset: 0,
              value: cell(row[i]),
            })),
          }
        : { kind: "array", items: row.map(cell) },
    ),
  };
}
