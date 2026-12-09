import { HomeComponent } from "./home.component";
import { READY_TOOLS } from "../../core/catalog/tool-catalog";
describe("FR-01 shared home catalog", () => {
  it("shows the same ready metadata without another search input", () => {
    const home = new HomeComponent();
    const ids = (tools: readonly { id: string }[]) =>
      tools.map((t) => t.id).sort();
    // Same tools as the catalog, regrouped in ToolGroup order.
    expect(ids(home.groups.flatMap((g) => g.tools))).toEqual(ids(READY_TOOLS));
  });
});
