import { SvgDocumentService } from "./svg-document.service";
describe("FR-07 property preservation", () => {
  const source =
    '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100" viewBox="0 0 200 100"><defs><linearGradient id="grad"><stop offset="0" stop-color="red"/></linearGradient></defs><path id="a" fill="url(#grad)" d="M0 0h10v10z" style="opacity:.5;stroke:blue!important"/><path id="b" fill="blue" d="M20 0h10v10z"/></svg>';
  it("patches only the chosen CSS property and keeps gradient and other shapes", () => {
    const service = new SvgDocumentService(),
      key = service.elements(source).find((e) => e.label.includes("#a"))!.key;
    const output = service.property(source, key, "stroke-width", "3");
    const doc = new DOMParser().parseFromString(output, "image/svg+xml");
    expect(doc.querySelector("#a")!.getAttribute("fill")).toBe("url(#grad)");
    expect(doc.querySelector("#b")!.getAttribute("fill")).toBe("blue");
    expect(doc.querySelector("#a")!.getAttribute("style")).toContain(
      "stroke-width:3!important",
    );
    expect(doc.querySelector("#a")!.getAttribute("style")).toContain(
      "opacity:.5",
    );
    expect(
      service.dimensions(service.resize(source, "width", "400", true)),
    ).toMatchObject({ width: 400, height: 200 });
    expect(() => service.resize(source, "width", "0", true)).toThrow();
  });
  it("makes shared use targets readonly so one edit cannot alter multiple instances", () => {
    const service = new SvgDocumentService();
    const xml =
      '<svg xmlns="http://www.w3.org/2000/svg"><g id="shape"><path d="M0 0h10v10z"/></g><use href="#shape"/></svg>';
    expect(service.elements(xml)[0].editable).toBe(false);
  });
});
