import {
  CivilDate,
  daysBetween,
  formatDmy,
  fromDays,
  parseDmy,
  shiftDays,
  toDays,
} from "./civil-date";
describe("FR-16 civil date engine", () => {
  const d = (text: string) => {
    const r = parseDmy(text);
    if (!r.ok) throw Error(r.error);
    return r.value;
  };
  const shift = (base: string, offset: string) => {
    const r = shiftDays(d(base), offset);
    return r.ok ? formatDmy(r.value) : r.error;
  };
  it("counts calendar days with the inclusive option and sign (US4/AC1, AC2)", () => {
    expect(daysBetween(d("28/02/2024"), d("01/03/2024"), false)).toBe(2);
    expect(daysBetween(d("28/02/2024"), d("01/03/2024"), true)).toBe(3);
    expect(daysBetween(d("01/03/2024"), d("28/02/2024"), false)).toBe(-2);
    expect(daysBetween(d("01/03/2024"), d("28/02/2024"), true)).toBe(-3);
    expect(daysBetween(d("05/05/2025"), d("05/05/2025"), false)).toBe(0);
    expect(daysBetween(d("05/05/2025"), d("05/05/2025"), true)).toBe(1);
  });
  it("adds and subtracts signed days (US4/AC3)", () => {
    expect(shift("01/03/2024", "-1")).toBe("29/02/2024");
    expect(shift("01/01/2023", "+365")).toBe("01/01/2024");
    expect(shift("1/3/2024", " 0 ")).toBe("01/03/2024");
  });
  it("follows Gregorian leap rules across centuries and the full year range", () => {
    expect(daysBetween(d("28/02/1900"), d("01/03/1900"), false)).toBe(1);
    expect(daysBetween(d("28/02/2000"), d("01/03/2000"), false)).toBe(2);
    expect(daysBetween(d("01/01/1900"), d("01/01/2100"), false)).toBe(73049);
    expect(toDays({ year: 1970, month: 1, day: 1 })).toBe(0);
    expect(shift("01/01/0001", "-1")).toBe(
      "Kết quả nằm ngoài phạm vi năm 0001–9999.",
    );
    expect(shift("31/12/9999", "1")).toBe(
      "Kết quả nằm ngoài phạm vi năm 0001–9999.",
    );
    expect(shift("31/12/9999", "-3652058")).toBe("01/01/0001");
    for (
      let n = toDays({ year: 1, month: 1, day: 1 });
      n < toDays({ year: 9999, month: 12, day: 31 });
      n += 997
    ) {
      const c: CivilDate = fromDays(n);
      expect(toDays(c)).toBe(n);
    }
  });
  it("rejects impossible dates, bad formats, out-of-range years and non-integer offsets (US4/AC4)", () => {
    for (const text of ["31/04/2026", "29/02/2025", "00/01/2024", "01/13/2024"])
      expect(parseDmy(text)).toMatchObject({
        ok: false,
        error: expect.stringContaining("không tồn tại"),
      });
    for (const text of ["2024-02-28", "28/02/24", "", "abc"])
      expect(parseDmy(text)).toMatchObject({
        ok: false,
        error: "Nhập ngày theo dạng DD/MM/YYYY.",
      });
    expect(parseDmy("01/01/0000")).toMatchObject({
      ok: false,
      error: "Năm phải từ 0001 đến 9999.",
    });
    for (const offset of ["1.5", "abc", "", "+"])
      expect(shiftDays(d("01/01/2024"), offset).ok).toBe(false);
  });
});
