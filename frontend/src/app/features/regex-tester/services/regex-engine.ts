import type { RegexMatch, RegexOutcome } from "../models/regex-worker.models";
export function executeRegex(
  pattern: string,
  flags: string,
  text: string,
): RegexOutcome {
  try {
    new RegExp("", flags);
  } catch {
    return { kind: "error", code: "invalid-flags" };
  }
  let regex: RegExp;
  try {
    regex = new RegExp(pattern, flags);
  } catch {
    return { kind: "error", code: "invalid-pattern" };
  }
  const matches: RegexMatch[] = [];
  let match: RegExpExecArray | null;
  try {
    while ((match = regex.exec(text)) !== null) {
      matches.push({
        value: match[0],
        start: match.index,
        end: match.index + match[0].length,
        captures: match
          .slice(1)
          .map((value, index) => ({
            index: index + 1,
            matched: value !== undefined,
            value: value ?? null,
          })),
        namedCaptures: Object.entries(match.groups ?? {}).map(
          ([name, value]) => ({
            name,
            matched: value !== undefined,
            value: value ?? null,
          }),
        ),
      });
      if (!regex.global) break;
      if (match[0].length === 0) {
        const index = regex.lastIndex;
        const first = text.charCodeAt(index),
          second = text.charCodeAt(index + 1);
        regex.lastIndex =
          index +
          ((flags.includes("u") || flags.includes("v")) &&
          first >= 0xd800 &&
          first <= 0xdbff &&
          second >= 0xdc00 &&
          second <= 0xdfff
            ? 2
            : 1);
      }
    }
    return { kind: "result", matches };
  } catch {
    return { kind: "error", code: "execution-failed" };
  }
}
