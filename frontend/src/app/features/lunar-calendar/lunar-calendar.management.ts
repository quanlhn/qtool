import { Injectable, computed, signal } from "@angular/core";
import {
  formatDmy,
  fromDays,
  parseDmy,
  toDays,
} from "../date-calculator/services/civil-date";
import {
  FIRST_YEAR,
  LAST_YEAR,
  dayName,
  fromLunar,
  lunarMonths,
  monthName,
  toLunar,
  yearName,
} from "./services/lunar";
import { COMMON_EVENTS, YearlyEvent, nextTime } from "./services/yearly-events";

const STORAGE_KEY = "pt-lunar-events";
export const MAX_OWN_EVENTS = 50;
const WEEKDAYS = [
  "Thứ Hai",
  "Thứ Ba",
  "Thứ Tư",
  "Thứ Năm",
  "Thứ Sáu",
  "Thứ Bảy",
  "Chủ nhật",
];
const FIRST = toDays({ year: FIRST_YEAR, month: 1, day: 1 }),
  LAST = toDays({ year: LAST_YEAR, month: 12, day: 31 });
const RANGE = `Chỉ tra được từ năm ${FIRST_YEAR} đến ${LAST_YEAR}.`;
/** Monday = 0. */
const weekday = (day: number) => (((day + 3) % 7) + 7) % 7;
const localToday = () => {
  const d = new Date();
  return toDays({
    year: d.getFullYear(),
    month: d.getMonth() + 1,
    day: d.getDate(),
  });
};
export const distance = (days: number): string =>
  days === 0
    ? "hôm nay"
    : days > 0
      ? `còn ${days.toLocaleString("vi-VN")} ngày`
      : `${(-days).toLocaleString("vi-VN")} ngày trước`;

function readOwn(): readonly YearlyEvent[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(list)
      ? list
          .filter(
            (e): e is YearlyEvent =>
              typeof e?.name === "string" &&
              Number.isInteger(e.day) &&
              e.day >= 1 &&
              e.day <= 31 &&
              Number.isInteger(e.month) &&
              e.month >= 1 &&
              e.month <= 12 &&
              typeof e.lunar === "boolean",
          )
          .slice(0, MAX_OWN_EVENTS)
      : [];
  } catch {
    return [];
  }
}

/** FR-31: one chosen day, reached from the month grid, a solar date or a lunar date. */
@Injectable()
export class LunarCalendarManagement {
  readonly weekdays = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
  readonly today = signal(localToday());
  readonly selected = signal(this.today());
  readonly solarText = signal("");
  readonly lunarText = signal("");
  readonly leap = signal(false);
  readonly solarError = signal("");
  readonly lunarError = signal("");
  /** Answers next to the fields: on a phone the calendar is above, out of sight. */
  readonly solarResult = signal("");
  readonly lunarResult = signal("");
  readonly month = computed(() => {
    const { year, month } = fromDays(this.selected());
    return { year, month, start: toDays({ year, month, day: 1 }) };
  });
  readonly title = computed(
    () => `Tháng ${this.month().month}/${this.month().year}`,
  );
  /** Whole weeks around the month, Monday first. */
  readonly weeks = computed(() => {
    const { start, month } = this.month(),
      from = start - weekday(start);
    return Array.from({ length: 6 }, (_, w) =>
      Array.from({ length: 7 }, (_, d) => {
        const day = from + w * 7 + d,
          solar = fromDays(day),
          lunar = toLunar(day);
        return {
          day,
          solar: solar.day,
          lunar:
            lunar.day === 1
              ? `1/${lunar.month}${lunar.leap ? "N" : ""}`
              : String(lunar.day),
          notable: lunar.day === 1 || lunar.day === 15,
          outside: solar.month !== month,
          label: `${WEEKDAYS[d]}, ${formatDmy(solar)}, âm lịch ${lunar.day}/${lunar.month}${lunar.leap ? " nhuận" : ""}`,
        };
      }),
    ).filter((week) => week.some((d) => !d.outside));
  });
  readonly detail = computed(() => {
    const day = this.selected(),
      lunar = toLunar(day),
      month = `${lunar.month}${lunar.leap ? " nhuận" : ""}`;
    return {
      solar: `${WEEKDAYS[weekday(day)]}, ${formatDmy(fromDays(day))}`,
      lunar: `Ngày ${lunar.day} tháng ${month} năm ${yearName(lunar.year)}`,
      short: `${lunar.day}/${month}/${lunar.year}`,
      names: `Ngày ${dayName(day)}, tháng ${monthName(lunar)}`,
      distance: distance(day - this.today()),
    };
  });
  readonly own = signal(readOwn());
  readonly storageError = signal("");
  readonly eventError = signal("");
  readonly upcoming = computed(() =>
    [
      ...COMMON_EVENTS.map((event) => ({ event, index: -1 })),
      ...this.own().map((event, index) => ({ event, index })),
    ]
      .map(({ event, index }) => {
        const day = nextTime(event, this.today());
        return {
          name: event.name,
          index,
          day,
          date: formatDmy(fromDays(day)),
          lunar: event.lunar ? `${event.day}/${event.month} âm` : "",
          distance: distance(day - this.today()),
        };
      })
      .sort((a, b) => a.day - b.day),
  );

  refreshToday(): void {
    this.today.set(localToday());
  }
  select(day: number): void {
    this.selected.set(Math.min(LAST, Math.max(FIRST, day)));
  }
  /** Same day number in another month, or its last day. */
  moveMonth(by: number): void {
    const { year, month, day } = fromDays(this.selected()),
      index = year * 12 + month - 1 + by,
      first = (i: number) =>
        toDays({ year: Math.floor(i / 12), month: (i % 12) + 1, day: 1 });
    this.select(Math.min(first(index) + day - 1, first(index + 1) - 1));
  }
  findSolar(): void {
    const r = parseDmy(this.solarText());
    const day = r.ok ? toDays(r.value) : 0;
    this.solarError.set(
      !r.ok ? r.error : day < FIRST || day > LAST ? RANGE : "",
    );
    this.solarResult.set("");
    if (this.solarError()) return;
    this.select(day);
    this.solarResult.set(this.detail().lunar);
  }
  findLunar(): void {
    this.lunarError.set("");
    this.lunarResult.set("");
    const m = /^\s*(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})\s*$/.exec(
      this.lunarText(),
    );
    if (!m) {
      this.lunarError.set(
        "Nhập ngày âm theo dạng ngày/tháng/năm, ví dụ 15/8/2026.",
      );
      return;
    }
    const [day, month, year] = m.slice(1).map(Number);
    if (year < FIRST_YEAR || year > LAST_YEAR) {
      this.lunarError.set(RANGE);
      return;
    }
    const found = fromLunar({ day, month, year, leap: this.leap() });
    if (found !== undefined && found >= FIRST && found <= LAST) {
      this.select(found);
      this.lunarResult.set(this.detail().solar);
      return;
    }
    const months = lunarMonths(year),
      repeated = months.find((x) => x.leap),
      length = months.find(
        (x) => x.month === month && x.leap === this.leap(),
      )?.length;
    this.lunarError.set(
      found !== undefined
        ? RANGE
        : month < 1 || month > 12
          ? "Tháng âm từ 1 đến 12."
          : length
            ? `Tháng ${month}${this.leap() ? " nhuận" : ""} năm ${year} chỉ có ${length} ngày.`
            : repeated
              ? `Năm ${year} nhuận tháng ${repeated.month}, không nhuận tháng ${month}.`
              : `Năm ${year} không có tháng nhuận.`,
    );
  }
  /** Remembers the chosen day of the grid as a yearly date, in the calendar the user picked. */
  addEvent(name: string, lunar: boolean): boolean {
    const title = name.trim();
    this.eventError.set(
      !title || title.length > 60
        ? "Nhập tên ngày, tối đa 60 ký tự."
        : this.own().length >= MAX_OWN_EVENTS
          ? `Tối đa ${MAX_OWN_EVENTS} ngày.`
          : "",
    );
    if (this.eventError()) return false;
    const date = lunar ? toLunar(this.selected()) : fromDays(this.selected());
    this.save([
      ...this.own(),
      { name: title, day: date.day, month: date.month, lunar },
    ]);
    return true;
  }
  removeEvent(index: number): void {
    this.save(this.own().filter((_, i) => i !== index));
  }
  private save(list: readonly YearlyEvent[]): void {
    this.own.set(list);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
      this.storageError.set("");
    } catch {
      this.storageError.set(
        "Trình duyệt không cho lưu: danh sách sẽ mất khi đóng trang.",
      );
    }
  }
}
