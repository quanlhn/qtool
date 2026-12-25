import { ToolGroup } from "../core/catalog/tool-catalog";
import { NavigationGroupsManagement } from "./navigation-groups.management";
describe("FR-01-N08 foldable sidebar groups", () => {
  beforeEach(() => localStorage.clear());
  const open = (state: NavigationGroupsManagement) => [...state.open()];
  it("opens only the group of the current tool, and none on the home page", () => {
    const state = new NavigationGroupsManagement();
    expect(open(state)).toEqual([]);
    state.reveal("/tools/epoch?x=1");
    expect(open(state)).toEqual([ToolGroup.Time]);
    state.reveal("/tools/svg-library/account/1");
    expect(open(state)).toEqual([ToolGroup.Design]);
    state.reveal("/");
    expect(open(state)).toEqual([]);
    state.reveal("/missing");
    expect(open(state)).toEqual([]);
  });
  it("remembers groups opened or closed by hand and ignores broken storage", () => {
    const state = new NavigationGroupsManagement();
    state.toggle(ToolGroup.Office);
    state.reveal("/tools/epoch");
    expect(open(state)).toEqual([ToolGroup.Office, ToolGroup.Time]);
    state.toggle(ToolGroup.Time);
    expect(open(state)).toEqual([ToolGroup.Office]);
    expect(open(new NavigationGroupsManagement())).toEqual([ToolGroup.Office]);
    // Opening a tool of a closed group shows it again.
    state.reveal("/tools/date-calculator");
    expect(open(state)).toEqual([ToolGroup.Office, ToolGroup.Time]);
    for (const broken of ["{", "null", "[1]", '{"office":"x"}']) {
      localStorage.setItem("pt-nav-groups", broken);
      expect(open(new NavigationGroupsManagement())).toEqual([]);
    }
  });
});
