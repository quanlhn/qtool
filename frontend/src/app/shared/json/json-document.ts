/**
 * Small JSON reader that keeps what JSON.parse loses: the exact text of numbers (12345678901234567890, 1.0),
 * duplicate keys, key order, and the line/column of the first error. Input is never evaluated.
 */
export type JsonNode =
  | { readonly kind: "literal"; readonly raw: string }
  | { readonly kind: "string"; readonly raw: string }
  | { readonly kind: "array"; readonly items: readonly JsonNode[] }
  | { readonly kind: "object"; readonly entries: readonly JsonEntry[] };
export interface JsonEntry {
  /** Key as written, with its quotes. */
  readonly raw: string;
  readonly key: string;
  readonly offset: number;
  readonly value: JsonNode;
}
export interface JsonError {
  readonly message: string;
  readonly offset: number;
  readonly line: number;
  readonly column: number;
}
export type JsonResult =
  | { readonly ok: true; readonly root: JsonNode }
  | { readonly ok: false; readonly error: JsonError };

const MAX_DEPTH = 500;
class JsonSyntaxError extends Error {
  constructor(
    message: string,
    readonly offset: number,
  ) {
    super(message);
  }
}

/** Line and column start at 1; column counts UTF-16 units like editors do. */
export function locate(
  text: string,
  offset: number,
): { line: number; column: number } {
  let line = 1,
    start = 0;
  for (let i = 0; i < offset; i++) {
    const c = text[i];
    if (c === "\n" || (c === "\r" && text[i + 1] !== "\n")) {
      line++;
      start = i + 1;
    }
  }
  return { line, column: offset - start + 1 };
}

export function parseJson(text: string): JsonResult {
  try {
    return { ok: true, root: new Reader(text).read() };
  } catch (e) {
    if (!(e instanceof JsonSyntaxError)) throw e;
    return {
      ok: false,
      error: {
        message: e.message,
        offset: e.offset,
        ...locate(text, e.offset),
      },
    };
  }
}

class Reader {
  private at = 0;
  constructor(private readonly text: string) {
    if (text.charCodeAt(0) === 0xfeff) this.at = 1;
  }
  read(): JsonNode {
    this.skip();
    if (this.at >= this.text.length) this.fail("Chưa có nội dung JSON.");
    const root = this.value(0);
    this.skip();
    if (this.at < this.text.length)
      this.fail(
        `Thừa nội dung sau khi JSON đã kết thúc (${this.shown()}). Một tài liệu chỉ có một giá trị gốc.`,
      );
    return root;
  }
  private fail(message: string, offset = this.at): never {
    throw new JsonSyntaxError(message, offset);
  }
  private shown(): string {
    const c = this.text.codePointAt(this.at);
    if (c === undefined) return "hết nội dung";
    return c < 32 || c === 0xa0 || c === 0xfeff || (c >= 0x2000 && c < 0x2010)
      ? "ký tự ẩn U+" + c.toString(16).toUpperCase().padStart(4, "0")
      : "“" + String.fromCodePoint(c) + "”";
  }
  private skip(): void {
    while (" \t\n\r".includes(this.text[this.at] ?? "x")) this.at++;
  }
  private value(depth: number): JsonNode {
    if (depth > MAX_DEPTH) this.fail(`JSON lồng quá ${MAX_DEPTH} cấp.`);
    const c = this.text[this.at];
    if (c === "{") return this.object(depth);
    if (c === "[") return this.array(depth);
    if (c === '"') return { kind: "string", raw: this.string() };
    if (c === "-" || (c >= "0" && c <= "9")) return this.number();
    const word = /[A-Za-z_$][\w$]*/y;
    word.lastIndex = this.at;
    const name = word.exec(this.text)?.[0];
    if (name === "true" || name === "false" || name === "null") {
      this.at += name.length;
      return { kind: "literal", raw: name };
    }
    if (c === undefined) this.fail("JSON kết thúc sớm, còn thiếu một giá trị.");
    if (c === "'") this.fail("Chuỗi phải nằm trong dấu nháy kép, không phải nháy đơn.");
    if (c === "/") this.fail("JSON không cho phép chú thích.");
    if (name)
      this.fail(
        `Giá trị “${name.slice(0, 30)}” không hợp lệ. Chuỗi cần dấu nháy kép; từ khóa chỉ gồm true, false, null viết thường.`,
      );
    this.fail(`Cần một giá trị nhưng gặp ${this.shown()}.`);
  }
  private object(depth: number): JsonNode {
    const open = this.at++,
      entries: JsonEntry[] = [];
    this.skip();
    if (this.text[this.at] === "}") {
      this.at++;
      return { kind: "object", entries };
    }
    for (;;) {
      this.skip();
      const offset = this.at;
      if (offset >= this.text.length)
        this.fail(`Thiếu dấu } cho đối tượng ${this.openedAt(open)}.`);
      if (this.text[offset] === "}")
        this.fail("Thừa dấu phẩy trước dấu }.", this.lastComma());
      if (this.text[offset] !== '"')
        this.fail(
          `Tên khóa phải nằm trong dấu nháy kép nhưng gặp ${this.shown()}.`,
        );
      const raw = this.string();
      this.skip();
      if (this.text[this.at] !== ":")
        this.fail(`Cần dấu : sau tên khóa nhưng gặp ${this.shown()}.`);
      this.at++;
      this.skip();
      const value = this.value(depth + 1);
      entries.push({ raw, key: JSON.parse(raw) as string, offset, value });
      this.skip();
      const next = this.text[this.at];
      if (next === "}") {
        this.at++;
        return { kind: "object", entries };
      }
      if (next === undefined)
        this.fail(`Thiếu dấu } cho đối tượng ${this.openedAt(open)}.`);
      if (next !== ",")
        this.fail(`Cần dấu phẩy hoặc dấu } nhưng gặp ${this.shown()}.`);
      this.at++;
    }
  }
  private array(depth: number): JsonNode {
    const open = this.at++,
      items: JsonNode[] = [];
    this.skip();
    if (this.text[this.at] === "]") {
      this.at++;
      return { kind: "array", items };
    }
    for (;;) {
      this.skip();
      if (this.at >= this.text.length)
        this.fail(`Thiếu dấu ] cho mảng ${this.openedAt(open)}.`);
      if (this.text[this.at] === "]")
        this.fail("Thừa dấu phẩy trước dấu ].", this.lastComma());
      items.push(this.value(depth + 1));
      this.skip();
      const next = this.text[this.at];
      if (next === "]") {
        this.at++;
        return { kind: "array", items };
      }
      if (next === undefined)
        this.fail(`Thiếu dấu ] cho mảng ${this.openedAt(open)}.`);
      if (next !== ",")
        this.fail(`Cần dấu phẩy hoặc dấu ] nhưng gặp ${this.shown()}.`);
      this.at++;
    }
  }
  private openedAt(offset: number): string {
    const { line, column } = locate(this.text, offset);
    return `mở ở dòng ${line}, cột ${column}`;
  }
  private lastComma(): number {
    return this.text.lastIndexOf(",", this.at);
  }
  private string(): string {
    const start = this.at++;
    for (;;) {
      const c = this.text[this.at];
      if (c === undefined || c === "\n" || c === "\r")
        this.fail("Chuỗi thiếu dấu nháy kép đóng.", start);
      if (c < " ")
        this.fail(
          `Chuỗi chứa ${this.shown()}, phải viết dạng thoát như \\t hoặc \\u0009.`,
        );
      if (c === '"') {
        this.at++;
        return this.text.slice(start, this.at);
      }
      if (c === "\\") {
        const escape = /\\(?:["\\/bfnrt]|u[0-9a-fA-F]{4})/y;
        escape.lastIndex = this.at;
        const found = escape.exec(this.text);
        if (!found)
          this.fail(
            "Ký tự thoát không hợp lệ. Dấu \\ trong chuỗi phải viết thành \\\\.",
          );
        this.at += found[0].length;
      } else this.at++;
    }
  }
  private number(): JsonNode {
    const token = /[-+\w.]+/y;
    token.lastIndex = this.at;
    const raw = token.exec(this.text)?.[0] ?? "";
    if (!/^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][-+]?\d+)?$/.test(raw))
      this.fail(
        /^-?0\d/.test(raw)
          ? `Số “${raw.slice(0, 30)}” không được có số 0 ở đầu.`
          : `Số “${raw.slice(0, 30)}” không hợp lệ.`,
      );
    this.at += raw.length;
    return { kind: "literal", raw };
  }
}

const byKey = (a: JsonEntry, b: JsonEntry) =>
  a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
/** `indent` "" gives one line. Sorting is by UTF-16 code unit, at every level; array order never changes. */
export function printJson(
  node: JsonNode,
  indent: string,
  sortKeys = false,
): string {
  const out: string[] = [];
  const write = (n: JsonNode, pad: string): void => {
    if (n.kind === "literal" || n.kind === "string") {
      out.push(n.raw);
      return;
    }
    const isArray = n.kind === "array",
      size = isArray ? n.items.length : n.entries.length;
    if (!size) {
      out.push(isArray ? "[]" : "{}");
      return;
    }
    const inner = pad + indent;
    out.push(isArray ? "[" : "{");
    const separate = (i: number) =>
      out.push(i ? "," : "", indent ? "\n" + inner : "");
    if (isArray)
      n.items.forEach((item, i) => {
        separate(i);
        write(item, inner);
      });
    else
      (sortKeys ? [...n.entries].sort(byKey) : n.entries).forEach((e, i) => {
        separate(i);
        out.push(e.raw, indent ? ": " : ":");
        write(e.value, inner);
      });
    out.push(indent ? "\n" + pad : "", isArray ? "]" : "}");
  };
  write(node, "");
  return out.join("");
}

export interface JsonSummary {
  readonly keys: number;
  readonly items: number;
  readonly depth: number;
  readonly duplicates: readonly { readonly key: string; offset: number }[];
}
export function summarizeJson(root: JsonNode): JsonSummary {
  let keys = 0,
    items = 0,
    depth = 0;
  const duplicates: { key: string; offset: number }[] = [];
  const visit = (n: JsonNode, level: number): void => {
    if (n.kind !== "array" && n.kind !== "object") return;
    depth = Math.max(depth, level);
    if (n.kind === "array") {
      items += n.items.length;
      for (const item of n.items) visit(item, level + 1);
      return;
    }
    keys += n.entries.length;
    const seen = new Set<string>();
    for (const e of n.entries) {
      if (seen.has(e.key)) duplicates.push({ key: e.key, offset: e.offset });
      seen.add(e.key);
      visit(e.value, level + 1);
    }
  };
  visit(root, 1);
  return { keys, items, depth, duplicates };
}
