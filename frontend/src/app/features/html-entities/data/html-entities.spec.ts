import { HTML_ENTITIES, filterEntities } from "./html-entities";
describe("FR-09 raw HTML entities", () => {
  it("searches names, glyphs and decimal codes without decoding copy strings", () => {
    expect(HTML_ENTITIES).toHaveLength(16);
    for (const q of ["NBSP", "160", "&#160;"])
      expect(filterEntities(q).some((e) => e.id === "nbsp")).toBe(true);
    expect(filterEntities("&").length).toBeGreaterThan(0);
    expect(HTML_ENTITIES[0].namedEntity).toHaveLength(6);
    expect(filterEntities("[")).toEqual([]);
  });
});
