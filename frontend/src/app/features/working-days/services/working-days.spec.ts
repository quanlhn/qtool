import { parseDmy, toDays } from "../../date-calculator/services/civil-date";
import {
  Calendar,
  addWorkingDays,
  countWorkingDays,
  describeDate,
  parseHolidays,
  weekdayOf,
} from "./working-days";
const date = (text: string) => {
  const r = parseDmy(text);
  if (!r.ok) throw new Error(r.error);
  return r.value;
};
const calendar = (holidays = "", off: number[] = [0, 6]): Calendar => ({
  weeklyOff: new Set(off),
  holidays: parseHolidays(holidays),
});
const count = (a: string, b: string, c = calendar(), includeStart = true) => {
  const r = countWorkingDays(date(a), date(b), includeStart, c);
  if (!r.ok) throw new Error(r.error);
  return r.value;
};
const add = (a: string, n: string, c = calendar()) => {
  const r = addWorkingDays(date(a), n, c);
  return r.ok ? describeDate(r.value) : r.error;
};
describe("FR-29 working days", () => {
  it("knows the weekday, also before 1970", () => {
    for (const text of ["24/12/2026", "01/01/1970", "28/02/1900", "29/02/2000"]) {
      const d = date(text);
      expect(weekdayOf(toDays(d))).toBe(
        new Date(Date.UTC(d.year, d.month - 1, d.day)).getUTCDay(),
      );
    }
  });
  it("counts both ends, without weekends and listed holidays (FR-29-L01)", () => {
    // December 2026: 1 is a Tuesday, 31 a Thursday.
    expect(count("01/12/2026", "31/12/2026")).toEqual({
      total: 31,
      working: 23,
      weekly: 8,
      holidays: [],
    });
    expect(
      count("28/12/2026", "03/01/2027", calendar("01/01/2027\n02/01/2027")),
    ).toEqual({ total: 7, working: 4, weekly: 2, holidays: [date("01/01/2027")] });
    expect(count("28/12/2026", "28/12/2026").working).toBe(1);
    expect(count("28/12/2026", "28/12/2026", calendar(), false)).toMatchObject({
      total: 0,
      working: 0,
    });
    expect(count("26/12/2026", "27/12/2026").working).toBe(0);
  });
  it("follows the chosen weekly days off (FR-29-L02)", () => {
    expect(count("01/12/2026", "31/12/2026", calendar("", [0])).working).toBe(27);
    expect(count("01/12/2026", "31/12/2026", calendar("", [])).working).toBe(31);
    expect(add("24/12/2026", "1", calendar("", [0, 1, 2, 3, 4, 5, 6]))).toContain(
      "ít nhất một ngày",
    );
  });
  it("adds and subtracts working days (FR-29-L03)", () => {
    expect(add("24/12/2026", "1")).toBe("Thứ Sáu, 25/12/2026");
    expect(add("24/12/2026", "2")).toBe("Thứ Hai, 28/12/2026");
    expect(add("24/12/2026", "6", calendar("01/01"))).toBe("Thứ Hai, 04/01/2027");
    expect(add("26/12/2026", "+1")).toBe("Thứ Hai, 28/12/2026");
    expect(add("28/12/2026", "-1")).toBe("Thứ Sáu, 25/12/2026");
    expect(add("26/12/2026", "0")).toBe("Thứ Bảy, 26/12/2026");
    for (const bad of ["", "1.5", "abc", "10001"])
      expect(add("24/12/2026", bad)).not.toContain("/");
  });
  it("adding what was counted returns to the end date (FR-29-L03)", () => {
    const c = calendar("30/04\n01/05\n10/02/2027 - 16/02/2027");
    const start = date("04/01/2027");
    for (const n of [1, 5, 27, 100, 260]) {
      const r = addWorkingDays(start, String(n), c);
      if (!r.ok) throw new Error(r.error);
      const back = countWorkingDays(start, r.value, false, c);
      expect(back.ok && back.value.working).toBe(n);
    }
  });
  it("reads the holiday list and names wrong lines (FR-29-L04)", () => {
    const h = parseHolidays(
      "01/01 Tết Dương lịch\n\n30/04/2027: lễ\n10/02/2027 - 12/02/2027 nghỉ\n5/3/2027–6/3/2027",
    );
    expect(h.errors).toEqual([]);
    expect([...h.yearly]).toEqual([101]);
    expect(h.days.size).toBe(6);
    expect(
      parseHolidays(
        "abc\n31/02/2027\n02/01/2027 - 01/01/2027\n01/01 - 02/01\n30/02\n1/1/27",
      ).errors.map((e) => e.slice(0, 7)),
    ).toEqual(["Dòng 1:", "Dòng 2:", "Dòng 3:", "Dòng 4:", "Dòng 5:", "Dòng 6:"]);
  });
  it("rejects reversed and very long ranges (FR-29-L01)", () => {
    const c = calendar();
    expect(countWorkingDays(date("02/01/2027"), date("01/01/2027"), true, c).ok).toBe(false);
    expect(countWorkingDays(date("01/01/1900"), date("01/01/2027"), true, c).ok).toBe(false);
  });
});
