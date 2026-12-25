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
      "max(1,x)",
    ])
      expect(evaluate(text)).toEqual({ error: "invalid-token" });
  });
  it("reads the signs of its own keys and explains a decimal comma (FR-15-K07)", () => {
    expect(result("2×3")).toBe("6");
    expect(result("6÷2−1")).toBe("2");
    for (const text of ["2,5", "1,5+2", "1 , 5"])
      expect(evaluate(text)).toEqual({ error: "comma" });
  });
  it("refuses very deep nesting instead of crashing (FR-15-K08)", () => {
    const nested = (n: number) => "(".repeat(n) + "1" + ")".repeat(n);
    expect(result(nested(200))).toBe("1");
    for (const text of [nested(201), nested(20_000), "(".repeat(20_000)])
      expect(evaluate(text)).toEqual({ error: "too-deep" });
    expect(result("-".repeat(20_001) + "1")).toBe("-1");
    expect(result("(1)+(1)+".repeat(300) + "1")).toBe("601");
  });
  it("formats and divides decimals exactly", () => {
    expect(formatDecimal(div(parseDecimal("10"), parseDecimal("4")))).toBe(
      "2.5",
    );
    expect(formatDecimal(parseDecimal("9999999999999995"))).toBe("1e+16");
  });
});
