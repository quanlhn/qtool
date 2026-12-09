import { SvgSafetyService } from "./svg-safety.service";
import { SvgErrorCode } from "../models/svg-library.enums";

const svg = (body: string) =>
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">' +
  body +
  "</svg>";
describe("FR-06 profile v1 safety gate", () => {
  let service: SvgSafetyService;
  beforeEach(() => {
    service = new SvgSafetyService();
  });
  const file = (text: string) =>
    new File([text], "input.svg", { type: "image/svg+xml" });
  it.each([
    '<path fill="#12abEF" d="M0 0H40V40Z"/>',
    '<path d="M0 0H4"/><!-- harmless padding -->',
    '<g transform="translate(2 2)"><path d="M0 0H4"/></g>',
    '<defs><linearGradient id="g"><stop offset="0" stop-color="red"/></linearGradient></defs><path fill="url(#g)" d="M0 0H4"/>',
    '<defs><path id="p" d="M0 0H4"/></defs><use href="#p"/>',
    '<defs><symbol id="icon"><path d="M0 0H4V4Z"/></symbol></defs><use xmlns:xlink="http://www.w3.org/1999/xlink" xlink:href="#icon"/>',
    '<style>.icon{fill:rgb(10,20,30);stroke-width:2}</style><path class="icon" d="M0 0H4"/>',
    '<path style="fill:#123456;stroke:black" d="M0 0H4"/><text>Tiếng Việt &amp; SVG</text>',
    '<defs><linearGradient id="base"/><linearGradient id="paint" href="#base"/></defs><path fill="url(#paint)" d="M0 0H4"/>',
    '<defs><clipPath id="clip"><rect width="20" height="20"/></clipPath><mask id="mask"><rect width="20" height="20" fill="white"/></mask><filter id="soften"><feGaussianBlur stdDeviation="1"/></filter></defs><path clip-path="url(#clip)" mask="url(#mask)" filter="url(#soften)" d="M0 0H40V40Z"/>',
  ])(
    "accepts supported static SVG and retains the exact original File: %s",
    async (body) => {
      const original = file(svg(body));
      const accepted = await service.validate(original);
      expect(accepted.blob).toBe(original);
      expect(accepted.policyVersion).toBe(1);
    },
  );
  it.each([
    "<script>alert(1)</script>",
    '<path onload="alert(1)"/>',
    "<foreignObject/>",
    '<animate attributeName="fill"/>',
    '<use href="https://svg-safety.invalid/a"/>',
    '<use href="//svg-safety.invalid/a"/>',
    '<use href="other.svg#a"/>',
    '<use href="javascript:alert(1)"/>',
    '<use href="https:&#47;&#47;svg-safety.invalid/a"/>',
    '<g xmlns:fake="https://svg-safety.invalid/"><path fake:href="#a" id="a"/></g>',
    "<style>@font-face{font-family:x;src:url(https://svg-safety.invalid/a)}</style>",
    '<image href="https://svg-safety.invalid/a"/>',
    '<path fill="url(https://svg-safety.invalid/a)"/>',
    '<path style="fill:url(https://svg-safety.invalid/a)"/>',
    "<style>.a{fill:u\\72l(https://svg-safety.invalid/a)}</style>",
    '<style>@import "https://svg-safety.invalid/a";</style>',
    '<g xml:base="https://svg-safety.invalid/"><use href="#a"/></g>',
    '<g id="a"><use href="#a"/></g>',
    '<defs><g id="a"><use href="#b"/></g><g id="b"><use href="#a"/></g></defs><use href="#a"/>',
    '<g id="a"/><g id="a"/>',
    '<use href="#missing"/>',
    '<image href="data:image/png;base64,AA=="/><script>alert(1)</script>',
  ])(
    "rejects execution/external resources before preview: %s",
    async (body) => {
      await expect(service.validate(file(svg(body)))).rejects.toMatchObject({
        code: SvgErrorCode.Unsafe,
      });
    },
  );
  it.each([
    '<path style="transform:translate(1px)" d="M0 0H4"/>',
    '<image href="data:image/png;base64,AA=="/>',
    '<path style="fill:var(--paint)"/>',
    '<a href="#a"><path id="a" d="M0 0H4"/></a>',
    '<path id="location" d="M0 0H4"/>',
  ])(
    "distinguishes unsupported static content from unsafe input: %s",
    async (body) => {
      await expect(service.validate(file(svg(body)))).rejects.toMatchObject({
        code: SvgErrorCode.Unsupported,
      });
    },
  );
  it.each(["", "<svg><path></svg>", "<html/>"])(
    "rejects malformed/non-SVG input",
    async (text) => {
      await expect(service.validate(file(text))).rejects.toMatchObject({
        code: SvgErrorCode.Invalid,
      });
    },
  );
  it("rejects DTD/entity declarations and stylesheet processing instructions", async () => {
    for (const prefix of [
      "<!DOCTYPE svg>",
      '<?xml-stylesheet href="https://svg-safety.invalid/a"?>',
    ]) {
      await expect(
        service.validate(file(prefix + svg(""))),
      ).rejects.toMatchObject({ code: SvgErrorCode.Unsafe });
    }
  });
  it("fails closed when the sanitizer cannot operate", async () => {
    vi.spyOn(service, "isSupported").mockReturnValue(false);
    await expect(service.validate(file(svg("")))).rejects.toMatchObject({
      code: SvgErrorCode.Unsupported,
    });
  });
});
