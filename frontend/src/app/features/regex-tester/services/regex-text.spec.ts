import { executeRegex } from "./regex-engine";
import {
  explainSyntaxError,
  groupNames,
  highlight,
  syntaxReason,
} from "./regex-text";
const run = (pattern: string, flags: string, text: string) => {
  const result = executeRegex(pattern, flags, text);
  if (result.kind !== "result") throw new Error(result.code);
  return result;
};
describe("FR-11-X05–X07 regex explanations, highlight and replacement", () => {
  it("numbers and names each group once, ignoring escapes, classes and lookarounds", () => {
    expect(
      groupNames(
        String.raw`(?<nam>\d{4})-(\d\d)(?:x)(?<=a)(?<!b)\([(](?<z>c)`,
        "",
      ),
    ).toEqual(["nam", undefined, "z"]);
    expect(groupNames("[[(]a](b)", "v")).toEqual([undefined]);
    expect(
      run("(?<nam>\\d{4})-(\\d\\d)", "", "2026-12").matches[0].captures,
    ).toEqual([
      { index: 1, name: "nam", matched: true, value: "2026" },
      { index: 2, name: undefined, matched: true, value: "12" },
    ]);
  });
  it("explains the syntax errors this browser engine reports", () => {
    for (const [pattern, flags, words] of [
      ["[", "", "]"],
      ["(a", "", ")"],
      ["a)", "", "Thừa"],
      ["*a", "", "lặp"],
      ["a\\", "", "cuối"],
      ["[z-a]", "", "ngược"],
      ["a{5,2}", "", "ngược"],
      ["(?<1a>x)", "", "Tên nhóm"],
      ["(?x)", "", "(?"],
      ["a{", "u", "Cờ u"],
      ["\\p{Nope}", "u", "thuộc tính"],
    ]) {
      const result = executeRegex(pattern, flags, "x");
      if (result.kind !== "error") throw new Error(pattern);
      expect(explainSyntaxError(result.detail ?? ""), pattern).toContain(words);
    }
    expect(explainSyntaxError("something new")).toBe("");
    expect(
      syntaxReason(
        "Invalid regular expression: /[/: Unterminated character class",
      ),
    ).toBe("Unterminated character class");
  });
  it("cuts the text at matches, also empty ones, and stops at the limit", () => {
    const text = "ab ab",
      { matches } = run("ab", "g", text);
    expect(highlight(text, matches)).toEqual([
      { text: "ab", match: 0 },
      { text: " " },
      { text: "ab", match: 1 },
    ]);
    expect(highlight(text, matches, 4).map((s) => s.text)).toEqual([
      "ab",
      " ",
      "a",
    ]);
    expect(highlight("ab", run("(?:)", "g", "ab").matches)).toEqual([
      { text: "", match: 0 },
      { text: "a" },
      { text: "", match: 1 },
      { text: "b" },
      { text: "", match: 2 },
    ]);
  });
  it("replaces with $1 and $<name> only when asked", () => {
    expect(run("(\\d+)", "g", "1 2").replaced).toBeUndefined();
    const replace = (replacement: string, flags = "g") => {
      const result = executeRegex(
        "(?<ngay>\\d\\d)/(\\d\\d)",
        flags,
        "24/12 25/12",
        replacement,
      );
      return result.kind === "result" ? result.replaced : result.code;
    };
    expect(replace("$2-$<ngay>")).toBe("12-24 12-25");
    expect(replace("x", "")).toBe("x 25/12");
    expect(replace("")).toBe(" ");
  });
});
