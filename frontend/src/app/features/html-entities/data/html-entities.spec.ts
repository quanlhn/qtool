import { HTML_ENTITIES, filterEntities } from "./html-entities";
describe("FR-09 raw HTML entities", () => {
  it("searches names, glyphs and decimal codes without decoding copy strings", () => {
    expect(new Set(HTML_ENTITIES.map((e) => e.id)).size).toBe(
      HTML_ENTITIES.length,
    );
    // The browser itself says which character each code stands for.
    const box = document.createElement("textarea");
    for (const e of HTML_ENTITIES)
      for (const code of [e.namedEntity, e.decimalEntity].filter(Boolean)) {
        box.innerHTML = code;
        expect(box.value, code).toBe(e.character);
      }
    for (const q of ["NBSP", "160", "&#160;"])
      expect(filterEntities(q).some((e) => e.id === "nbsp")).toBe(true);
    expect(filterEntities("&").map((e) => e.id)).toEqual(["amp"]);
    expect(filterEntities("ban quyen").map((e) => e.id)).toEqual(["copy"]);
    expect(filterEntities("₫")[0].namedEntity).toBe("");
    expect(filterEntities("mũi tên")).toHaveLength(5);
    expect(HTML_ENTITIES[0].namedEntity).toHaveLength(6);
    expect(filterEntities("[")).toEqual([]);
  });
});
