import type { RegexMatch } from "../models/regex-worker.models";

/** Names of the capture groups by index; undefined for groups without one. */
export function groupNames(
  pattern: string,
  flags: string,
): readonly (string | undefined)[] {
  const names: (string | undefined)[] = [];
  let classDepth = 0;
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern[i];
    if (c === "\\") i++;
    else if (c === "[" && (!classDepth || flags.includes("v"))) classDepth++;
    else if (c === "]" && classDepth) classDepth--;
    else if (c === "(" && !classDepth) {
      const rest = pattern.slice(i + 1);
      if (!rest.startsWith("?")) names.push(undefined);
      else {
        const name = /^\?<([^=!>][^>]*)>/.exec(rest)?.[1];
        if (name) names.push(name);
      }
    }
  }
  return names;
}

const REASONS: readonly (readonly [RegExp, string])[] = [
  [
    /unterminated character class|missing terminating \]/i,
    'Thiếu dấu "]" để đóng nhóm ký tự. Muốn tìm đúng dấu "[" thì viết "\\[".',
  ],
  [
    /unterminated group|missing \)/i,
    'Thiếu dấu ")" để đóng nhóm. Muốn tìm đúng dấu "(" thì viết "\\(".',
  ],
  [
    /unmatched '?\)|unmatched parenthes/i,
    'Thừa dấu ")". Muốn tìm đúng dấu ")" thì viết "\\)".',
  ],
  [
    /nothing to repeat/i,
    "Dấu lặp * + ? hoặc {} không có gì đứng ngay trước để lặp.",
  ],
  [
    /\\ at end of pattern/i,
    'Dấu "\\" ở cuối chưa có ký tự đi kèm. Muốn tìm đúng dấu "\\" thì viết "\\\\".',
  ],
  [
    /range out of order in character class/i,
    "Khoảng ký tự viết ngược: bên trái phải nhỏ hơn, ví dụ [a-z].",
  ],
  [
    /numbers out of order/i,
    "Số lần lặp viết ngược: số nhỏ đứng trước, ví dụ {2,5}.",
  ],
  [/duplicate capture group name/i, "Hai nhóm đang dùng cùng một tên."],
  [
    /invalid (capture )?group name|invalid capture group/i,
    "Tên nhóm sai: chỉ dùng chữ, số và _, ví dụ (?<nam>\\d{4}).",
  ],
  [/invalid named reference/i, "\\k<tên> trỏ tới một nhóm không có."],
  [/invalid property name/i, "Tên thuộc tính trong \\p{...} không có."],
  [
    /invalid group/i,
    'Phần sau "(?" không đúng cú pháp. Các dạng có: (?:…) (?=…) (?!…) (?<=…) (?<!…) (?<tên>…).',
  ],
  [
    /invalid (unicode )?escape|lone quantifier|incomplete quantifier|invalid character class/i,
    "Cờ u hoặc v kiểm tra chặt hơn: các dấu { } [ ] ( ) / và dấu \\ thừa phải viết đúng.",
  ],
];
/** Vietnamese reason for the common syntax errors, "" for the others; the browser's own words are shown beside it. */
export const explainSyntaxError = (detail: string): string =>
  REASONS.find(([pattern]) => pattern.test(detail))?.[1] ?? "";
/** "Invalid regular expression: /[/g: Unterminated character class" → the part that says what is wrong. */
export const syntaxReason = (detail: string): string =>
  detail.slice(detail.lastIndexOf(": ") + 1).trim();

export const MAX_HIGHLIGHTED = 20_000;
export interface Segment {
  readonly text: string;
  /** Position in the list of matches; undefined for text between matches. */
  readonly match?: number;
}
/** Cuts the text into plain and matched pieces, for the first `limit` characters only. */
export function highlight(
  text: string,
  matches: readonly RegexMatch[],
  limit = MAX_HIGHLIGHTED,
): readonly Segment[] {
  const segments: Segment[] = [];
  let at = 0;
  for (const [index, match] of matches.entries()) {
    if (match.start >= limit) break;
    if (match.start > at) segments.push({ text: text.slice(at, match.start) });
    const end = Math.min(match.end, limit);
    segments.push({ text: text.slice(match.start, end), match: index });
    at = end;
  }
  if (at < Math.min(text.length, limit))
    segments.push({ text: text.slice(at, limit) });
  return segments;
}
