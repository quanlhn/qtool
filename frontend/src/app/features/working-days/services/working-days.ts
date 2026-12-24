import {
  CivilDate,
  FieldResult,
  formatDmy,
  fromDays,
  parseDmy,
  toDays,
} from "../../date-calculator/services/civil-date";

/** 0 = Sunday … 6 = Saturday, like Date.getDay(). */
export const weekdayOf = (days: number): number => (((days + 4) % 7) + 7) % 7;
export const MAX_RANGE_DAYS = 36_600;
export const MAX_SHIFT = 10_000;
const MAX_HOLIDAY_LINES = 1_000;

export interface Holidays {
  /** Exact day numbers. */
  readonly days: ReadonlySet<number>;
  /** month * 100 + day, repeated every year. */
  readonly yearly: ReadonlySet<number>;
  readonly errors: readonly string[];
}
/** One entry per line: DD/MM/YYYY, a range "DD/MM/YYYY - DD/MM/YYYY", or DD/MM for every year; a note may follow. */
export function parseHolidays(text: string): Holidays {
  const days = new Set<number>(),
    yearly = new Set<number>(),
    errors: string[] = [],
    lines = text.split(/\r\n|\r|\n/);
  if (lines.length > MAX_HOLIDAY_LINES)
    return {
      days,
      yearly,
      errors: [`Danh sách tối đa ${MAX_HOLIDAY_LINES} dòng.`],
    };
  lines.forEach((raw, index) => {
    const line = raw.trim(),
      fail = (message: string) =>
        void errors.push(`Dòng ${index + 1}: ${message}`);
    if (!line) return;
    const m =
      /^(\d{1,2}\/\d{1,2}(?:\/\d{4})?)(?:\s*(?:-|–|—|đến)\s*(\d{1,2}\/\d{1,2}(?:\/\d{4})?))?(?=$|[\s:,;(–—-])/u.exec(
        line,
      );
    if (!m) return fail("viết ngày theo dạng DD/MM/YYYY hoặc DD/MM.");
    const hasYear = (t: string) => t.split("/").length === 3;
    if (!hasYear(m[1])) {
      if (m[2]) return fail("khoảng ngày cần đủ năm ở cả hai đầu.");
      // A leap year accepts 29/02.
      const date = parseDmy(m[1] + "/2000");
      if (!date.ok) return fail(`ngày ${m[1]} không tồn tại.`);
      yearly.add(date.value.month * 100 + date.value.day);
      return;
    }
    const start = parseDmy(m[1]);
    if (!start.ok) return fail(start.error);
    const from = toDays(start.value);
    if (!m[2]) return void days.add(from);
    if (!hasYear(m[2])) return fail("khoảng ngày cần đủ năm ở cả hai đầu.");
    const end = parseDmy(m[2]);
    if (!end.ok) return fail(end.error);
    const to = toDays(end.value);
    if (to < from) return fail("ngày cuối đứng trước ngày đầu.");
    if (to - from > 366) return fail("khoảng ngày dài quá một năm.");
    for (let d = from; d <= to; d++) days.add(d);
  });
  return { days, yearly, errors };
}

export interface Calendar {
  /** Weekdays off, 0 = Sunday. */
  readonly weeklyOff: ReadonlySet<number>;
  readonly holidays: Holidays;
}
type DayKind = "working" | "weekly" | "holiday";
export function dayKind(days: number, calendar: Calendar): DayKind {
  if (calendar.weeklyOff.has(weekdayOf(days))) return "weekly";
  const { days: exact, yearly } = calendar.holidays;
  if (exact.has(days)) return "holiday";
  if (yearly.size) {
    const d = fromDays(days);
    if (yearly.has(d.month * 100 + d.day)) return "holiday";
  }
  return "working";
}

export interface WorkingCount {
  readonly total: number;
  readonly working: number;
  readonly weekly: number;
  /** Holidays that fell on a day that would otherwise be worked. */
  readonly holidays: readonly CivilDate[];
}
/** Counts both ends; `includeStart: false` starts from the day after. */
export function countWorkingDays(
  start: CivilDate,
  end: CivilDate,
  includeStart: boolean,
  calendar: Calendar,
): FieldResult<WorkingCount> {
  const first = toDays(start),
    last = toDays(end);
  if (last < first)
    return { ok: false, error: "Ngày kết thúc phải từ ngày bắt đầu trở đi." };
  if (last - first > MAX_RANGE_DAYS)
    return { ok: false, error: "Khoảng ngày tối đa 100 năm." };
  let working = 0,
    weekly = 0;
  const holidays: CivilDate[] = [];
  const from = includeStart ? first : first + 1;
  for (let d = from; d <= last; d++) {
    const kind = dayKind(d, calendar);
    if (kind === "working") working++;
    else if (kind === "weekly") weekly++;
    else holidays.push(fromDays(d));
  }
  return {
    ok: true,
    value: { total: last - from + 1, working, weekly, holidays },
  };
}
/** Counting starts on the day after `base` (or before it, for a negative offset); 0 keeps `base` itself. */
export function addWorkingDays(
  base: CivilDate,
  offset: string,
  calendar: Calendar,
): FieldResult<CivilDate> {
  const text = offset.trim().replace(/^[−–]/, "-");
  if (!/^[+-]?\d+$/.test(text))
    return { ok: false, error: "Nhập số nguyên, có thể có dấu + hoặc −." };
  const amount = Number(text);
  if (Math.abs(amount) > MAX_SHIFT)
    return { ok: false, error: "Tối đa 10.000 ngày làm việc." };
  if (calendar.weeklyOff.size === 7)
    return { ok: false, error: "Cần ít nhất một ngày làm việc trong tuần." };
  const step = amount < 0 ? -1 : 1;
  let day = toDays(base),
    left = Math.abs(amount),
    // Long holiday lists can hide every working day; stop instead of looping.
    guard = MAX_RANGE_DAYS * 3;
  while (left > 0 && guard-- > 0) {
    day += step;
    if (dayKind(day, calendar) === "working") left--;
  }
  const value = fromDays(day);
  return left || value.year < 1 || value.year > 9999
    ? { ok: false, error: "Không tìm được ngày phù hợp trong năm 0001–9999." }
    : { ok: true, value };
}
const WEEKDAY_NAMES = [
  "Chủ nhật",
  "Thứ Hai",
  "Thứ Ba",
  "Thứ Tư",
  "Thứ Năm",
  "Thứ Sáu",
  "Thứ Bảy",
];
export const describeDate = (date: CivilDate): string =>
  `${WEEKDAY_NAMES[weekdayOf(toDays(date))]}, ${formatDmy(date)}`;
