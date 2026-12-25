import { executeRegex } from "./regex-engine";
describe("FR-11 JavaScript regex semantics", () => {
  it("preserves global/sticky and capture identities", () => {
    const result = executeRegex("(ab)", "g", "ab ab");
    if (result.kind !== "result") throw new Error();
    expect(result.matches.map((m) => [m.start, m.end])).toEqual([
      [0, 2],
      [3, 5],
    ]);
    expect(result.matches[0].captures[0]).toMatchObject({
      index: 1,
      value: "ab",
      matched: true,
    });
    const sticky = executeRegex("ab", "gy", "ab ab");
    if (sticky.kind === "result") expect(sticky.matches).toHaveLength(1);
    const optional = executeRegex("(a)?()", "", "");
    if (optional.kind === "result")
      expect(optional.matches[0].captures).toEqual([
        { index: 1, name: undefined, matched: false, value: null },
        { index: 2, name: undefined, matched: true, value: "" },
      ]);
  });
  it("advances empty matches in UTF16 without looping forever", () => {
    for (const [flags, indices] of [
      ["g", [0, 1, 2]],
      ["gu", [0, 2]],
      ["gv", [0, 2]],
    ] as const) {
      const result = executeRegex("(?:)", flags, "😀");
      if (result.kind !== "result") throw new Error();
      expect(result.matches.map((m) => m.start)).toEqual(indices);
    }
    expect(executeRegex("[", "", "x")).toMatchObject({
      kind: "error",
      code: "invalid-pattern",
    });
    expect(executeRegex("x", "gg", "x")).toMatchObject({
      kind: "error",
      code: "invalid-flags",
    });
  });
});
