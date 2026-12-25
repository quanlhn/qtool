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
    words: normalized.split(/\s+/u).filter((w) => /[\p{L}\p{N}]/u.test(w))
      .length,
    lines: normalized ? normalized.split("\n").length : 0,
    paragraphs: normalized.split(/\n\s*\n/u).filter((p) => p.trim()).length,
    bytes: new TextEncoder().encode(text).length,
  };
}

const lines = (text: string) => text.split(/\r\n|\r|\n/);
const mapLines = (text: string, f: (line: string) => string) =>
  lines(text).map(f).join("\n");
const VI = "vi";
const collator = new Intl.Collator(VI, {
  numeric: true,
  sensitivity: "variant",
});

const removeMarks = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .normalize("NFC");
/** A run of letters and digits; "v1.5", "www.abc.vn" and "an@abc.vn" are one word each. */
const WORD = /[\p{L}\p{N}\p{M}]+(?:[.@][\p{L}\p{N}\p{M}]+)*/gu;
/**
 * Lower-cases each word, or its first letter up, but leaves alone (FR-26-V07): words with a dot or @ inside, words with
 * a capital after a small letter (GitHub), and words of two or more capitals (API, HCM). The last rule is off for a line
 * of three or more words, or a whole text, typed only in capitals.
 */
function changeCase(
  text: string,
  startsUpper: (word: string) => boolean,
  between: (gap: string) => void = () => {},
): string {
  const upper = (t: string) => t.toLocaleUpperCase(VI),
    lower = (t: string) => t.toLocaleLowerCase(VI),
    all = text.normalize("NFC"),
    shouted = (t: string) => t === upper(t),
    allShouted = shouted(all);
  return all
    .split(/(\r\n|\r|\n)/)
    .map((line, i) => {
      if (i % 2) {
        between(line);
        return line;
      }
      const flat =
        allShouted || (shouted(line) && (line.match(WORD)?.length ?? 0) >= 3);
      let out = "",
        at = 0;
      for (const { 0: word, index } of line.matchAll(WORD)) {
        const gap = line.slice(at, index);
        between(gap);
        const first = startsUpper(word),
          keep =
            /[.@]|^\P{Ll}*\p{Ll}.*\p{Lu}/u.test(word) ||
            (!flat && shouted(word) && /\p{L}.*\p{L}/u.test(word)),
          small = lower(word);
        out +=
          gap +
          (keep ? word : first ? upper(small[0]) + small.slice(1) : small);
        at = index + word.length;
      }
      between(line.slice(at));
      return out + line.slice(at);
    })
    .join("");
}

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
    apply: (t) => changeCase(t, () => true),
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
function sentenceCase(text: string): string {
  let atStart = true,
    ended = false;
  return changeCase(
    text,
    () => {
      const first = atStart;
      atStart = ended = false;
      return first;
    },
    (gap) => {
      for (const c of gap) {
        if (c === "\n" || c === "\r") atStart = true;
        else if (/[.!?…]/.test(c)) ended = true;
        else if (/\s/u.test(c)) {
          atStart ||= ended;
          ended = false;
        } else if (!/[”"’')\]]/.test(c)) ended = false;
      }
    },
  );
}
function joinLines(text: string): string {
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .join(" ");
}
