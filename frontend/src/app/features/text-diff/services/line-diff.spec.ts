import { diffLines, diffToText, foldUnchanged, splitLines } from "./line-diff";
const exact = { ignoreSpace: false, ignoreCase: false };
const lines = (...l: string[]) => l.join("\n");
const run = (a: string, b: string, o = exact) => {
  const r = diffLines(a, b, o);
  if (!r) throw new Error("too large");
  return r;
};
describe("FR-21 line diff", () => {
  it("marks changed lines with numbers of both sides (FR-21-S01)", () => {
    const r = run(lines("a", "b", "c", "d"), lines("a", "x", "c", "d", "e"));
    expect(r).toMatchObject({ added: 2, removed: 1, same: 3 });
    expect(r.rows.map((x) => [x.kind, x.left, x.right, x.text])).toEqual([
      ["same", 1, 1, "a"],
      ["remove", 2, null, "b"],
      ["add", null, 2, "x"],
      ["same", 3, 3, "c"],
      ["same", 4, 4, "d"],
      ["add", null, 5, "e"],
    ]);
  });
  it("rebuilds both texts and is minimal on random input", () => {
    let seed = 7;
    const next = (n: number) => (seed = (seed * 1103515245 + 12345) % 2 ** 31) % n;
    const naive = (a: string[], b: string[]): number => {
      const t = Array.from({ length: a.length + 1 }, () =>
        new Array<number>(b.length + 1).fill(0),
      );
      for (let i = 1; i <= a.length; i++)
        for (let j = 1; j <= b.length; j++)
          t[i][j] =
            a[i - 1] === b[j - 1]
              ? t[i - 1][j - 1] + 1
              : Math.max(t[i - 1][j], t[i][j - 1]);
      return t[a.length][b.length];
    };
    for (let round = 0; round < 200; round++) {
      const make = () => Array.from({ length: next(12) }, () => "abcd"[next(4)]);
      const a = make(),
        b = make(),
        r = run(a.join("\n"), b.join("\n"));
      expect(r.rows.filter((x) => x.kind !== "add").map((x) => x.text)).toEqual(a);
      expect(r.rows.filter((x) => x.kind !== "remove").map((x) => x.text)).toEqual(b);
      expect(r.same).toBe(naive(a, b));
    }
  });
  it("can ignore spaces and letter case (FR-21-S02)", () => {
    const a = lines("  Xin  chào ", "ĐỒNG Ý"),
      b = lines("Xin chào", "đồng ý");
    expect(run(a, b).same).toBe(0);
    expect(run(a, b, { ignoreSpace: true, ignoreCase: false }).same).toBe(1);
    expect(run(a, b, { ignoreSpace: true, ignoreCase: true })).toMatchObject({
      same: 2,
      added: 0,
      removed: 0,
    });
  });
  it("treats line endings alike, empty text as no lines, a last break as an empty line", () => {
    expect(splitLines("")).toEqual([]);
    expect(run("a\r\nb\rc", "a\nb\nc").same).toBe(3);
    expect(run("", "")).toMatchObject({ rows: [] });
    expect(run("", "a")).toMatchObject({ added: 1, removed: 0 });
    expect(run("a", "")).toMatchObject({ added: 0, removed: 1 });
    expect(run("a", "a\n")).toMatchObject({ added: 1, same: 1 });
  });
  const many = (prefix: string, n: number) =>
    Array.from({ length: n }, (_, i) => prefix + i).join("\n");
  it("compares long texts that differ at both ends (FR-21-S03)", () => {
    const middle = many("dòng ", 3_000);
    expect(run("đầu cũ\n" + middle + "\ncuối cũ", "đầu mới\n" + middle + "\ncuối mới")).toMatchObject({
      same: 3_000,
      added: 2,
      removed: 2,
    });
    // Every line different: nothing to search, so no limit applies.
    expect(run(many("a", 20_000), many("b", 20_000))).toMatchObject({
      same: 0,
      added: 20_000,
      removed: 20_000,
    });
  });
  it("rebuilds long texts after scattered random edits", () => {
    let seed = 11;
    const next = (n: number) =>
      (seed = (seed * 1103515245 + 12345) % 2 ** 31) % n;
    for (let round = 0; round < 5; round++) {
      const a = Array.from({ length: 5_000 }, () => "dòng " + next(800)),
        b = a.flatMap((line) => {
          const roll = next(20);
          return roll === 0 ? [] : roll === 1 ? [line, "mới " + next(50)] : roll === 2 ? ["dòng " + next(800)] : [line];
        }),
        r = run(a.join("\n"), b.join("\n"));
      expect(r.rows.filter((x) => x.kind !== "add").map((x) => x.text)).toEqual(a);
      expect(r.rows.filter((x) => x.kind !== "remove").map((x) => x.text)).toEqual(b);
      expect(r.rows.filter((x) => x.left).map((x) => x.left)).toEqual(a.map((_, i) => i + 1));
      expect(r.same).toBeGreaterThan(4_000);
    }
  });
  it("gives up instead of hanging on texts that differ everywhere (FR-21-S03)", () => {
    const shuffled = (step: number) =>
      Array.from({ length: 30_011 }, (_, i) => (i * step) % 30_011).join("\n");
    const started = performance.now();
    expect(diffLines(shuffled(1), shuffled(7_919), exact)).toBeNull();
    // Few different lines, repeated: the number of comparisons is what grows.
    const repeated = (p: number, q: number) =>
      Array.from({ length: 200_000 }, (_, i) => (i % p < q ? "a" : "b")).join("\n");
    diffLines(repeated(7, 3), repeated(11, 6), exact);
    expect(performance.now() - started).toBeLessThan(8_000);
  });
  it("refuses more edits than the limit but not large equal texts (FR-21-S03)", () => {
    expect(diffLines("a\nb\nc\nd", "d\nc\nb\na", exact, 5)).toBeNull();
    expect(diffLines("a\nb\nc\nd", "d\nc\nb\na", exact, 6)?.same).toBe(1);
    const big = many("dòng ", 50_000);
    expect(run(big, big + "\ncuối")).toMatchObject({ same: 50_000, added: 1 });
  });
  it("folds long equal runs and prints a readable text (FR-21-S04)", () => {
    const base = Array.from({ length: 12 }, (_, i) => String(i + 1));
    const changed = [...base];
    changed[5] = "sáu";
    const folded = foldUnchanged(
      run(base.join("\n"), changed.join("\n")).rows,
      2,
    );
    expect(diffToText(folded)).toBe(
      lines(
        "… 3 dòng giống nhau …",
        "  4",
        "  5",
        "- 6",
        "+ sáu",
        "  7",
        "  8",
        "… 4 dòng giống nhau …",
      ),
    );
  });
});
