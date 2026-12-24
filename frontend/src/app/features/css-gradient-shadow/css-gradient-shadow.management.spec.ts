import { CssGradientShadowManagement } from "./css-gradient-shadow.management";
describe("FR-24 gradient and shadow state", () => {
  it("keeps the last valid CSS while a field is wrong (FR-24-G04)", () => {
    const state = new CssGradientShadowManagement();
    expect(state.code()).toBe(
      "background: linear-gradient(135deg, #0F766E 0%, #FACC15 100%);",
    );
    state.setGradient({ angle: "x" });
    expect(state.errors()["angle"]).toContain("-360");
    expect(state.code()).toContain("135deg");
    state.setGradient({ angle: "0" });
    expect(state.errors()).toEqual({});
    expect(state.code()).toContain("(0deg");
  });
  it("limits stops to 2–6 and shadows to 0–4 (FR-24-G02/G03)", () => {
    const state = new CssGradientShadowManagement();
    state.removeStop(1);
    expect(state.gradient().stops).toHaveLength(2);
    for (let i = 0; i < 9; i++) state.addStop();
    expect(state.gradient().stops).toHaveLength(6);
    expect(new Set(state.gradient().stops.map((s) => s.id)).size).toBe(6);
    state.removeStop(1);
    state.setStop(2, { position: "0", color: "#000000" });
    expect(state.code()).toContain("deg, #000000 0%");
    state.tab.set("shadow");
    for (let i = 0; i < 9; i++) state.addShadow();
    expect(state.shadows()).toHaveLength(4);
    for (const s of state.shadows()) state.removeShadow(s.id);
    expect(state.code()).toBe("box-shadow: none;");
  });
});
