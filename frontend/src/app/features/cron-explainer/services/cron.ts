export interface CronSchedule {
  readonly minutes: readonly number[];
  readonly hours: readonly number[];
  readonly days: readonly number[];
  readonly months: readonly number[];
  /** 0 = Sunday … 6 = Saturday. */
  readonly weekdays: readonly number[];
  /** crontab(5): a field that starts with * does not take part in the "day of month OR day of week" rule. */
  readonly daysRestricted: boolean;
  readonly weekdaysRestricted: boolean;
}
export type CronResult =
  | { readonly ok: true; readonly schedule: CronSchedule }
  | { readonly ok: false; readonly error: string };

interface FieldRule {
  readonly name: string;
  readonly min: number;
  readonly max: number;
  readonly names?: readonly string[];
}
const FIELDS: readonly FieldRule[] = [
  { name: "Phút", min: 0, max: 59 },
  { name: "Giờ", min: 0, max: 23 },
  { name: "Ngày trong tháng", min: 1, max: 31 },
  {
    name: "Tháng",
    min: 1,
    max: 12,
    names: "JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split(" "),
  },
  {
    name: "Thứ",
    min: 0,
    max: 7,
    names: "SUN MON TUE WED THU FRI SAT".split(" "),
  },
];
const MACROS: Readonly<Record<string, string>> = {
  "@yearly": "0 0 1 1 *",
  "@annually": "0 0 1 1 *",
  "@monthly": "0 0 1 * *",
  "@weekly": "0 0 * * 0",
  "@daily": "0 0 * * *",
  "@midnight": "0 0 * * *",
  "@hourly": "0 * * * *",
};
class CronError extends Error {}

export function parseCron(text: string): CronResult {
  const source = text.trim().toLowerCase();
  if (source === "@reboot")
    return {
      ok: false,
      error: "@reboot chạy khi máy khởi động nên không có lịch cố định.",
    };
  const parts = (MACROS[source] ?? text.trim()).split(/\s+/);
  if (parts.length !== 5)
    return {
      ok: false,
      error:
        parts.length === 6 || parts.length === 7
          ? `Biểu thức có ${parts.length} trường. Công cụ này đọc cron 5 trường của Linux (phút giờ ngày tháng thứ), không có trường giây hoặc năm như Spring, Quartz.`
          : `Cần 5 trường: phút giờ ngày tháng thứ. Đang có ${text.trim() ? parts.length : 0} trường.`,
    };
  try {
    const [minutes, hours, days, months, rawWeekdays] = parts.map((part, i) =>
      parseField(part, FIELDS[i]),
    );
    return {
      ok: true,
      schedule: {
        minutes,
        hours,
        days,
        months,
        weekdays: unique(rawWeekdays.map((d) => d % 7)),
        daysRestricted: !parts[2].startsWith("*"),
        weekdaysRestricted: !parts[4].startsWith("*"),
      },
    };
  } catch (e) {
    if (e instanceof CronError) return { ok: false, error: e.message };
    throw e;
  }
}

const unique = (values: readonly number[]) =>
  [...new Set(values)].sort((a, b) => a - b);

function parseField(text: string, rule: FieldRule): number[] {
  const fail = (reason: string): never => {
    throw new CronError(`${rule.name}: ${reason}`);
  };
  const number = (token: string): number => {
    const named = rule.names?.indexOf(token.toUpperCase()) ?? -1;
    if (named >= 0) return named + rule.min;
    if (!/^\d{1,3}$/.test(token)) fail(`“${token}” không hợp lệ.`);
    const value = Number(token);
    if (value < rule.min || value > rule.max)
      fail(`${value} nằm ngoài khoảng ${rule.min}–${rule.max}.`);
    return value;
  };
  const values: number[] = [];
  for (const item of text.split(",")) {
    const [range, step, ...rest] = item.split("/");
    if (!range || rest.length) fail(`“${item || ","}” không hợp lệ.`);
    if (step !== undefined && !/^[1-9]\d{0,2}$/.test(step))
      fail(`bước “/${step}” phải là số nguyên dương.`);
    let from: number, to: number;
    if (range === "*") {
      from = rule.min;
      to = rule.names && rule.max === 7 ? 6 : rule.max;
    } else {
      const bounds = range.split("-");
      if (bounds.length > 2) fail(`“${range}” không hợp lệ.`);
      from = number(bounds[0]);
      to =
        bounds.length === 2
          ? number(bounds[1])
          : step === undefined
            ? from
            : rule.max;
      // "FRI-SUN" reads as 5-0; crontab accepts it only as 5-7.
      if (rule.max === 7 && to === 0 && from > 0) to = 7;
      if (from > to)
        fail(`khoảng “${range}” có đầu lớn hơn cuối, hãy tách thành hai khoảng.`);
    }
    for (let v = from; v <= to; v += Number(step ?? 1)) values.push(v);
  }
  return unique(values);
}

const SEARCH_YEARS = 12;
/** Next runs strictly after `after`, in the device's time zone. Local times skipped by a clock change are left out. */
export function nextRuns(s: CronSchedule, after: Date, count: number): Date[] {
  const runs: Date[] = [],
    day = new Date(after.getFullYear(), after.getMonth(), after.getDate()),
    lastYear = after.getFullYear() + SEARCH_YEARS;
  while (runs.length < count && day.getFullYear() <= lastYear) {
    if (!s.months.includes(day.getMonth() + 1)) {
      day.setMonth(day.getMonth() + 1, 1);
      continue;
    }
    if (dayMatches(s, day))
      for (const hour of s.hours)
        for (const minute of s.minutes) {
          const run = new Date(
            day.getFullYear(),
            day.getMonth(),
            day.getDate(),
            hour,
            minute,
          );
          if (
            run > after &&
            run.getHours() === hour &&
            run.getMinutes() === minute &&
            runs.length < count
          )
            runs.push(run);
        }
    day.setDate(day.getDate() + 1);
  }
  return runs;
}
function dayMatches(s: CronSchedule, date: Date): boolean {
  const byDay = s.days.includes(date.getDate()),
    byWeekday = s.weekdays.includes(date.getDay());
  return s.daysRestricted && s.weekdaysRestricted
    ? byDay || byWeekday
    : byDay && byWeekday;
}

const WEEKDAYS = [
  "Chủ Nhật",
  "Thứ Hai",
  "Thứ Ba",
  "Thứ Tư",
  "Thứ Năm",
  "Thứ Sáu",
  "Thứ Bảy",
];
const pad = (n: number) => String(n).padStart(2, "0");

/** One Vietnamese sentence built from the expanded values, so odd but valid spellings read the same. */
export function explainCron(s: CronSchedule): string {
  const parts = [explainTime(s)],
    day = s.days.length < 31 ? "ngày " + listed(s.days, String) : "",
    weekday =
      s.weekdays.length < 7
        ? listed(mondayFirst(s.weekdays), (d) => WEEKDAYS[d % 7])
        : "";
  if (day && weekday)
    parts.push(
      s.daysRestricted && s.weekdaysRestricted
        ? `vào ${day} hoặc vào ${weekday}`
        : `vào ${day} nếu trùng ${weekday}`,
    );
  else if (s.daysRestricted && s.weekdaysRestricted)
    // One side covers every day, so "or" makes the other side irrelevant.
    parts.push("hằng ngày");
  else if (day) parts.push(`vào ${day} hằng tháng`);
  else if (weekday) parts.push(`vào ${weekday}`);
  else parts.push("hằng ngày");
  if (s.months.length < 12) parts.push(`trong tháng ${listed(s.months, String)}`);
  return (
    parts
      .join(", ")
      .replace(/ hằng tháng, trong/, ", trong")
      .replace(/^Mỗi phút, hằng ngày$/, "Mỗi phút") + "."
  );
}
/** Sunday (0) goes last as 7, which is how a Vietnamese week is read. */
const mondayFirst = (days: readonly number[]) =>
  days.map((d) => d || 7).sort((a, b) => a - b);

function explainTime({ minutes, hours }: CronSchedule): string {
  const everyHour = hours.length === 24;
  if (minutes.length * hours.length <= 6)
    return (
      "Lúc " +
      hours
        .flatMap((h) => minutes.map((m) => `${pad(h)}:${pad(m)}`))
        .join(", ")
    );
  const interval = evenStep(minutes, 60);
  const minuteText =
    minutes.length === 60
      ? "Mỗi phút"
      : interval
        ? `Mỗi ${interval} phút`
        : `Vào phút ${listed(minutes, String)}`;
  if (everyHour)
    return minutes.length === 60 || interval
      ? minuteText
      : `${minuteText} của mỗi giờ`;
  const hourStep = evenStep(hours, 24);
  return hourStep
    ? `${minuteText}, cách ${hourStep} giờ một lần (${hours.map((h) => h + " giờ").join(", ")})`
    : `${minuteText}, trong các giờ ${listed(hours, String)}`;
}
/** Step n when the values are 0, n, 2n… and wrap evenly around `size`; "* /7" minutes do not, so they are listed. */
function evenStep(values: readonly number[], size: number): number {
  const step = values.length > 1 ? values[1] - values[0] : 0;
  return step > 1 &&
    values[0] === 0 &&
    size % step === 0 &&
    values.length === size / step &&
    values.every((v, i) => v === i * step)
    ? step
    : 0;
}
/** "1 đến 5" for a run of three or more, otherwise "1, 3 và 5". */
function listed(
  values: readonly number[],
  name: (value: number) => string,
): string {
  const chunks: string[] = [];
  for (let i = 0; i < values.length; ) {
    let j = i;
    while (values[j + 1] === values[j] + 1) j++;
    if (j - i >= 2) chunks.push(`${name(values[i])} đến ${name(values[j])}`);
    else for (let k = i; k <= j; k++) chunks.push(name(values[k]));
    i = j + 1;
  }
  return chunks.length > 1
    ? `${chunks.slice(0, -1).join(", ")} và ${chunks.at(-1)}`
    : chunks[0];
}
