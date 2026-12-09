export interface CivilDate {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}
export type FieldResult<T> =
  { ok: true; value: T } | { ok: false; error: string };
const isLeap = (y: number) => y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
const daysInMonth = (y: number, m: number) =>
  [31, isLeap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];

/** Proleptic Gregorian day number (days since 1970-01-01), integer-only so time zones/DST never matter (research R5). */
export function toDays({ year, month, day }: CivilDate): number {
  const y = year - (month <= 2 ? 1 : 0),
    era = Math.floor(y / 400),
    yoe = y - era * 400;
  const doy =
    Math.floor((153 * (month + (month > 2 ? -3 : 9)) + 2) / 5) + day - 1;
  return (
    era * 146097 +
    yoe * 365 +
    Math.floor(yoe / 4) -
    Math.floor(yoe / 100) +
    doy -
    719468
  );
}
export function fromDays(days: number): CivilDate {
  const z = days + 719468,
    era = Math.floor(z / 146097),
    doe = z - era * 146097;
  const yoe = Math.floor(
    (doe -
      Math.floor(doe / 1460) +
      Math.floor(doe / 36524) -
      Math.floor(doe / 146096)) /
      365,
  );
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100)),
    mp = Math.floor((5 * doy + 2) / 153);
  const month = mp + (mp < 10 ? 3 : -9);
  return {
    year: yoe + era * 400 + (month <= 2 ? 1 : 0),
    month,
    day: doy - Math.floor((153 * mp + 2) / 5) + 1,
  };
}
const MIN_DAYS = toDays({ year: 1, month: 1, day: 1 }),
  MAX_DAYS = toDays({ year: 9999, month: 12, day: 31 });

export function parseDmy(text: string): FieldResult<CivilDate> {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text.trim());
  if (!m) return { ok: false, error: "Nhập ngày theo dạng DD/MM/YYYY." };
  const [day, month, year] = [+m[1], +m[2], +m[3]];
  if (year < 1) return { ok: false, error: "Năm phải từ 0001 đến 9999." };
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month))
    return { ok: false, error: `Ngày ${m[1]}/${m[2]}/${m[3]} không tồn tại.` };
  return { ok: true, value: { year, month, day } };
}
export const formatDmy = (d: CivilDate) =>
  `${String(d.day).padStart(2, "0")}/${String(d.month).padStart(2, "0")}/${String(d.year).padStart(4, "0")}`;
/** end − start in calendar days; inclusive adds 1 to the magnitude and keeps the sign, same day = 1 (FR-16-D02). */
export function daysBetween(
  start: CivilDate,
  end: CivilDate,
  inclusive: boolean,
): number {
  const diff = toDays(end) - toDays(start);
  return inclusive ? diff + (diff < 0 ? -1 : 1) : diff;
}
export function shiftDays(
  base: CivilDate,
  offset: string,
): FieldResult<CivilDate> {
  const text = offset.trim();
  if (!/^[+-]?\d+$/.test(text))
    return {
      ok: false,
      error: "Số ngày phải là số nguyên, có thể có dấu + hoặc −.",
    };
  const days = toDays(base) + Number(text);
  if (days < MIN_DAYS || days > MAX_DAYS)
    return { ok: false, error: "Kết quả nằm ngoài phạm vi năm 0001–9999." };
  return { ok: true, value: fromDays(days) };
}
