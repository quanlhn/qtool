import { fromDays, toDays } from "../../date-calculator/services/civil-date";
import { fromLunar, lunarMonths, toLunar } from "./lunar";

/** A date that comes back every year, in one of the two calendars. */
export interface YearlyEvent {
  readonly name: string;
  readonly day: number;
  readonly month: number;
  readonly lunar: boolean;
}
export const COMMON_EVENTS: readonly YearlyEvent[] = [
  { name: "Tết Dương lịch", day: 1, month: 1, lunar: false },
  { name: "Ông Công ông Táo", day: 23, month: 12, lunar: true },
  { name: "Tết Nguyên đán", day: 1, month: 1, lunar: true },
  { name: "Rằm tháng Giêng", day: 15, month: 1, lunar: true },
  { name: "Giỗ Tổ Hùng Vương", day: 10, month: 3, lunar: true },
  { name: "Ngày Giải phóng miền Nam", day: 30, month: 4, lunar: false },
  { name: "Quốc tế Lao động", day: 1, month: 5, lunar: false },
  { name: "Tết Đoan Ngọ", day: 5, month: 5, lunar: true },
  { name: "Vu Lan", day: 15, month: 7, lunar: true },
  { name: "Quốc khánh", day: 2, month: 9, lunar: false },
  { name: "Tết Trung thu", day: 15, month: 8, lunar: true },
  { name: "Ngày Nhà giáo Việt Nam", day: 20, month: 11, lunar: false },
];
/** The day in one year. Day 30 of a short month, or 29/02, falls on the last day; leap months do not repeat an event. */
function inYear({ day, month, lunar }: YearlyEvent, year: number): number {
  if (!lunar) {
    const nextMonth =
      month === 12
        ? toDays({ year: year + 1, month: 1, day: 1 })
        : toDays({ year, month: month + 1, day: 1 });
    return Math.min(toDays({ year, month, day: 1 }) + day - 1, nextMonth - 1);
  }
  const found = lunarMonths(year).find((m) => m.month === month && !m.leap)!;
  return fromLunar({
    day: Math.min(day, found.length),
    month,
    year,
    leap: false,
  })!;
}
/** First time from `today` on, today included. */
export function nextTime(event: YearlyEvent, today: number): number {
  const year = event.lunar ? toLunar(today).year : fromDays(today).year;
  const first = inYear(event, year);
  return first >= today ? first : inYear(event, year + 1);
}
