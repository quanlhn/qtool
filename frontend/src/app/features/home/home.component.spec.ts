import { TestBed } from "@angular/core/testing";
import { HomeComponent } from "./home.component";
import { READY_TOOLS } from "../../core/catalog/tool-catalog";
describe("FR-01-H01 home index", () => {
  it("lists every ready tool except the home page itself, with a short description", () => {
    const home = TestBed.runInInjectionContext(() => new HomeComponent());
    const ids = (tools: readonly { id: string }[]) =>
      tools.map((t) => t.id).sort();
    expect(ids(home.groups.flatMap((g) => g.tools))).toEqual(
      ids(READY_TOOLS.filter((t) => t.id !== "home")),
    );
    for (const tool of READY_TOOLS) {
      expect(tool.description.length, tool.id).toBeGreaterThan(15);
      expect(tool.description.length, tool.id).toBeLessThanOrEqual(48);
    }
  });
});
