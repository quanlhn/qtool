import {
  GradientForm,
  ShadowLayer,
  gradientCss,
  shadowCss,
} from "./css-effects";
const css = (r: ReturnType<typeof gradientCss>) =>
  r.ok ? r.css : Object.keys(r.errors);
const gradient = (over: Partial<GradientForm> = {}): GradientForm => ({
  kind: "linear",
  angle: "90",
  stops: [
    { id: 1, color: "#0f766e", position: "0" },
    { id: 2, color: "#FACC15", position: "100" },
  ],
  ...over,
});
const layer = (over: Partial<ShadowLayer> = {}): ShadowLayer => ({
  id: 1,
  x: "0",
  y: "4",
  blur: "16",
  spread: "-2",
  color: "#1F2328",
  opacity: "12",
  inset: false,
  ...over,
});
describe("FR-24 CSS gradient and shadow", () => {
  it("writes linear, radial and conic gradients (FR-24-G01)", () => {
    expect(css(gradientCss(gradient()))).toBe(
      "linear-gradient(90deg, #0F766E 0%, #FACC15 100%)",
    );
    expect(css(gradientCss(gradient({ kind: "radial", angle: "" })))).toBe(
      "radial-gradient(circle, #0F766E 0%, #FACC15 100%)",
    );
    expect(css(gradientCss(gradient({ kind: "conic", angle: "-45,5" })))).toBe(
      "conic-gradient(from -45.5deg, #0F766E 0%, #FACC15 100%)",
    );
  });
  it("orders stops by position and keeps equal ones in place (FR-24-G02)", () => {
    const stops = [
      { id: 1, color: "#000000", position: "80" },
      { id: 2, color: "#FFFFFF", position: "20" },
      { id: 3, color: "#FF0000", position: "80" },
    ];
    expect(css(gradientCss(gradient({ stops })))).toBe(
      "linear-gradient(90deg, #FFFFFF 20%, #000000 80%, #FF0000 80%)",
    );
  });
  it("writes one or more shadows (FR-24-G03)", () => {
    expect(css(shadowCss([layer()]))).toBe(
      "0 4px 16px -2px rgb(31 35 40 / 12%)",
    );
    expect(
      css(shadowCss([layer(), layer({ id: 2, inset: true, y: "1.5" })])),
    ).toBe(
      "0 4px 16px -2px rgb(31 35 40 / 12%), inset 0 1.5px 16px -2px rgb(31 35 40 / 12%)",
    );
    expect(css(shadowCss([]))).toBe("none");
  });
  it("reports each wrong field and never passes raw text to CSS (FR-24-G04)", () => {
    expect(
      css(
        gradientCss(
          gradient({
            angle: "400",
            stops: [
              { id: 1, color: "red;}", position: "101" },
              { id: 2, color: "#FFFFFF", position: "" },
            ],
          }),
        ),
      ),
    ).toEqual(["angle", "stop-1-position", "stop-1-color", "stop-2-position"]);
    expect(
      css(
        shadowCss([
          layer({ id: 7, blur: "-1", x: "1px", color: "url(x)", opacity: "1e1" }),
        ]),
      ),
    ).toEqual([
      "shadow-7-x",
      "shadow-7-blur",
      "shadow-7-opacity",
      "shadow-7-color",
    ]);
  });
});
