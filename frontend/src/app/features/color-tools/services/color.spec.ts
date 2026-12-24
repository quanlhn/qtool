import {
  Color,
  contrast,
  formatColor,
  parseColor,
  rgbToOklch,
  shades,
  toHex,
} from "./color";
const color = (text: string): Color => {
  const r = parseColor(text);
  if (!r.ok) throw new Error(text);
  return r.color;
};
const hex = (text: string) => toHex(color(text));
describe("FR-23 colors", () => {
  it("converts between HEX, RGB, HSL and OKLCH (FR-23-C01)", () => {
    expect(formatColor(color("#ff0000"))).toEqual({
      hex: "#FF0000",
      rgb: "rgb(255 0 0)",
      hsl: "hsl(0 100% 50%)",
      oklch: "oklch(62.8% 0.2577 29.23)",
    });
    expect(formatColor(color("#0F766E"))).toMatchObject({
      rgb: "rgb(15 118 110)",
      hsl: "hsl(175.3 77.4% 26.1%)",
    });
    expect(formatColor(color("#fff")).oklch).toBe("oklch(100% 0 0)");
  });
  it("reads the usual spellings (FR-23-C01)", () => {
    for (const same of [
      "0f766e",
      " #0F766E ",
      "rgb(15,118,110)",
      "rgb(15 118 110)",
      "RGBA(15, 118, 110, 1)",
      "rgb(5.882% 46.27% 43.14%)",
      "hsl(175.34 77.44% 26.08%)",
      "hsl(175.34deg, 77.44%, 26.08%)",
      "hsl(535.34 77.44 26.08)",
    ])
      expect([same, hex(same)]).toEqual([same, "#0F766E"]);
    expect(hex("#abc")).toBe("#AABBCC");
    expect(hex("#abcd")).toBe("#AABBCCDD");
    expect(formatColor(color("rgb(0 0 0 / 50%)"))).toMatchObject({
      hex: "#00000080",
      rgb: "rgb(0 0 0 / 0.5)",
    });
    for (const bad of [
      "", "#12", "#12345", "#ggg", "rgb(1 2)", "rgb(1 2 3 4 5)", "rgb(a b c)",
      "hsl(10% 5% 5%)", "red", "url(x)", "rgb(1 2 3", "lab(1 2 3)",
    ])
      expect([bad, parseColor(bad).ok]).toEqual([bad, false]);
  });
  it("round-trips through HSL and OKLCH without losing the HEX value", () => {
    for (let i = 0; i < 0xffffff; i += 40_009) {
      const source = "#" + i.toString(16).padStart(6, "0").toUpperCase();
      const f = formatColor(color(source));
      expect(hex(f.oklch)).toBe(source);
      expect(hex(f.rgb)).toBe(source);
    }
  });
  it("reduces chroma of a color outside sRGB and says so (FR-23-C02)", () => {
    const r = parseColor("oklch(70% 0.4 150)");
    expect(r).toMatchObject({ ok: true, clipped: true });
    if (r.ok) {
      const back = rgbToOklch(r.color);
      expect(back.l).toBeCloseTo(0.7, 2);
      expect(back.h).toBeCloseTo(150, 0);
      expect(back.c).toBeLessThan(0.4);
    }
    expect(parseColor("oklch(62.8% 0.2577 29.23)")).toMatchObject({
      clipped: false,
    });
  });
  it("measures WCAG contrast without rounding up (FR-23-C03)", () => {
    const ratio = (a: string, b: string) => contrast(color(a), color(b));
    expect(ratio("#000", "#fff").text).toBe("21,00");
    expect(ratio("#fff", "#fff").text).toBe("1,00");
    const fail = ratio("#777777", "#ffffff"),
      pass = ratio("#767676", "#ffffff");
    expect(fail.text).toBe("4,47");
    expect(fail.checks[0]).toMatchObject({ minimum: 4.5, pass: false });
    expect(fail.checks[2].pass).toBe(true);
    expect(pass.text).toBe("4,54");
    expect(pass.checks.map((c) => c.pass)).toEqual([
      true, false, true, true, true,
    ]);
    expect(ratio("#ffffff", "#767676").ratio).toBe(pass.ratio);
    expect(ratio("#00000080", "#fff").ratio).toBeCloseTo(
      ratio("#7f7f7f", "#fff").ratio,
      1,
    );
  });
  it("builds eleven shades from light to dark around the chosen color (FR-23-C04)", () => {
    const list = shades(color("#0F766E"));
    expect(list.map((s) => s.step)).toEqual([
      50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950,
    ]);
    expect(list.filter((s) => s.isBase)).toMatchObject([{ hex: "#0F766E" }]);
    const light = list.map((s) => rgbToOklch(color(s.hex)).l);
    expect([...light].sort((a, b) => b - a)).toEqual(light);
    expect(list[0].ink).toBe("#000000");
    expect(list[10].ink).toBe("#FFFFFF");
    for (const s of shades(color("#808080")))
      expect(s.hex).toMatch(/^#(..)\1\1$/);
    expect(shades(color("#FFF"))[0]).toMatchObject({ isBase: true });
    expect(shades(color("#000"))[10]).toMatchObject({ isBase: true });
  });
});
