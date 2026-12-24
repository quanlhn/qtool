import { MAX_LENGTH, TextCleanerManagement } from "./text-cleaner.management";
describe("FR-26 text cleaner state", () => {
  it("applies operations in place and undoes them one by one (FR-26-V06)", () => {
    const state = new TextCleanerManagement();
    state.edit(" Đà  Nẵng ");
    state.run("spaces");
    state.run("marks");
    expect(state.text()).toBe("Da Nang");
    state.run("marks");
    expect(state.message()).toContain("không có gì thay đổi");
    state.undo();
    expect(state.text()).toBe("Đà Nẵng");
    state.undo();
    expect(state.text()).toBe(" Đà  Nẵng ");
    expect(state.canUndo()).toBe(false);
    state.undo();
    expect(state.text()).toBe(" Đà  Nẵng ");
    state.run("upper");
    state.edit("mới");
    expect(state.canUndo()).toBe(false);
    expect(state.stats()[0]).toEqual({ label: "Từ", value: "1" });
  });
  it("stops working on a text over the limit but keeps it (FR-26-V06)", () => {
    const state = new TextCleanerManagement();
    state.edit("a".repeat(MAX_LENGTH + 1));
    state.run("upper");
    expect(state.text()[0]).toBe("a");
    expect(state.stats()[0].value).toBe("—");
  });
});
