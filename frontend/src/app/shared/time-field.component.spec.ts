import { isTime, normalizeTime } from "./time-field.component";
describe("time field", () => {
  it("completes common ways to type a time and leaves the rest for the error message", () => {
    for (const [typed, time] of [
      ["7:05", "07:05"],
      ["730", "07:30"],
      ["7h30", "07:30"],
      ["2359", "23:59"],
      ["07:05", "07:05"],
    ])
      expect(normalizeTime(typed)).toBe(time);
    for (const typed of ["abc", "24:00", "7:5", "12:60", ""]) {
      expect(normalizeTime(typed)).toBe(typed);
      expect(isTime(typed)).toBe(false);
    }
    expect(isTime("23:59")).toBe(true);
  });
});
