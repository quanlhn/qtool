import { ToolGroup } from "../core/catalog/tool-catalog";
import { NavigationGroupsManagement } from "./navigation-groups.management";
describe("FR-01-N08 foldable sidebar groups", () => {
  beforeEach(() => localStorage.clear());
  it("opens every group first, remembers folded ones and ignores broken storage", () => {
    const state = new NavigationGroupsManagement();
    expect(state.folded().size).toBe(0);
    state.toggle(ToolGroup.Office);
    expect([...new NavigationGroupsManagement().folded()]).toEqual([
      ToolGroup.Office,
    ]);
    localStorage.setItem("pt-nav-folded", '["office","x",3]');
    expect([...new NavigationGroupsManagement().folded()]).toEqual([
      ToolGroup.Office,
    ]);
    localStorage.setItem("pt-nav-folded", "{");
    expect(new NavigationGroupsManagement().folded().size).toBe(0);
  });
  it("unfolds only the group of the opened tool", () => {
    const state = new NavigationGroupsManagement();
    for (const id of [ToolGroup.Time, ToolGroup.Design, ToolGroup.Personal])
      state.toggle(id);
    state.reveal("/tools/epoch?x=1");
    expect([...state.folded()]).toEqual([ToolGroup.Design, ToolGroup.Personal]);
    state.reveal("/");
    expect([...state.folded()]).toEqual([ToolGroup.Design]);
    state.reveal("/missing");
    expect([...state.folded()]).toEqual([ToolGroup.Design]);
  });
});
