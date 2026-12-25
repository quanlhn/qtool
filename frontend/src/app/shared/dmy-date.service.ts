import { Injectable } from "@angular/core";
import { NbNativeDateService } from "@nebular/theme";

const DMY = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?$/;
const YMD_TIME = /^(\d{4})-(\d{2})-(\d{2})\s+(\d{1,2}):(\d{2})$/;
const HM = /^(\d{1,2}):(\d{2})$/;

/**
 * Nebular date/time pickers with Vietnamese DD/MM/YYYY input. The native service uses Date.parse, which reads
 * 05/03/2026 as 3 May and accepts half-typed times; this parser is strict and returns Invalid Date otherwise.
 * The id is not "native": Nebular refuses a `format` on pickers for the native service, while DatePipe formats fine.
 */
@Injectable()
export class DmyDateService extends NbNativeDateService {
  override getId(): string {
    return "dmy";
  }
  override parse(date: string): Date {
    const text = (date ?? "").trim();
    const dmy = DMY.exec(text),
      ymd = YMD_TIME.exec(text),
      hm = HM.exec(text);
    if (dmy)
      return build(+dmy[3], +dmy[2], +dmy[1], +(dmy[4] ?? 0), +(dmy[5] ?? 0));
    if (ymd) return build(+ymd[1], +ymd[2], +ymd[3], +ymd[4], +ymd[5]);
    if (hm) {
      // Timepicker input: a time of today.
      const today = new Date();
      return build(
        today.getFullYear(),
        today.getMonth() + 1,
        today.getDate(),
        +hm[1],
        +hm[2],
      );
    }
    return new Date(NaN);
  }
  /** Vietnamese calendars start on Monday. */
  override getFirstDayOfWeek(): number {
    return 1;
  }
  /** Calendar captions in Vietnamese; the app does not register Angular's "vi" locale data. */
  override getMonthNameByIndex(index: number): string {
    return "Tháng " + (index + 1);
  }
  override getDayOfWeekNames(): string[] {
    return ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
  }
}

function build(y: number, m: number, d: number, h: number, min: number): Date {
  const value = new Date(y, m - 1, d, h, min);
  return value.getFullYear() === y &&
    value.getMonth() === m - 1 &&
    value.getDate() === d &&
    h < 24 &&
    min < 60
    ? value
    : new Date(NaN);
}

const pad = (n: number) => String(n).padStart(2, "0");
/** "HH:mm" of a picker Date. */
export const toHm = (d: Date) => pad(d.getHours()) + ":" + pad(d.getMinutes());
/** Date for a "HH:mm" string (today), or null. */
export const fromHm = (hm: string): Date | null => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hm.trim());
  if (!m || +m[1] > 23 || +m[2] > 59) return null;
  const d = new Date();
  d.setHours(+m[1], +m[2], 0, 0);
  return d;
};
/** "DD/MM/YYYY HH:mm" → "YYYY-MM-DDTHH:mm" (datetime-local form value), or null when incomplete/invalid. */
export const dmyToLocal = (text: string): string | null => {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2})$/.exec(
    text.trim(),
  );
  if (!m) return null;
  const d = new Date(+m[3], +m[2] - 1, +m[1], +m[4], +m[5]);
  return d.getDate() === +m[1] &&
    d.getMonth() === +m[2] - 1 &&
    +m[4] < 24 &&
    +m[5] < 60
    ? dateToLocal(d)
    : null;
};
/** "YYYY-MM-DDTHH:mm" → "DD/MM/YYYY HH:mm"; "" stays "". */
export const localToDmy = (local: string): string => {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(local);
  return m ? `${m[3]}/${m[2]}/${m[1]} ${m[4]}:${m[5]}` : "";
};
export const dateToLocal = (d: Date): string =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${toHm(d)}`;
