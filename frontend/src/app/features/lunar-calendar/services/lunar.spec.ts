import { parseDmy, toDays } from "../../date-calculator/services/civil-date";
import {
  FIRST_YEAR,
  LAST_YEAR,
  dayName,
  fromLunar,
  lunarMonths,
  monthName,
  toLunar,
  yearName,
} from "./lunar";
const day = (text: string) => {
  const r = parseDmy(text);
  if (!r.ok) throw new Error(text);
  return toDays(r.value);
};
const tet = (year: number) =>
  new Date(fromLunar({ day: 1, month: 1, year, leap: false })! * 86_400_000)
    .toISOString()
    .slice(0, 10);
/**
 * The browser's own Chinese calendar (ICU): written by others, for UTC+8. It is only a rough check: ICU itself is a day
 * off when a new moon falls near midnight (it gives 07/02/2027, published calendars 06/02), so exact dates are above.
 */
const chinese = new Intl.DateTimeFormat("en-u-ca-chinese", {
  timeZone: "UTC",
  day: "numeric",
  month: "numeric",
});
const chineseDay = (d: number) => {
  const parts = chinese.formatToParts(d * 86_400_000),
    get = (type: string) => parts.find((p) => p.type === type)!.value;
  return { day: parseInt(get("day")), month: get("month") };
};
describe("FR-31 lunar calendar", () => {
  it("gives the published dates of Tết, also where Vietnam and China differ (FR-31-A01)", () => {
    for (const date of [
      "1968-01-29", // China 30/01
      "1969-02-16", // China 17/02
      "1976-01-31",
      "1985-01-21", // China 20/02
      "2000-02-05",
      "2007-02-17", // China 18/02
      "2010-02-14",
      "2015-02-19",
      "2019-02-05",
      "2020-01-25",
      "2021-02-12",
      "2022-02-01",
      "2023-01-22",
      "2024-02-10",
      "2025-01-29",
      "2026-02-17",
      "2027-02-06",
      "2028-01-26",
      "2029-02-13",
      "2030-02-02", // China 03/02
      "2033-01-31",
    ])
      expect(tet(+date.slice(0, 4))).toBe(date);
  });
  it("puts leap months where the published calendars do (FR-31-A02)", () => {
    const leap = (year: number) =>
      lunarMonths(year).find((m) => m.leap)?.month ?? 0;
    const expected: Record<number, number> = {
      1985: 2,
      1987: 7,
      1990: 5,
      1995: 8,
      2001: 4,
      2004: 2,
      2006: 7,
      2009: 5,
      2012: 4,
      2014: 9,
      2017: 6,
      2020: 4,
      2023: 2,
      2025: 6,
      2028: 5,
      2031: 3,
      2033: 11,
    };
    for (const [year, month] of Object.entries(expected))
      expect(leap(+year), year).toBe(month);
    for (const year of [2019, 2021, 2022, 2024, 2026, 2027])
      expect(leap(year), String(year)).toBe(0);
  });
  it("stays within a day of the browser's Chinese calendar from 1990 to 2060", () => {
    let same = 0,
      all = 0;
    for (let d = day("01/01/1990"); d <= day("31/12/2060"); d += 1) {
      const gap = Math.abs(chineseDay(d).day - toLunar(d).day);
      // A month may start one day apart; near a month end that reads as 28 or 29.
      expect(gap <= 1 || gap >= 28, String(d)).toBe(true);
      all++;
      if (gap === 0) same++;
    }
    expect(same / all).toBeGreaterThan(0.93);
  });
  it("turns every day into a lunar date and back, with months of 29 or 30 days", () => {
    for (
      let d = day(`01/01/${FIRST_YEAR}`);
      d <= day(`31/12/${LAST_YEAR}`);
      d++
    )
      if (fromLunar(toLunar(d)) !== d) throw new Error(String(d));
    for (let year = FIRST_YEAR; year < LAST_YEAR; year++) {
      const months = lunarMonths(year);
      expect(months.length).toBe(months.some((m) => m.leap) ? 13 : 12);
      expect(months.every((m) => m.length === 29 || m.length === 30)).toBe(
        true,
      );
    }
    expect(
      fromLunar({ day: 1, month: 6, year: 2026, leap: true }),
    ).toBeUndefined();
    expect(
      fromLunar({ day: 31, month: 1, year: 2026, leap: false }),
    ).toBeUndefined();
  });
  it("names days, months and years (FR-31-A03)", () => {
    expect([1984, 2024, 2026, 2030].map(yearName)).toEqual([
      "Giáp Tý",
      "Giáp Thìn",
      "Bính Ngọ",
      "Canh Tuất",
    ]);
    expect(dayName(day("01/01/2000"))).toBe("Mậu Ngọ");
    expect(monthName({ day: 1, month: 1, year: 2024, leap: false })).toBe(
      "Bính Dần",
    );
  });
});
