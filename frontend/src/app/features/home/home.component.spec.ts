import { HomeComponent } from "./home.component";
import { READY_TOOLS } from "../../core/catalog/tool-catalog";
describe("FR-01 shared home catalog", () => {
  it("shows the same ready metadata without another search input", () => {
    const home = new HomeComponent();
    expect(home.groups.flatMap((g) => g.tools)).toEqual(READY_TOOLS);
  });
});
