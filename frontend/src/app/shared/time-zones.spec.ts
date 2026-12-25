import { deviceTimeZone, timeZoneOptions } from "./time-zones";
describe("FR-02-R01/FR-17-D03 time zone options", () => {
  const values = (saved?: string) => timeZoneOptions(saved).map((o) => o.value);
  afterEach(() => vi.restoreAllMocks());
  it("always offers Vietnam under its current name, also when the browser only knows Asia/Saigon", () => {
    vi.spyOn(
      Intl as unknown as { supportedValuesOf(key: string): string[] },
      "supportedValuesOf",
    ).mockReturnValue(["Africa/Abidjan", "Asia/Saigon"]);
    expect(values()[0]).toBe("Asia/Ho_Chi_Minh");
    expect(values()).not.toContain("Asia/Saigon");
    expect(timeZoneOptions()[0].label).toContain("Việt Nam");
  });
  it("keeps a saved zone that the browser does not list, once", () => {
    for (const saved of ["Asia/Ho_Chi_Minh", "Asia/Saigon", "Etc/GMT-7"])
      expect(values(saved).filter((v) => v === saved)).toEqual([saved]);
    expect(new Set(values()).size).toBe(values().length);
    expect(values()).toContain(deviceTimeZone());
  });
});
