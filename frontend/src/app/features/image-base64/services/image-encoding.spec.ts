import { IMAGE_REJECTIONS, ImageEncoding, encodeImage } from "./image-encoding";
import {
  ImageBase64Management,
  MULTIPLE_FILES,
} from "../image-base64.management";

const PNG = [
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 1, 2, 3, 255,
];
const JPEG = [0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1];
const WEBP = [
  0x52, 0x49, 0x46, 0x46, 4, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50,
];
const file = (bytes: number[], name: string, type = "") =>
  new File([new Uint8Array(bytes)], name, { type });
const ok = async () => undefined;
const decodeBase64 = (text: string) =>
  Array.from(atob(text), (c) => c.charCodeAt(0));

describe("FR-13 image encoding", () => {
  it("returns base64 + data URL whose bytes round-trip exactly (US5/AC1)", async () => {
    const r = (await encodeImage(
      file(PNG, "a.png", "image/png"),
      undefined,
      ok,
    )) as ImageEncoding;
    expect(r).toMatchObject({
      fileName: "a.png",
      mime: "image/png",
      size: PNG.length,
    });
    expect(r.dataUrl.startsWith("data:image/png;base64,")).toBe(true);
    expect(r.dataUrl).toBe("data:image/png;base64," + r.base64);
    expect(decodeBase64(r.base64)).toEqual(PNG);
  });
  it("detects JPEG/WebP from content even with a wrong name or type", async () => {
    expect(
      (
        (await encodeImage(
          file(JPEG, "photo.png", "image/png"),
          undefined,
          ok,
        )) as ImageEncoding
      ).mime,
    ).toBe("image/jpeg");
    expect(
      (
        (await encodeImage(file(WEBP, "x.bin"), undefined, ok)) as ImageEncoding
      ).dataUrl.startsWith("data:image/webp;base64,"),
    ).toBe(true);
  });
  it("rejects other formats, renamed files, empty, corrupt and oversized files (US5/AC3)", async () => {
    const gif = file(
      [0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 1, 0, 1, 0],
      "fake.png",
      "image/png",
    );
    const svg = file(
      Array.from(
        new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"/>'),
      ),
      "a.svg",
    );
    const pdf = file(Array.from(new TextEncoder().encode("%PDF-1.7")), "a.png");
    for (const f of [gif, svg, pdf])
      expect(await encodeImage(f, undefined, ok)).toEqual({
        rejected: IMAGE_REJECTIONS.format,
      });
    expect(await encodeImage(file([], "empty.png"), undefined, ok)).toEqual({
      rejected: IMAGE_REJECTIONS.empty,
    });
    expect(
      await encodeImage(file(PNG, "a.png"), undefined, () =>
        Promise.reject(new Error("bad")),
      ),
    ).toEqual({ rejected: IMAGE_REJECTIONS.corrupt });
    expect(
      "mime" in (await encodeImage(file(PNG, "a.png"), PNG.length, ok)),
    ).toBe(true);
    expect(await encodeImage(file(PNG, "a.png"), PNG.length - 1, ok)).toEqual({
      rejected: IMAGE_REJECTIONS.tooLarge,
    });
  });
  it("keeps the last valid result when a later file or a multi-file selection is rejected (FR-13-I05)", async () => {
    const state = new ImageBase64Management((f) =>
      encodeImage(f, undefined, ok),
    );
    await state.select([file(PNG, "a.png")]);
    expect(state.status()).toBe("ready");
    const valid = state.result();
    await state.select([file([1, 2, 3], "b.png")]);
    expect(state.status()).toBe("rejected");
    expect(state.rejection()).toBe(IMAGE_REJECTIONS.format);
    expect(state.result()).toBe(valid);
    await state.select([file(PNG, "a.png"), file(PNG, "b.png")]);
    expect(state.rejection()).toBe(MULTIPLE_FILES);
    expect(state.result()).toBe(valid);
  });
  it("ignores a slower earlier read when a newer file was chosen", async () => {
    let finish!: (v: ImageEncoding) => void;
    const later = { fileName: "new.png" } as ImageEncoding;
    const state = new ImageBase64Management((f) =>
      f.name === "old.png"
        ? new Promise((r) => {
            finish = r;
          })
        : Promise.resolve(later),
    );
    const first = state.select([file(PNG, "old.png")]);
    await state.select([file(PNG, "new.png")]);
    finish({ fileName: "old.png" } as ImageEncoding);
    await first;
    expect(state.result()).toBe(later);
  });
});
