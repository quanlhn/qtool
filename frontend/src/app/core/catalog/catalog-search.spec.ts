import { normalizeCatalogText, searchCatalog } from "./catalog-search";
import {
  TOOL_CATALOG,
  READY_TOOLS,
  ToolAccess,
  ToolGroup,
} from "./tool-catalog";
describe("FR-01 grouped catalog/header", () => {
  it("normalizes Vietnamese, keeps seventeen unique functions and only searches routes that exist", () => {
    expect(normalizeCatalogText("ĐỒ DÙNG")).toBe("do dung");
    expect(TOOL_CATALOG).toHaveLength(17);
    expect(new Set(TOOL_CATALOG.map((t) => t.fr)).size).toBe(17);
    expect(new Set(TOOL_CATALOG.map((t) => t.group)).size).toBe(4);
    for (const q of ["THU VIEN SVG", "icon", "BIEU TUONG"])
      expect(
        searchCatalog(READY_TOOLS, q).some((t) => t.id === "svg-library"),
      ).toBe(true);
    expect(searchCatalog(READY_TOOLS, "[")).toEqual([]);
    expect(READY_TOOLS.find((t) => t.id === "svg-library")).toMatchObject({
      access: ToolAccess.Public,
      group: ToolGroup.Design,
      route: "/tools/svg-library",
    });
    expect(
      TOOL_CATALOG.filter((t) => t.availability === "unavailable").every(
        (t) => !("route" in t),
      ),
    ).toBe(true);
  });
  it("FR-01-A09/FR-17-D01: all 17 tools ready with stable routes, no popup left", () => {
    expect(READY_TOOLS).toHaveLength(17);
    expect(
      TOOL_CATALOG.filter((t) => t.availability === "unavailable"),
    ).toEqual([]);
    for (const id of ["notes", "reminders", "daily-info"])
      expect(READY_TOOLS.find((t) => t.id === id)).toMatchObject({
        route: "/tools/" + id,
        access: ToolAccess.Authenticated,
      });
    expect(searchCatalog(READY_TOOLS, "GHI CHU")[0]?.id).toBe("notes");
    for (const id of [
      "stopwatch-alarm",
      "bmi",
      "epoch",
      "image-base64",
      "address-generator",
      "calculator",
      "date-calculator",
    ])
      expect(READY_TOOLS.find((t) => t.id === id)?.route).toBe("/tools/" + id);
    expect(searchCatalog(READY_TOOLS, "telegram")[0]?.id).toBe("daily-info");
    expect(searchCatalog(READY_TOOLS, "LICH AM")[0]?.id).toBe("daily-info");
    expect(searchCatalog(READY_TOOLS, "BAO THUC")[0]?.id).toBe(
      "stopwatch-alarm",
    );
  });
});
