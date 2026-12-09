import { evaluate } from "./expression-parser";
import { div, formatDecimal, parseDecimal } from "./decimal";
describe("FR-15 calculator engine", () => {
  const result = (text: string) =>
    (evaluate(text) as { result: string }).result;
  it("evaluates the SC-002 examples with precedence and exact decimals (US2/AC1)", () => {
    expect(result("2+3*4")).toBe("14");
    expect(result("(2+3)*4")).toBe("20");
    expect(result("-2*-3")).toBe("6");
    expect(result("0.1+0.2")).toBe("0.3");
  });
  it("works left to right on the same level and with spaces, unary signs and nesting", () => {
    expect(result("8-3-2")).toBe("3");
    expect(result("8/4/2")).toBe("1");
    expect(result(" -(1.5 + .5) * 2 ")).toBe("-4");
    expect(result("5.")).toBe("5");
    expect(result("1/3")).toBe("0.333333333333333");
    expect(result("2/3")).toBe("0.666666666666667");
    expect(result("1/3*3")).toBe("1");
    expect(result("0.3-0.1")).toBe("0.2");
    expect(result("1.10*2")).toBe("2.2");
    expect(result("0-0")).toBe("0");
  });
  it("uses scientific notation for very large and very small results", () => {
    expect(result("99999999999999*10")).toBe("999999999999990");
    expect(result("999999999999999*10")).toBe("9.99999999999999e+15");
    expect(result("0.0000001")).toBe("0.0000001");
    expect(result("0.00000001")).toBe("1e-8");
    expect(result("1/7*0.000000001")).toBe("1.42857142857143e-10");
  });
  it("returns a separate error for each problem instead of raw NaN/Infinity (US2/AC3, edge cases)", () => {
    expect(evaluate("5/0")).toEqual({ error: "divide-by-zero" });
    expect(evaluate("1/(2-2)")).toEqual({ error: "divide-by-zero" });
    expect(evaluate("(2+3")).toEqual({ error: "missing-paren" });
    expect(evaluate("2+3)")).toEqual({ error: "extra-paren" });
    for (const text of ["", "2+", "2*/3", "()", "2 3", "2(3)"])
      expect(evaluate(text)).toEqual({ error: "incomplete" });
    expect(evaluate("1.2.3")).toEqual({ error: "invalid-token" });
  });
  it("rejects letters and symbols outside the grammar without running them (US2/AC4)", () => {
    for (const text of [
      "alert(1)",
      "Math.max(1,2)",
      "2^3",
      "2%",
      "constructor",
      "1e5",
      "2,5",
    ])
      expect(evaluate(text)).toEqual({ error: "invalid-token" });
  });
  it("formats and divides decimals exactly", () => {
    expect(formatDecimal(div(parseDecimal("10"), parseDecimal("4")))).toBe(
      "2.5",
    );
    expect(formatDecimal(parseDecimal("9999999999999995"))).toBe("1e+16");
  });
});
