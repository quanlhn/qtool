export type EpochMode = "auto" | "seconds" | "milliseconds";
export type EpochUnit = Exclude<EpochMode, "auto">;
export interface EpochInterpretation {
  readonly unit: EpochUnit;
  readonly iso: string;
  readonly local: string;
  readonly timeZone: string;
}
const LIMIT_MS = 8_640_000_000_000_000n;
export const EPOCH_ERRORS = {
  empty: "Nhập số epoch.",
  integer:
    "Epoch phải là số nguyên, không có phần thập phân, chữ hoặc ký hiệu.",
  range:
    "Giá trị nằm ngoài phạm vi ngày hỗ trợ (±8.640.000.000.000.000 mili giây quanh năm 1970).",
} as const;

/** BigInt until the range check so values above 2^53 are not silently rounded (research R6). */
export function interpretEpoch(
  raw: string,
  mode: EpochMode,
  timeZone: string,
): { error?: string; options: EpochInterpretation[] } {
  const text = raw.trim();
  if (!text) return { error: EPOCH_ERRORS.empty, options: [] };
  if (!/^-?\d+$/.test(text))
    return { error: EPOCH_ERRORS.integer, options: [] };
  const value = BigInt(text),
    digits = text.replace(/^-?0*/, "").length;
  const units: EpochUnit[] =
    mode !== "auto"
      ? [mode]
      : digits === 10
        ? ["seconds"]
        : digits === 13
          ? ["milliseconds"]
          : ["seconds", "milliseconds"];
  const format = new Intl.DateTimeFormat("vi-VN", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    fractionalSecondDigits: 3,
    hourCycle: "h23",
  });
  const seen = new Set<bigint>(),
    options: EpochInterpretation[] = [];
  for (const unit of units) {
    const ms = unit === "seconds" ? value * 1000n : value;
    if (ms > LIMIT_MS || ms < -LIMIT_MS || seen.has(ms)) continue;
    seen.add(ms);
    const date = new Date(Number(ms));
    options.push({
      unit,
      iso: date.toISOString(),
      local: format.format(date),
      timeZone,
    });
  }
  return options.length
    ? { options }
    : { error: EPOCH_ERRORS.range, options: [] };
}
