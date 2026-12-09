import { EPOCH_ERRORS, interpretEpoch } from "./epoch";
describe("FR-12 epoch engine", () => {
  const tz = "Asia/Ho_Chi_Minh";
  const iso = (
    raw: string,
    mode: "auto" | "seconds" | "milliseconds" = "auto",
  ) => interpretEpoch(raw, mode, tz).options.map((o) => [o.unit, o.iso]);
  it("guesses seconds for 10 digits and ms for 13 digits with ISO + local time and zone (US3/AC1)", () => {
    expect(iso("1700000000")).toEqual([
      ["seconds", "2023-11-14T22:13:20.000Z"],
    ]);
    expect(iso(" 1700000000000 ")).toEqual([
      ["milliseconds", "2023-11-14T22:13:20.000Z"],
    ]);
    const [option] = interpretEpoch("1700000000", "auto", tz).options;
    expect(option.timeZone).toBe(tz);
    expect(option.local).toContain("15/11/2023");
    expect(option.local).toContain("05:13:20");
  });
  it("shows both readings for other lengths and one reading for 0 (US3/AC2)", () => {
    expect(iso("-1")).toEqual([
      ["seconds", "1969-12-31T23:59:59.000Z"],
      ["milliseconds", "1969-12-31T23:59:59.999Z"],
    ]);
    expect(iso("0")).toEqual([["seconds", "1970-01-01T00:00:00.000Z"]]);
    expect(iso("0001700000000")).toEqual([
      ["seconds", "2023-11-14T22:13:20.000Z"],
    ]);
  });
  it("recomputes with the chosen unit (US3/AC3)", () => {
    expect(iso("1700000000", "milliseconds")).toEqual([
      ["milliseconds", "1970-01-20T16:13:20.000Z"],
    ]);
    expect(iso("1700000000000", "seconds")).toEqual([
      ["seconds", "+055840-11-08T22:13:20.000Z"],
    ]);
  });
  it("keeps the valid reading when the other is out of range and rejects bad input (US3/AC4)", () => {
    expect(iso("8640000000000000")).toEqual([
      ["milliseconds", "+275760-09-13T00:00:00.000Z"],
    ]);
    expect(iso("-8640000000000000")).toEqual([
      ["milliseconds", "-271821-04-20T00:00:00.000Z"],
    ]);
    expect(iso("-8640000000000", "seconds")).toEqual([
      ["seconds", "-271821-04-20T00:00:00.000Z"],
    ]);
    expect(interpretEpoch("8640000000000001", "auto", tz).error).toBe(
      EPOCH_ERRORS.range,
    );
    expect(
      interpretEpoch("99999999999999999999999", "milliseconds", tz).error,
    ).toBe(EPOCH_ERRORS.range);
    for (const raw of ["1.5", "abc", "1e9", "--1", "+"])
      expect(interpretEpoch(raw, "auto", tz).error).toBe(EPOCH_ERRORS.integer);
    expect(interpretEpoch("  ", "auto", tz).error).toBe(EPOCH_ERRORS.empty);
  });
});
