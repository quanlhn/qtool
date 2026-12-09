import { UI_SAMPLES } from "./ui-samples";
describe("FR-08 nine exportable samples", () => {
  it("keeps preview and export pairs scoped, with valid merged cell examples", () => {
    expect(UI_SAMPLES).toHaveLength(9);
    expect(new Set(UI_SAMPLES.map((s) => s.id)).size).toBe(9);
    for (const s of UI_SAMPLES) {
      expect(s.html).toContain(s.scopeClass);
      expect(s.css).toContain("." + s.scopeClass);
      expect(s.html).not.toContain("<script");
    }
    expect(UI_SAMPLES.find((s) => s.id === "table-colspan")!.html).toContain(
      'colspan="2"',
    );
    expect(UI_SAMPLES.find((s) => s.id === "table-rowspan")!.html).toContain(
      'rowspan="2"',
    );
  });
});
