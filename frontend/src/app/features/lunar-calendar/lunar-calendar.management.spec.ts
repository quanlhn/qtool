import { parseDmy, toDays } from "../date-calculator/services/civil-date";
import { LunarCalendarManagement } from "./lunar-calendar.management";
import { nextTime } from "./services/yearly-events";
const day = (text: string) => {
  const r = parseDmy(text);
  if (!r.ok) throw new Error(text);
  return toDays(r.value);
};
describe("FR-31 page state", () => {
  let state: LunarCalendarManagement;
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 25, 9) });
    state = new LunarCalendarManagement();
  });
  afterEach(() => vi.useRealTimers());
  it("looks up a solar and a lunar date and says why a date does not exist (FR-31-A04)", () => {
    state.solarText.set("17/02/2026");
    state.findSolar();
    expect(state.detail()).toMatchObject({
      solar: "Thứ Ba, 17/02/2026",
      lunar: "Ngày 1 tháng 1 năm Bính Ngọ",
      distance: "311 ngày trước",
    });
    state.lunarText.set("15/8/2026");
    state.findLunar();
    expect(state.lunarResult()).toBe("Thứ Sáu, 25/09/2026");
    state.leap.set(true);
    for (const [text, message] of [
      ["1/6/2026", "Năm 2026 không có tháng nhuận."],
      ["1/5/2025", "Năm 2025 nhuận tháng 6, không nhuận tháng 5."],
      ["30/6/2025", "Tháng 6 nhuận năm 2025 chỉ có 29 ngày."],
      ["1/13/2026", "Tháng âm từ 1 đến 12."],
      ["1/1/1900", "Chỉ tra được từ năm 1968 đến 2100."],
      ["abc", "Nhập ngày âm theo dạng ngày/tháng/năm, ví dụ 15/8/2026."],
    ]) {
      state.lunarText.set(text);
      state.findLunar();
      expect(state.lunarError()).toBe(message);
    }
    state.solarText.set("31/12/2101");
    state.findSolar();
    expect(state.solarError()).toContain("1968 đến 2100");
  });
  it("moves by month, keeps to the last day and to the supported years", () => {
    state.select(day("31/01/2026"));
    state.moveMonth(1);
    expect(state.detail().solar).toContain("28/02/2026");
    expect(state.weeks().length).toBe(4 + 1);
    state.select(day("31/12/2100"));
    state.moveMonth(1);
    expect(state.detail().solar).toContain("31/12/2100");
    expect(state.weeks().flat().length % 7).toBe(0);
  });
  it("counts down to the next Tết and to the user's own dates (FR-31-A05)", () => {
    const row = (name: string) =>
      state.upcoming().find((e) => e.name === name)!;
    expect(row("Tết Nguyên đán")).toMatchObject({
      date: "06/02/2027",
      distance: "còn 43 ngày",
    });
    expect(row("Tết Dương lịch").distance).toBe("còn 7 ngày");
    state.select(day("17/02/2026"));
    expect(state.addEvent("  ", true)).toBe(false);
    expect(state.addEvent("Giỗ ông", true)).toBe(true);
    expect(row("Giỗ ông")).toMatchObject({ date: "06/02/2027", index: 0 });
    expect(new LunarCalendarManagement().own()).toHaveLength(1);
    state.removeEvent(0);
    expect(new LunarCalendarManagement().own()).toHaveLength(0);
    localStorage.setItem("pt-lunar-events", '[{"name":1},{"day":99}]');
    expect(new LunarCalendarManagement().own()).toHaveLength(0);
  });
  it("puts day 30 on the last day of a short month and 29/02 on 28/02", () => {
    const event = { name: "x", day: 30, month: 6, lunar: true };
    // Month 6 (not the leap one) of 2025 has 30 days; month 12 of Bính Ngọ has 29.
    expect(nextTime({ ...event, month: 12 }, day("25/12/2026"))).toBe(
      day("05/02/2027"),
    );
    expect(
      nextTime(
        { name: "x", day: 29, month: 2, lunar: false },
        day("01/01/2027"),
      ),
    ).toBe(day("28/02/2027"));
    expect(
      nextTime(
        { name: "x", day: 25, month: 12, lunar: false },
        day("25/12/2026"),
      ),
    ).toBe(day("25/12/2026"));
  });
});
