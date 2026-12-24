import { MAX_SHOWN_ROWS, TextDiffManagement } from "./text-diff.management";
describe("FR-21 text diff state", () => {
  it("compares on request, repeats for options and drops the result on edit (FR-21-S02/S04)", () => {
    const state = new TextDiffManagement();
    state.compare();
    expect(state.error()).toContain("ít nhất một");
    state.edit("left", "A\nb");
    state.edit("right", "a\nb");
    expect(state.diff()).toBeNull();
    state.compare();
    expect(state.summary()).toBe(
      "Thêm 1 dòng, xóa 1 dòng, 1 dòng giống nhau.",
    );
    expect(state.text()).toBe("- A\n+ a\n  b");
    state.setOption("ignoreCase", true);
    expect(state.identical()).toBe(true);
    expect(state.summary()).toContain("bỏ qua đang bật");
    state.setOption("ignoreCase", false);
    state.swap();
    expect(state.text()).toBe("- a\n+ A\n  b");
    state.edit("left", "x");
    expect(state.diff()).toBeNull();
  });
  it("limits what is rendered, not what is copied, and explains a too large input (FR-21-S03)", () => {
    const state = new TextDiffManagement();
    const many = (p: string, n: number) =>
      Array.from({ length: n }, (_, i) => p + i).join("\n");
    state.edit("left", many("a", 1_800));
    state.edit("right", many("b", 1_800));
    state.compare();
    expect(state.rows()).toHaveLength(MAX_SHOWN_ROWS);
    expect(state.hiddenRows()).toBe(600);
    expect(state.text().split("\n")).toHaveLength(3_600);
    const shuffled = (step: number) =>
      Array.from({ length: 9_973 }, (_, i) => (i * step) % 9_973).join("\n");
    state.edit("left", shuffled(1));
    state.edit("right", shuffled(4_999));
    state.compare();
    expect(state.diff()).toBeNull();
    expect(state.error()).toContain("quá nhiều chỗ");
    expect(state.left()).toContain("9972");
  });
});
