import { HOLIDAYS_KEY, WorkingDaysManagement } from "./working-days.management";
const fill = (s: WorkingDaysManagement, v: Record<string, string>) => {
  for (const [k, x] of Object.entries(v)) s.set(k as "start", x);
};
describe("FR-29 working days state", () => {
  beforeEach(() => localStorage.clear());
  it("shows the count with the holidays that mattered (FR-29-L01)", () => {
    const s = new WorkingDaysManagement();
    fill(s, { start: "28/12/2026", end: "03/01/2027" });
    s.setHolidays("01/01\n02/01/2027");
    expect(s.result()).toEqual({
      main: "4 ngày làm việc",
      detail:
        "Trong 7 ngày: 2 ngày nghỉ hằng tuần, 1 ngày lễ rơi vào ngày làm việc.",
      holidays: ["Thứ Sáu, 01/01/2027"],
      hidden: 0,
    });
    s.toggleWeekday(6, false);
    expect(s.result()).toMatchObject({ main: "4 ngày làm việc" });
    s.setHolidays("");
    expect(s.result()).toMatchObject({ main: "6 ngày làm việc" });
  });
  it("gives no result while an input or the list is wrong (FR-29-L04)", () => {
    const s = new WorkingDaysManagement();
    fill(s, { start: "31/02/2027", end: "03/03/2027" });
    expect(s.errors().start).toContain("không tồn tại");
    expect(s.result()).toBeNull();
    fill(s, { start: "01/03/2027" });
    s.setHolidays("sai");
    expect(s.holidays().errors[0]).toContain("Dòng 1");
    expect(s.result()).toBeNull();
    s.setHolidays("");
    fill(s, { end: "01/02/2027" });
    expect(s.result()).toEqual({
      error: "Ngày kết thúc phải từ ngày bắt đầu trở đi.",
    });
  });
  it("adds working days from the base date (FR-29-L03)", () => {
    const s = new WorkingDaysManagement();
    s.mode.set("add");
    fill(s, { base: "24/12/2026", offset: "" });
    expect(s.result()).toBeNull();
    fill(s, { offset: "2" });
    expect(s.result()).toMatchObject({ main: "Thứ Hai, 28/12/2026" });
  });
  it("stores the holiday list only on request and forgets it on request (FR-29-L05)", () => {
    const s = new WorkingDaysManagement();
    s.setHolidays("01/01");
    expect(localStorage.length).toBe(0);
    s.setRemember(true);
    s.setHolidays("01/01\n02/09");
    expect(localStorage.getItem(HOLIDAYS_KEY)).toBe("01/01\n02/09");
    const again = new WorkingDaysManagement();
    expect([again.remember(), again.holidayText()]).toEqual([
      true,
      "01/01\n02/09",
    ]);
    again.setRemember(false);
    expect(localStorage.length).toBe(0);
    expect(again.holidayText()).toBe("01/01\n02/09");
  });
});
