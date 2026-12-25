import { normalizeCatalogText, searchCatalog } from "./catalog-search";
import {
  TOOL_CATALOG,
  READY_TOOLS,
  ToolAccess,
  ToolGroup,
} from "./tool-catalog";
describe("FR-01 grouped catalog/header", () => {
  it("normalizes Vietnamese, keeps unique functions and only searches routes that exist", () => {
    expect(normalizeCatalogText("ĐỒ DÙNG")).toBe("do dung");
    expect(TOOL_CATALOG).toHaveLength(31);
    expect(new Set(TOOL_CATALOG.map((t) => t.fr)).size).toBe(31);
    expect(new Set(TOOL_CATALOG.map((t) => t.group)).size).toBe(5);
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
  it("FR-01-A09/FR-17-D01: every tool ready with stable routes, no popup left", () => {
    expect(READY_TOOLS).toHaveLength(31);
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
    // FR-18–FR-29 are found by the words people type for them.
    for (const [query, id] of [
      ["json", "json-formatter"],
      ["jwt", "jwt-decoder"],
      ["SHA", "text-encoder"],
      ["cron", "cron-explainer"],
      ["hex", "color-tools"],
      ["nen anh", "image-compressor"],
      ["dem tu", "text-cleaner"],
      ["hoa don", "money-to-words"],
      ["csv", "csv-json"],
      ["ngay le", "working-days"],
    ])
      expect([
        query,
        searchCatalog(READY_TOOLS, query).some((t) => t.id === id),
      ]).toEqual([query, true]);
    // Best match first: the name before the keywords, the right accents before a look-alike.
    for (const [query, id] of [
      ["mau", "html-css-samples"],
      ["màu", "color-tools"],
      ["đổi màu", "color-tools"],
      ["doi mau", "color-tools"],
      ["regex thu", "regex-library"],
      ["may tinh", "calculator"],
      ["  json ", "json-formatter"],
    ])
      expect([query, searchCatalog(READY_TOOLS, query)[0]?.id]).toEqual([
        query,
        id,
      ]);
    expect(
      searchCatalog(READY_TOOLS, "mau")
        .slice(0, 2)
        .map((t) => t.id),
    ).toContain("color-tools");
    expect(searchCatalog(READY_TOOLS, "telegram")[0]?.id).toBe("daily-info");
    expect(searchCatalog(READY_TOOLS, "LICH AM")[0]?.id).toBe("lunar-calendar");
    expect(searchCatalog(READY_TOOLS, "BAO THUC")[0]?.id).toBe(
      "stopwatch-alarm",
    );
  });
});
