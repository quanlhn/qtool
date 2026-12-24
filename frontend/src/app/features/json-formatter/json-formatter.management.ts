import { Injectable, computed, signal } from "@angular/core";
import {
  JsonError,
  locate,
  parseJson,
  printJson,
  summarizeJson,
} from "../../shared/json/json-document";

export const MAX_JSON_LENGTH = 5_000_000;
export type JsonAction = "format" | "minify" | "check";
export type JsonIndent = "2" | "4" | "tab";
const INDENT: Readonly<Record<JsonIndent, string>> = {
  "2": "  ",
  "4": "    ",
  tab: "\t",
};
export interface JsonOutcome {
  readonly action: JsonAction;
  readonly text: string;
  readonly summary: string;
  readonly duplicates: readonly string[];
}

/** Explicit actions; any edit drops the previous result so it is never read as the result of the new text. */
@Injectable()
export class JsonFormatterManagement {
  readonly input = signal("");
  readonly indent = signal<JsonIndent>("2");
  readonly sortKeys = signal(false);
  readonly outcome = signal<JsonOutcome | null>(null);
  readonly error = signal<(JsonError & { readonly excerpt: string }) | null>(
    null,
  );
  readonly tooLong = signal(false);
  readonly message = computed(() => {
    if (this.tooLong())
      return `Nội dung vượt ${MAX_JSON_LENGTH.toLocaleString("vi-VN")} ký tự.`;
    const e = this.error();
    return e ? `Dòng ${e.line}, cột ${e.column}: ${e.message}` : "";
  });
  edit(text: string): void {
    this.input.set(text);
    this.clear();
  }
  setIndent(value: JsonIndent): void {
    this.indent.set(value);
    this.repeat();
  }
  setSortKeys(value: boolean): void {
    this.sortKeys.set(value);
    this.repeat();
  }
  run(action: JsonAction): void {
    this.clear();
    const text = this.input();
    if (text.length > MAX_JSON_LENGTH) {
      this.tooLong.set(true);
      return;
    }
    const parsed = parseJson(text);
    if (!parsed.ok) {
      this.error.set({
        ...parsed.error,
        excerpt: excerpt(text, parsed.error.offset),
      });
      return;
    }
    const s = summarizeJson(parsed.root);
    this.outcome.set({
      action,
      text:
        action === "check"
          ? ""
          : printJson(
              parsed.root,
              action === "format" ? INDENT[this.indent()] : "",
              this.sortKeys(),
            ),
      summary: `JSON hợp lệ: ${s.keys} khóa, ${s.items} phần tử mảng, sâu ${s.depth} cấp.`,
      duplicates: s.duplicates.slice(0, 20).map((d) => {
        const { line, column } = locate(text, d.offset);
        return `“${d.key}” ở dòng ${line}, cột ${column}`;
      }),
    });
  }
  private repeat(): void {
    const action = this.outcome()?.action;
    if (action) this.run(action);
  }
  private clear(): void {
    this.outcome.set(null);
    this.error.set(null);
    this.tooLong.set(false);
  }
}
/** Up to 40 characters on each side of the error, on its own line, with a caret below. */
function excerpt(text: string, offset: number): string {
  const lineStart =
      Math.max(
        text.lastIndexOf("\n", offset - 1),
        text.lastIndexOf("\r", offset - 1),
      ) + 1,
    rest = text.slice(offset).search(/[\r\n]/),
    lineEnd = rest < 0 ? text.length : offset + rest,
    from = Math.max(offset ? lineStart : 0, offset - 40);
  const before = text.slice(from, offset).replace(/\t/g, " ");
  return (
    before +
    text.slice(offset, Math.min(lineEnd, offset + 40)).replace(/\t/g, " ") +
    "\n" +
    " ".repeat(before.length) +
    "^"
  );
}
