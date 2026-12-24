import { Injectable, computed, signal } from "@angular/core";
import { parseJson, printJson } from "../../shared/json/json-document";
import { readBytes } from "../../shared/read-bytes";
import {
  Delimiter,
  Table,
  detectDelimiter,
  parseCsv,
  readSepLine,
  tableToJson,
  toTable,
} from "./services/csv";
import { jsonToTable, previewTable, writeCsv } from "./services/json-table";

export type Direction = "csv-json" | "json-csv";
export const MAX_BYTES = 5 * 1024 * 1024;
export const PREVIEW_ROWS = 100;
export const PREVIEW_COLUMNS = 50;
export const DELIMITER_NAMES: Readonly<Record<string, string>> = {
  ",": "dấu phẩy",
  ";": "dấu chấm phẩy",
  "\t": "tab",
  "|": "dấu |",
};
interface Outcome {
  readonly text: string;
  readonly table: Table;
  readonly summary: string;
  readonly warnings: readonly string[];
}

/** FR-28: converts on request; editing the input removes the old result so it is never mistaken for the new one. */
@Injectable()
export class CsvJsonManagement {
  readonly direction = signal<Direction>("csv-json");
  readonly input = signal("");
  readonly readDelimiter = signal<"auto" | Delimiter>("auto");
  /** Excel with Vietnamese settings splits columns at ";", because "," is its decimal mark. */
  readonly writeDelimiter = signal<Delimiter>(";");
  readonly hasHeader = signal(true);
  readonly inferTypes = signal(false);
  readonly guard = signal(true);
  readonly error = signal("");
  readonly outcome = signal<Outcome | null>(null);
  readonly preview = computed(() => {
    const o = this.outcome();
    if (!o) return null;
    const { headers, rows } = o.table;
    const hidden = [
      rows.length > PREVIEW_ROWS
        ? `${PREVIEW_ROWS} trên ${rows.length.toLocaleString("vi-VN")} dòng đầu`
        : "",
      headers.length > PREVIEW_COLUMNS
        ? `${PREVIEW_COLUMNS} trên ${headers.length.toLocaleString("vi-VN")} cột đầu`
        : "",
    ].filter(Boolean);
    return {
      headers: headers.slice(0, PREVIEW_COLUMNS),
      rows: rows
        .slice(0, PREVIEW_ROWS)
        .map((r) => r.slice(0, PREVIEW_COLUMNS)),
      note: hidden.length
        ? `Bảng chỉ hiển thị ${hidden.join(", ")}. Kết quả bên dưới có đủ.`
        : "",
    };
  });
  private generation = 0;

  edit(text: string): void {
    this.generation++;
    this.input.set(text);
    this.error.set("");
    this.outcome.set(null);
  }
  setDirection(direction: Direction): void {
    this.direction.set(direction);
    this.edit(this.input());
  }
  /** An option changes the shown result at once, but never converts before the user asked for it. */
  option(set: () => void): void {
    set();
    if (this.outcome() || this.error()) this.convert();
  }
  async open(files: readonly File[]): Promise<void> {
    const generation = ++this.generation,
      file = files[0];
    this.outcome.set(null);
    if (files.length > 1) return this.error.set("Mỗi lần chỉ mở một tệp.");
    if (file.size > MAX_BYTES) return this.error.set("Tệp vượt 5 MB.");
    let text: string | null = null;
    try {
      text = decode(await readBytes(file));
    } catch {
      text = null;
    }
    if (generation !== this.generation) return;
    if (text === null)
      return this.error.set(
        "Tệp không phải văn bản UTF-8. Trong Excel, lưu lại bằng “CSV UTF-8” rồi mở lại.",
      );
    this.edit(text);
    this.convert();
  }
  convert(): void {
    this.error.set("");
    this.outcome.set(null);
    const text = this.input();
    if (!text.trim())
      return this.error.set("Dán nội dung hoặc mở tệp trước khi chuyển.");
    if (text.length > MAX_BYTES)
      return this.error.set("Nội dung vượt 5 triệu ký tự.");
    if (this.direction() === "csv-json") this.fromCsv(text);
    else this.fromJson(text);
  }

  private fromCsv(source: string): void {
    const sep = readSepLine(source),
      chosen = this.readDelimiter(),
      delimiter =
        chosen === "auto" ? (sep.delimiter ?? detectDelimiter(sep.body)) : chosen,
      parsed = parseCsv(sep.body, delimiter);
    if (!parsed.ok) return this.error.set(parsed.error);
    const header = this.hasHeader(),
      table = toTable(parsed.rows, header);
    if (!table.rows.length)
      return this.error.set(
        header
          ? "Chỉ có dòng tiêu đề, không có dòng dữ liệu. Bỏ chọn “Dòng đầu là tên cột” nếu đó là dữ liệu."
          : "Không có dòng dữ liệu.",
      );
    this.outcome.set({
      text: printJson(tableToJson(table, header, this.inferTypes()), "  "),
      table,
      summary: `${size(table)}, ngăn cách bằng ${DELIMITER_NAMES[delimiter] ?? `“${delimiter}”`}.`,
      warnings: table.ragged
        ? [
            `${table.ragged.toLocaleString("vi-VN")} dòng có số ô khác dòng tiêu đề. Ô thiếu để trống, ô thừa vào cột “Cột N”.`,
          ]
        : [],
    });
  }
  private fromJson(source: string): void {
    const parsed = parseJson(source);
    if (!parsed.ok)
      return this.error.set(
        `Dòng ${parsed.error.line}, cột ${parsed.error.column}: ${parsed.error.message}`,
      );
    const result = jsonToTable(parsed.root);
    if (!result.ok) return this.error.set(result.error);
    const table = previewTable(result.headers, result.rows);
    this.outcome.set({
      text: writeCsv(
        result.headers ? [result.headers, ...result.rows] : result.rows,
        this.writeDelimiter(),
        this.guard(),
      ),
      table,
      summary: `${size(table)}, ngăn cách bằng ${DELIMITER_NAMES[this.writeDelimiter()]}.`,
      warnings: result.nested
        ? [
            `${result.nested.toLocaleString("vi-VN")} ô chứa đối tượng hoặc mảng con, được ghi nguyên dạng JSON trong ô.`,
          ]
        : [],
    });
  }
}
const size = (t: Table) =>
  `${t.rows.length.toLocaleString("vi-VN")} dòng, ${t.headers.length.toLocaleString("vi-VN")} cột`;
/** UTF-8 (strict) or UTF-16 with a BOM, the two forms Excel writes. */
function decode(bytes: Uint8Array): string {
  const encoding =
    bytes[0] === 0xff && bytes[1] === 0xfe
      ? "utf-16le"
      : bytes[0] === 0xfe && bytes[1] === 0xff
        ? "utf-16be"
        : "utf-8";
  return new TextDecoder(encoding, { fatal: true }).decode(bytes);
}
