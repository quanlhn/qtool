import { explainCron, nextRuns, parseCron } from "./cron";
const schedule = (text: string) => {
  const r = parseCron(text);
  if (!r.ok) throw new Error(r.error);
  return r.schedule;
};
const errorOf = (text: string) => {
  const r = parseCron(text);
  return r.ok ? "" : r.error;
};
const explain = (text: string) => explainCron(schedule(text));
const pad = (n: number) => String(n).padStart(2, "0");
// Local fields only, so the expectations hold in any time zone without a clock change on those days.
const show = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
const runs = (text: string, after: Date, count = 3) =>
  nextRuns(schedule(text), after, count).map(show);
const THURSDAY = new Date(2026, 11, 24, 8, 30, 20);
describe("FR-22 cron", () => {
  it("explains common expressions in Vietnamese (FR-22-C01)", () => {
    const cases: Record<string, string> = {
      "* * * * *": "Mỗi phút.",
      "*/15 * * * *": "Mỗi 15 phút, hằng ngày.",
      "0 * * * *": "Vào phút 0 của mỗi giờ, hằng ngày.",
      "30 8 * * 1-5": "Lúc 08:30, vào Thứ Hai đến Thứ Sáu.",
      "0 9,18 * * *": "Lúc 09:00, 18:00, hằng ngày.",
      "0 0 1 * *": "Lúc 00:00, vào ngày 1 hằng tháng.",
      "0 0 1 1 *": "Lúc 00:00, vào ngày 1, trong tháng 1.",
      "0 7 1,15 * *": "Lúc 07:00, vào ngày 1 và 15 hằng tháng.",
      "0 7 1 * MON": "Lúc 07:00, vào ngày 1 hoặc vào Thứ Hai.",
      "0 7 * * SAT,SUN": "Lúc 07:00, vào Thứ Bảy và Chủ Nhật.",
      "0 7 * * 6,7": "Lúc 07:00, vào Thứ Bảy và Chủ Nhật.",
      "0 7 * * 5-7": "Lúc 07:00, vào Thứ Sáu đến Chủ Nhật.",
      "0 7 * 6-8 *": "Lúc 07:00, hằng ngày, trong tháng 6 đến 8.",
      "*/10 9-17 * * 1-5":
        "Mỗi 10 phút, trong các giờ 9 đến 17, vào Thứ Hai đến Thứ Sáu.",
      "0 */3 * * *":
        "Vào phút 0, cách 3 giờ một lần (0 giờ, 3 giờ, 6 giờ, 9 giờ, 12 giờ, 15 giờ, 18 giờ, 21 giờ), hằng ngày.",
      "*/25 * * * *": "Vào phút 0, 25 và 50 của mỗi giờ, hằng ngày.",
      "@weekly": "Lúc 00:00, vào Chủ Nhật.",
      "0 7 1-31 * 1": "Lúc 07:00, hằng ngày.",
    };
    for (const [text, expected] of Object.entries(cases))
      expect([text, explain(text)]).toEqual([text, expected]);
  });
  it("lists the next runs after now (FR-22-C02)", () => {
    expect(runs("30 8 * * 1-5", THURSDAY)).toEqual([
      "2026-12-25 08:30",
      "2026-12-28 08:30",
      "2026-12-29 08:30",
    ]);
    expect(runs("*/20 * * * *", THURSDAY)).toEqual([
      "2026-12-24 08:40",
      "2026-12-24 09:00",
      "2026-12-24 09:20",
    ]);
    expect(runs("30 8 * * *", new Date(2026, 11, 24, 8, 30))[0]).toBe(
      "2026-12-25 08:30",
    );
    expect(runs("0 0 29 2 *", THURSDAY, 2)).toEqual([
      "2028-02-29 00:00",
      "2032-02-29 00:00",
    ]);
    expect(runs("0 0 31 * *", new Date(2026, 0, 31, 12))).toEqual([
      "2026-03-31 00:00",
      "2026-05-31 00:00",
      "2026-07-31 00:00",
    ]);
  });
  it("uses OR when both day fields are set, AND when one starts with * (FR-22-C03)", () => {
    expect(runs("0 7 1 * 1", THURSDAY)).toEqual([
      "2026-12-28 07:00",
      "2027-01-01 07:00",
      "2027-01-04 07:00",
    ]);
    // Odd days that are also Mondays.
    expect(runs("0 7 */2 * 1", THURSDAY, 2)).toEqual([
      "2027-01-11 07:00",
      "2027-01-25 07:00",
    ]);
    expect(explain("0 7 1-7 * *")).toContain("ngày 1 đến 7");
  });
  it("accepts names, lists, steps on ranges and Sunday as 0 or 7", () => {
    expect(schedule("1-10/3,59 0 1 jan,DEC 0")).toMatchObject({
      minutes: [1, 4, 7, 10, 59],
      months: [1, 12],
      weekdays: [0],
    });
    expect(schedule("5/20 * * * *").minutes).toEqual([5, 25, 45]);
    expect(schedule("0 0 * * fri-sun").weekdays).toEqual([0, 5, 6]);
    expect(schedule("0 0 * * 7").weekdays).toEqual([0]);
    expect(schedule("0 0 * * *").weekdays).toHaveLength(7);
  });
  it("names the field that is wrong (FR-22-C04)", () => {
    expect(errorOf("60 * * * *")).toBe("Phút: 60 nằm ngoài khoảng 0–59.");
    expect(errorOf("0 24 * * *")).toContain("Giờ: 24");
    expect(errorOf("0 0 0 * *")).toContain("Ngày trong tháng: 0");
    expect(errorOf("0 0 * 13 *")).toContain("Tháng: 13");
    expect(errorOf("0 0 * * 8")).toContain("Thứ: 8");
    expect(errorOf("0 17-9 * * *")).toContain("đầu lớn hơn cuối");
    expect(errorOf("*/0 * * * *")).toContain("số nguyên dương");
    expect(errorOf("1,,2 * * * *")).toContain("Phút");
    expect(errorOf("a * * * *")).toContain("“a”");
    expect(errorOf("1-2-3 * * * *")).toContain("Phút");
    expect(errorOf("0 0 8 * * *")).toContain("6 trường");
    expect(errorOf("* * *")).toContain("Đang có 3 trường");
    expect(errorOf("")).toContain("Đang có 0 trường");
    expect(errorOf("@reboot")).toContain("khởi động");
  });
  it("returns no run for a date that never exists (FR-22-C02)", () => {
    expect(runs("0 0 30 2 *", THURSDAY)).toEqual([]);
  });
});
