export interface TextStats {
  readonly characters: number;
  readonly charactersNoSpaces: number;
  readonly words: number;
  readonly lines: number;
  readonly paragraphs: number;
  readonly bytes: number;
}
/** One character = one code point after NFC, so "ế" typed with combining marks still counts once. */
export function countText(text: string): TextStats {
  const normalized = text.normalize("NFC").replace(/\r\n?/g, "\n");
  let characters = 0,
    charactersNoSpaces = 0;
  for (const c of normalized) {
    if (c === "\n") continue;
    characters++;
    if (!/\s/u.test(c)) charactersNoSpaces++;
  }
  return {
    characters,
    charactersNoSpaces,
    // A word needs a letter or digit: "—" alone is not a word, "e-mail" and "3,5" are one each.
    words: normalized
      .split(/\s+/u)
      .filter((w) => /[\p{L}\p{N}]/u.test(w)).length,
    lines: normalized ? normalized.split("\n").length : 0,
    paragraphs: normalized.split(/\n\s*\n/u).filter((p) => p.trim()).length,
    bytes: new TextEncoder().encode(text).length,
  };
}

const lines = (text: string) => text.split(/\r\n|\r|\n/);
const mapLines = (text: string, f: (line: string) => string) =>
  lines(text).map(f).join("\n");
const VI = "vi";
const collator = new Intl.Collator(VI, { numeric: true, sensitivity: "variant" });

const removeMarks = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .normalize("NFC");
const capitalize = (text: string, start: RegExp) =>
  text
    .normalize("NFC")
    .toLocaleLowerCase(VI)
    .replace(start, (m) => m.toLocaleUpperCase(VI));

export interface TextOperation {
  readonly id: string;
  readonly label: string;
  readonly group: "Dọn dẹp" | "Chữ hoa, chữ thường" | "Dòng";
  readonly apply: (text: string) => string;
}
export const TEXT_OPERATIONS: readonly TextOperation[] = [
  {
    id: "spaces",
    label: "Bỏ khoảng trắng thừa",
    group: "Dọn dẹp",
    // Zero-width characters come along when copying from web pages and break search.
    apply: (t) =>
      mapLines(t.replace(/[\u200B\u2060\uFEFF]/g, ""), (l) =>
        l.replace(/[^\S\n]+/gu, " ").trim(),
      ),
  },
  {
    id: "empty-lines",
    label: "Bỏ dòng trống",
    group: "Dọn dẹp",
    apply: (t) =>
      lines(t)
        .filter((l) => l.trim())
        .join("\n"),
  },
  {
    id: "join-paragraph",
    label: "Nối dòng trong từng đoạn",
    group: "Dọn dẹp",
    apply: (t) =>
      lines(t)
        .join("\n")
        .split(/\n[^\S\n]*(?:\n[^\S\n]*)+/u)
        .map(joinLines)
        .filter(Boolean)
        .join("\n\n"),
  },
  {
    id: "join-all",
    label: "Bỏ mọi xuống dòng",
    group: "Dọn dẹp",
    apply: (t) => joinLines(lines(t).join("\n")),
  },
  {
    id: "marks",
    label: "Bỏ dấu tiếng Việt",
    group: "Dọn dẹp",
    apply: removeMarks,
  },
  {
    id: "upper",
    label: "CHỮ HOA",
    group: "Chữ hoa, chữ thường",
    apply: (t) => t.toLocaleUpperCase(VI),
  },
  {
    id: "lower",
    label: "chữ thường",
    group: "Chữ hoa, chữ thường",
    apply: (t) => t.toLocaleLowerCase(VI),
  },
  {
    id: "title",
    label: "Viết Hoa Từng Từ",
    group: "Chữ hoa, chữ thường",
    apply: (t) => capitalize(t, /(?<![\p{L}\p{N}])\p{L}/gu),
  },
  {
    id: "sentence",
    label: "Viết hoa đầu câu",
    group: "Chữ hoa, chữ thường",
    apply: sentenceCase,
  },
  {
    id: "sort",
    label: "Sắp xếp A→Z",
    group: "Dòng",
    apply: (t) => lines(t).sort(collator.compare).join("\n"),
  },
  {
    id: "sort-desc",
    label: "Sắp xếp Z→A",
    group: "Dòng",
    apply: (t) =>
      lines(t)
        .sort((a, b) => collator.compare(b, a))
        .join("\n"),
  },
  {
    id: "dedupe",
    label: "Lọc dòng trùng",
    group: "Dòng",
    apply: (t) => [...new Set(lines(t))].join("\n"),
  },
];
/** One pass over the text; a regular expression here goes back over long runs of punctuation or blank lines. */
function sentenceCase(text: string): string {
  const out: string[] = [];
  let atStart = true,
    ended = false;
  for (const c of text.normalize("NFC").toLocaleLowerCase(VI)) {
    if (/\p{L}/u.test(c)) {
      out.push(atStart ? c.toLocaleUpperCase(VI) : c);
      atStart = ended = false;
      continue;
    }
    out.push(c);
    if (c === "\n" || c === "\r") atStart = true;
    else if (/\p{N}/u.test(c)) atStart = ended = false;
    else if (/[.!?…]/.test(c)) ended = true;
    else if (/\s/u.test(c)) {
      atStart ||= ended;
      ended = false;
    } else if (!/[”"’')\]]/.test(c)) ended = false;
  }
  return out.join("");
}
function joinLines(text: string): string {
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .join(" ");
}
