import { ColorToolsManagement } from "./color-tools.management";
describe("FR-23 color tools state", () => {
  it("keeps the last valid color while the text is wrong (FR-23-C05)", () => {
    const state = new ColorToolsManagement();
    state.main.set("#767676");
    expect(state.contrast().text).toBe("4,54");
    state.main.set("#7676");
    expect(state.main.error()).toBe("");
    state.main.set("#76767");
    expect(state.main.error()).toContain("Không đọc được màu");
    expect(state.main.text()).toBe("#76767");
    expect(state.formats()[0].value).toBe("#77667766");
    expect(state.main.picker()).toBe("#776677");
  });
  it("swaps text and background and exports CSS variables (FR-23-C04/C05)", () => {
    const state = new ColorToolsManagement();
    state.swap();
    expect(state.main.text()).toBe("#FFFFFF");
    expect(state.background.text()).toBe("#0F766E");
    state.swap();
    const css = state.shadesCss().split("\n");
    expect(css).toHaveLength(11);
    expect(css).toContain("--color-600: #0F766E;");
  });
});
