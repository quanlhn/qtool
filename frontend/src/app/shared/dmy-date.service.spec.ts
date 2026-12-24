import { DmyDateService, fromHm, toHm } from "./dmy-date.service";

describe("DmyDateService (Nebular pickers, DD/MM/YYYY)", () => {
  const service = new DmyDateService("vi");
  it("parses day-first dates and picker time strings strictly", () => {
    const d = service.parse("05/03/2026");
    expect([d.getDate(), d.getMonth(), d.getFullYear()]).toEqual([5, 2, 2026]);
    const dt = service.parse("31/12/2026 23:59");
    expect([dt.getHours(), dt.getMinutes()]).toEqual([23, 59]);
    expect(service.parse("2026-12-09 7:30").getHours()).toBe(7);
    expect(service.isValidDateString("31/02/2026", "")).toBe(false);
    expect(service.isValidDateString("2026-12-09 07:3", "")).toBe(false);
    expect(service.parse("7:30").getMinutes()).toBe(30);
    expect(service.isValidDateString("07:3", "")).toBe(false);
    expect(service.isValidDateString("24:00", "")).toBe(false);
    // Not "native", or Nebular throws when a picker has a format.
    expect(service.getId()).not.toBe("native");
    expect(service.isValidDateString("abc", "")).toBe(false);
  });
  it("names months and week days in Vietnamese", () => {
    expect(service.getMonthName(new Date(2026, 11, 24))).toBe("Tháng 12");
    expect(service.getDayOfWeekNames()[new Date(2026, 11, 24).getDay()]).toBe("T5");
  });
  it("round-trips HH:mm", () => {
    expect(toHm(fromHm("7:05")!)).toBe("07:05");
    expect(fromHm("24:00")).toBeNull();
  });
});

describe("reminder date-time text", () => {
  it("converts between DD/MM/YYYY HH:mm and the form value", async () => {
    const { dmyToLocal, localToDmy } = await import("./dmy-date.service");
    expect(dmyToLocal("05/03/2030 9:07")).toBe("2030-03-05T09:07");
    expect(dmyToLocal("31/02/2030 09:00")).toBeNull();
    expect(dmyToLocal("05/03/2030")).toBeNull();
    expect(localToDmy("2030-03-05T09:07")).toBe("05/03/2030 09:07");
    expect(localToDmy("")).toBe("");
  });
});
