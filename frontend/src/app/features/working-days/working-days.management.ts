import { Injectable, computed, signal } from "@angular/core";
import {
  formatDmy,
  parseDmy,
} from "../date-calculator/services/civil-date";
import {
  Calendar,
  addWorkingDays,
  countWorkingDays,
  describeDate,
  parseHolidays,
} from "./services/working-days";

export type Mode = "count" | "add";
export type Field = "start" | "end" | "base" | "offset";
export const HOLIDAYS_KEY = "pt-workdays-holidays";
export const MAX_SHOWN_HOLIDAYS = 60;

/** FR-29. The holiday list is stored on this device only when the user asks for it. */
@Injectable()
export class WorkingDaysManagement {
  readonly mode = signal<Mode>("count");
  readonly values = signal<Readonly<Record<Field, string>>>({
    start: "",
    end: "",
    base: "",
    offset: "",
  });
  readonly includeStart = signal(true);
  readonly weeklyOff = signal<ReadonlySet<number>>(new Set([0, 6]));
  readonly holidayText = signal("");
  readonly remember = signal(false);
  readonly storageError = signal("");
  readonly holidays = computed(() => parseHolidays(this.holidayText()));
  readonly holidayCount = computed(() => {
    const { days, yearly } = this.holidays();
    return days.size || yearly.size
      ? `Đã nhận ${days.size} ngày cụ thể và ${yearly.size} ngày lặp hằng năm.`
      : "";
  });
  readonly errors = computed<Partial<Record<Field, string>>>(() => {
    const v = this.values(),
      out: Partial<Record<Field, string>> = {};
    const fields: readonly Field[] =
      this.mode() === "count" ? ["start", "end"] : ["base"];
    for (const f of fields) {
      const r = v[f].trim() ? parseDmy(v[f]) : null;
      if (r && !r.ok) out[f] = r.error;
    }
    return out;
  });
  private readonly calendar = computed<Calendar>(() => ({
    weeklyOff: this.weeklyOff(),
    holidays: this.holidays(),
  }));
  /** null while a field is empty or wrong, or while the holiday list has a wrong line. */
  readonly result = computed(() => {
    const v = this.values();
    if (this.holidays().errors.length) return null;
    if (this.mode() === "count") {
      const start = parseDmy(v.start),
        end = parseDmy(v.end);
      if (!start.ok || !end.ok) return null;
      const r = countWorkingDays(
        start.value,
        end.value,
        this.includeStart(),
        this.calendar(),
      );
      if (!r.ok) return { error: r.error };
      const { total, working, weekly, holidays } = r.value;
      return {
        main: `${working.toLocaleString("vi-VN")} ngày làm việc`,
        detail: `Trong ${total.toLocaleString("vi-VN")} ngày: ${weekly.toLocaleString("vi-VN")} ngày nghỉ hằng tuần, ${holidays.length.toLocaleString("vi-VN")} ngày lễ rơi vào ngày làm việc.`,
        holidays: holidays.slice(0, MAX_SHOWN_HOLIDAYS).map(describeDate),
        hidden: Math.max(0, holidays.length - MAX_SHOWN_HOLIDAYS),
      };
    }
    const base = parseDmy(v.base);
    if (!base.ok || !v.offset.trim()) return null;
    const r = addWorkingDays(base.value, v.offset, this.calendar());
    return r.ok
      ? {
          main: describeDate(r.value),
          detail: `Đếm từ ${describeDate(base.value)}, không tính chính ngày đó.`,
          holidays: [],
          hidden: 0,
        }
      : { error: r.error };
  });

  constructor() {
    const now = new Date(),
      today = formatDmy({
        year: now.getFullYear(),
        month: now.getMonth() + 1,
        day: now.getDate(),
      });
    this.values.update((v) => ({ ...v, start: today, base: today }));
    try {
      const saved = localStorage.getItem(HOLIDAYS_KEY);
      if (saved !== null) {
        this.holidayText.set(saved);
        this.remember.set(true);
      }
    } catch {
      /* blocked storage: the list simply starts empty */
    }
  }
  set(field: Field, value: string): void {
    this.values.update((v) => ({ ...v, [field]: value }));
  }
  toggleWeekday(day: number, off: boolean): void {
    const next = new Set(this.weeklyOff());
    if (off) next.add(day);
    else next.delete(day);
    this.weeklyOff.set(next);
  }
  setHolidays(text: string): void {
    this.holidayText.set(text);
    if (this.remember()) this.store();
  }
  setRemember(remember: boolean): void {
    this.remember.set(remember);
    this.store();
  }
  private store(): void {
    this.storageError.set("");
    try {
      if (this.remember())
        localStorage.setItem(HOLIDAYS_KEY, this.holidayText());
      else localStorage.removeItem(HOLIDAYS_KEY);
    } catch {
      this.storageError.set(
        "Trình duyệt không cho lưu. Danh sách chỉ còn đến khi tải lại trang.",
      );
    }
  }
}
