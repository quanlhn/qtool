export interface DiffOptions {
  readonly ignoreSpace: boolean;
  readonly ignoreCase: boolean;
}
export interface DiffRow {
  readonly kind: "same" | "add" | "remove";
  /** 1-based line numbers; null on the side that does not have the line. */
  readonly left: number | null;
  readonly right: number | null;
  readonly text: string;
}
export interface DiffGap {
  readonly kind: "gap";
  readonly hidden: number;
}
export interface LineDiff {
  readonly rows: readonly DiffRow[];
  readonly added: number;
  readonly removed: number;
  readonly same: number;
}
/** Added plus removed lines among lines that occur on both sides; the search keeps about 50 MB at this limit. */
export const MAX_EDITS = 5_000;
/** Line comparisons; stops texts made of the same few lines, which are slow at any number of edits. */
const MAX_STEPS = 100_000_000;

/** An empty text has no lines; a final line break therefore shows up as one empty last line. */
export const splitLines = (text: string): string[] =>
  text === "" ? [] : text.split(/\r\n|\r|\n/);

const keyOf = (line: string, o: DiffOptions): string => {
  const text = o.ignoreSpace ? line.trim().replace(/\s+/g, " ") : line;
  return o.ignoreCase ? text.toLowerCase() : text;
};

/** Smallest set of added and removed lines. null when the two texts differ in too many places. */
export function diffLines(
  leftText: string,
  rightText: string,
  options: DiffOptions,
  maxEdits = MAX_EDITS,
): LineDiff | null {
  const left = splitLines(leftText),
    right = splitLines(rightText),
    ids = new Map<string, number>();
  const idOf = (line: string): number => {
    const key = keyOf(line, options);
    let id = ids.get(key);
    if (id === undefined) ids.set(key, (id = ids.size));
    return id;
  };
  const a = Int32Array.from(left, idOf),
    b = Int32Array.from(right, idOf);
  let start = 0,
    endA = a.length,
    endB = b.length;
  while (start < endA && start < endB && a[start] === b[start]) start++;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA--;
    endB--;
  }
  // A line that the other side does not have can never match, so leaving it out keeps the result minimal.
  const inA = new Uint8Array(ids.size),
    inB = new Uint8Array(ids.size);
  for (let i = start; i < endA; i++) inA[a[i]] = 1;
  for (let j = start; j < endB; j++) inB[b[j]] = 1;
  const indexA: number[] = [],
    indexB: number[] = [];
  for (let i = start; i < endA; i++) if (inB[a[i]]) indexA.push(i);
  for (let j = start; j < endB; j++) if (inA[b[j]]) indexB.push(j);
  const matches = matchLines(
    Int32Array.from(indexA, (i) => a[i]),
    Int32Array.from(indexB, (j) => b[j]),
    maxEdits,
  );
  if (!matches) return null;

  const rows: DiffRow[] = [];
  let i = 0,
    j = 0;
  /** Removed lines, then added lines, up to the next equal pair. */
  const changesUntil = (nextA: number, nextB: number): void => {
    for (; i < nextA; i++)
      rows.push({ kind: "remove", left: i + 1, right: null, text: left[i] });
    for (; j < nextB; j++)
      rows.push({ kind: "add", left: null, right: j + 1, text: right[j] });
  };
  const same = (): void => {
    rows.push({ kind: "same", left: i + 1, right: j + 1, text: right[j] });
    i++;
    j++;
  };
  while (i < start) same();
  for (const [x, y] of matches) {
    changesUntil(indexA[x], indexB[y]);
    same();
  }
  changesUntil(endA, endB);
  while (i < a.length) same();
  const count = (kind: DiffRow["kind"]) =>
    rows.reduce((n, r) => n + (r.kind === kind ? 1 : 0), 0);
  return {
    rows,
    added: count("add"),
    removed: count("remove"),
    same: count("same"),
  };
}

/**
 * Myers' O(ND) search: `reach[k]` is the furthest x on diagonal k = x − y after d edits, and `trace` keeps every
 * round to walk back. Returns the equal pairs in order, or null past `maxEdits` or MAX_STEPS.
 */
function matchLines(
  a: Int32Array,
  b: Int32Array,
  maxEdits: number,
): [number, number][] | null {
  const n = a.length,
    m = b.length,
    limit = Math.min(n + m, maxEdits),
    offset = limit + 1,
    reach = new Int32Array(2 * limit + 3).fill(-1),
    trace: Int32Array[] = [];
  let steps = 0;
  for (let d = 0; d <= limit; d++) {
    const round = new Int32Array(d + 1).fill(-1);
    trace.push(round);
    // Diagonals outside −m…n lie beyond the texts.
    const from = -d + 2 * Math.max(0, d - m),
      to = d - 2 * Math.max(0, d - n);
    for (let k = from; k <= to; k += 2) {
      let x =
        d === 0
          ? 0
          : goesDown(k, d, reach[offset + k - 1], reach[offset + k + 1])
            ? reach[offset + k + 1]
            : reach[offset + k - 1] + 1;
      const before = x;
      while (x < n && x - k < m && a[x] === b[x - k]) x++;
      steps += x - before + 1;
      reach[offset + k] = x;
      round[(k + d) / 2] = x;
      if (x >= n && x - k >= m) return walkBack(trace, n, m);
    }
    if (steps > MAX_STEPS) return null;
  }
  return null;
}
const goesDown = (k: number, d: number, below: number, above: number) =>
  k === -d || (k !== d && below < above);
function walkBack(
  trace: readonly Int32Array[],
  n: number,
  m: number,
): [number, number][] {
  const matches: [number, number][] = [];
  let x = n,
    y = m;
  for (let d = trace.length - 1; d >= 0; d--) {
    const k = x - y,
      reached = (diagonal: number) =>
        trace[d - 1][(diagonal + d - 1) / 2] ?? -1,
      down = d > 0 && goesDown(k, d, reached(k - 1), reached(k + 1)),
      previousX = d === 0 ? 0 : reached(down ? k + 1 : k - 1),
      snakeStart = d === 0 || down ? previousX : previousX + 1;
    while (x > snakeStart) matches.push([--x, --y]);
    if (d) {
      x = previousX;
      y = previousX - (down ? k + 1 : k - 1);
    }
  }
  return matches.reverse();
}

/** Keeps `context` equal lines around each change; longer equal runs become one gap row. */
export function foldUnchanged(
  rows: readonly DiffRow[],
  context: number,
): readonly (DiffRow | DiffGap)[] {
  const keep = new Uint8Array(rows.length);
  rows.forEach((row, i) => {
    if (row.kind !== "same")
      keep.fill(1, Math.max(0, i - context), i + context + 1);
  });
  const out: (DiffRow | DiffGap)[] = [];
  let hidden = 0;
  const flush = () => {
    if (hidden) out.push({ kind: "gap", hidden });
    hidden = 0;
  };
  rows.forEach((row, i) => {
    if (keep[i]) {
      flush();
      out.push(row);
    } else hidden++;
  });
  flush();
  return out;
}

/** Plain text for pasting into a message; not a patch file. */
export const diffToText = (rows: readonly (DiffRow | DiffGap)[]): string =>
  rows
    .map((r) =>
      r.kind === "gap"
        ? `… ${r.hidden} dòng giống nhau …`
        : (r.kind === "add" ? "+ " : r.kind === "remove" ? "- " : "  ") +
          r.text,
    )
    .join("\n");
