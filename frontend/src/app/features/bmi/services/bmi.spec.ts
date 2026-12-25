import { bmi, heightHint } from "./bmi";
describe("FR-05 BMI engine", () => {
  it("computes 65 kg / 170 cm = 22,5 with Vietnamese formatting (US7/AC1)", () => {
    expect(bmi("65", "170")).toEqual({ value: "22,5" });
  });
  it("accepts comma and dot decimals (US7/AC3)", () => {
    expect(bmi("65,5", "170")).toEqual(bmi("65.5", "170"));
    expect(bmi(" 65,5 ", "170").value).toBe("22,7");
  });
  it("reports field errors for zero, negative, text and empty values (US7/AC2)", () => {
    for (const height of ["0", "-170", "abc", "1,7,0"])
      expect(bmi("65", height)).toMatchObject({ height: expect.any(String) });
    expect(bmi("65", "0").value).toBeUndefined();
    expect(bmi("", "170")).toEqual({
      weight: "Nhập cân nặng.",
      height: undefined,
    });
  });
  it("asks about metres and unusual heights without refusing them (FR-05-B04)", () => {
    expect(heightHint("1.7")?.centimetres).toBe("170");
    expect(heightHint("1,755")?.centimetres).toBe("175,5");
    for (const usual of ["170", "50", "250", "", "abc"])
      expect(heightHint(usual)).toBeUndefined();
    for (const odd of ["17", "300", "0.2"]) {
      expect(heightHint(odd)?.text).toContain("cm");
      expect(heightHint(odd)?.centimetres).toBeUndefined();
    }
  });
  it("rounds half up to one decimal and handles extreme positive values", () => {
    expect(bmi("1", "100").value).toBe("1,0");
    expect(bmi("22.45", "100").value).toBe("22,5");
    expect(bmi("0.001", "300").value).toBe("0,0");
    expect(bmi("1000", "10").value).toBe("100.000,0");
    expect(bmi("1", "1e-300")).toMatchObject({ height: expect.any(String) });
    expect(
      bmi(
        "1",
        "0.0000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000001",
      ),
    ).toEqual({ height: "Chiều cao quá nhỏ để tính." });
  });
});
