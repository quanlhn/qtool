import { alarmCheck, nextTrigger } from "./alarm-schedule";
describe("FR-04-W02/W05 alarm schedule", () => {
  const now = new Date(2026, 11, 8, 14, 0, 30);
  it("moves passed and current-minute times to tomorrow, keeps later times today (US1/AC3)", () => {
    expect(nextTrigger(13, 30, now)).toEqual(new Date(2026, 11, 9, 13, 30));
    expect(nextTrigger(14, 0, now)).toEqual(new Date(2026, 11, 9, 14, 0));
    expect(nextTrigger(15, 0, now)).toEqual(new Date(2026, 11, 8, 15, 0));
    expect(nextTrigger(0, 5, new Date(2026, 11, 31, 23, 59))).toEqual(
      new Date(2027, 0, 1, 0, 5),
    );
  });
  it("keeps the local wall-clock time across a day boundary instead of adding 24h", () => {
    const at = nextTrigger(9, 0, new Date(2026, 2, 28, 10, 0));
    expect([at.getDate(), at.getHours(), at.getMinutes()]).toEqual([29, 9, 0]);
  });
  it("rings within 60s, reports missed after that (US1/AC6)", () => {
    expect(alarmCheck(10_000, 9_999)).toBe("wait");
    expect(alarmCheck(10_000, 10_000)).toBe("ring");
    expect(alarmCheck(10_000, 70_000)).toBe("ring");
    expect(alarmCheck(10_000, 70_001)).toBe("missed");
  });
});
