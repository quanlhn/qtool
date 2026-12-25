/**
 * Vietnamese lunar calendar, computed at UTC+7 as Vietnam has done since 1968: a month starts on the day of the new
 * moon, month 11 holds the winter solstice, and a 13-month stretch repeats the first month without a major solar term.
 * New moon and sun position follow J. Meeus, "Astronomical Algorithms", as in Hồ Ngọc Đức's published method.
 * Days are counted from 01/01/1970, like the other date tools.
 */
export interface LunarDate {
  readonly day: number;
  readonly month: number;
  readonly year: number;
  readonly leap: boolean;
}
export interface LunarMonth extends Omit<LunarDate, "day"> {
  /** First day, counted from 01/01/1970. */
  readonly start: number;
  readonly length: number;
}
/** Before 1968 the two halves of the country used other rules; after 2100 the formulas are less certain. */
export const FIRST_YEAR = 1968;
export const LAST_YEAR = 2100;

const JD_1970 = 2_440_587.5,
  ZONE = 7 / 24,
  MONTH = 29.530588853,
  sin = (degrees: number) => Math.sin((degrees * Math.PI) / 180);

/** Vietnamese day on which new moon number k falls; k = 0 is the one of January 1900. */
function newMoonDay(k: number): number {
  const T = k / 1236.85,
    T2 = T * T,
    T3 = T2 * T,
    M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3,
    N = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3,
    F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3,
    mean =
      2415020.75933 +
      29.53058868 * k +
      0.0001178 * T2 -
      0.000000155 * T3 +
      0.00033 * sin(166.56 + 132.87 * T - 0.009173 * T2),
    correction =
      (0.1734 - 0.000393 * T) * sin(M) +
      0.0021 * sin(2 * M) -
      0.4068 * sin(N) +
      0.0161 * sin(2 * N) -
      0.0004 * sin(3 * N) +
      0.0104 * sin(2 * F) -
      0.0051 * sin(M + N) -
      0.0074 * sin(M - N) +
      0.0004 * sin(2 * F + M) -
      0.0004 * sin(2 * F - M) -
      0.0006 * sin(2 * F + N) +
      0.001 * sin(2 * F - N) +
      0.0005 * sin(2 * N + M),
    clock = -0.000278 + 0.000265 * T + 0.000262 * T2;
  return Math.floor(mean + correction - clock - JD_1970 + ZONE);
}
/** Which twelfth of its yearly path the sun is in when the day starts: 0 from the spring equinox, 9 from the winter solstice. */
function sunSector(day: number): number {
  const T = (day - ZONE + JD_1970 - 2451545) / 36525,
    M = 357.5291 + 35999.0503 * T - 0.0001559 * T * T,
    longitude =
      280.46645 +
      36000.76983 * T +
      0.0003032 * T * T +
      (1.9146 - 0.004817 * T) * sin(M) +
      (0.019993 - 0.000101 * T) * sin(2 * M) +
      0.00029 * sin(3 * M);
  return Math.floor((((longitude % 360) + 360) % 360) / 30);
}
/** New moon number of month 11 in a solar year. */
function month11(year: number): number {
  const lastDay = Date.UTC(year, 11, 31) / 86_400_000;
  let k = Math.floor((lastDay + JD_1970 - 2415020.75933) / MONTH) + 1;
  while (newMoonDay(k) > lastDay) k--;
  return sunSector(newMoonDay(k)) >= 9 ? k - 1 : k;
}
const cache = new Map<number, readonly LunarMonth[]>();
/** Months from month 11 of the year before up to month 10 of this year, in order. */
function stretch(year: number): readonly LunarMonth[] {
  const known = cache.get(year);
  if (known) return known;
  const from = month11(year - 1),
    count = month11(year) - from,
    starts = Array.from({ length: count + 1 }, (_, i) => newMoonDay(from + i)),
    // Both month starts in the same twelfth: no major term falls inside the month.
    leapAt =
      count === 13
        ? starts.findIndex(
            (s, i) => i > 0 && sunSector(s) === sunSector(starts[i + 1]),
          )
        : -1,
    months = starts.slice(0, -1).map((start, i) => {
      const order = i - (leapAt >= 0 && i >= leapAt ? 1 : 0);
      return {
        month: ((order + 10) % 12) + 1,
        year: order < 2 ? year - 1 : year,
        leap: i === leapAt,
        start,
        length: starts[i + 1] - start,
      };
    });
  cache.set(year, months);
  return months;
}
export function toLunar(day: number): LunarDate {
  const year = new Date(day * 86_400_000).getUTCFullYear();
  const found = [...stretch(year), ...stretch(year + 1)].find(
    (m) => day >= m.start && day < m.start + m.length,
  )!;
  return {
    day: day - found.start + 1,
    month: found.month,
    year: found.year,
    leap: found.leap,
  };
}
export const lunarMonths = (year: number): readonly LunarMonth[] =>
  [...stretch(year), ...stretch(year + 1)].filter((m) => m.year === year);

/** undefined when that month has no such day, or the year has no such leap month. */
export function fromLunar(date: LunarDate): number | undefined {
  const month = lunarMonths(date.year).find(
    (m) => m.month === date.month && m.leap === date.leap,
  );
  return month && date.day >= 1 && date.day <= month.length
    ? month.start + date.day - 1
    : undefined;
}

const STEMS = [
    "Giáp",
    "Ất",
    "Bính",
    "Đinh",
    "Mậu",
    "Kỷ",
    "Canh",
    "Tân",
    "Nhâm",
    "Quý",
  ],
  BRANCHES = [
    "Tý",
    "Sửu",
    "Dần",
    "Mão",
    "Thìn",
    "Tỵ",
    "Ngọ",
    "Mùi",
    "Thân",
    "Dậu",
    "Tuất",
    "Hợi",
  ];
const name = (stem: number, branch: number) =>
  `${STEMS[stem % 10]} ${BRANCHES[branch % 12]}`;
export const yearName = (year: number): string => name(year + 6, year + 8);
export const monthName = ({ year, month }: LunarDate): string =>
  name(year * 12 + month + 3, month + 1);
export const dayName = (day: number): string =>
  name(day + 2_440_588 + 9, day + 2_440_588 + 1);
