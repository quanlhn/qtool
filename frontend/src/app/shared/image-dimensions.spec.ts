import { readDimensions } from "./image-dimensions";
const ascii = (t: string) => Array.from(t, (c) => c.charCodeAt(0));
const bytes = (...b: number[]) => new Uint8Array(b);
describe("FR-25-N02 pixel size from the file header", () => {
  it("reads PNG and the three WebP forms", () => {
    const png = bytes(0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10, 0, 0, 0, 13, ...ascii("IHDR"), 0, 0, 0x9c, 0x40, 0, 0, 0x75, 0x30);
    expect(readDimensions(png, "image/png")).toEqual({ width: 40_000, height: 30_000 });
    const webp = (kind: string, ...rest: number[]) =>
      readDimensions(bytes(...ascii("RIFF"), 0, 0, 0, 0, ...ascii("WEBP" + kind), 0, 0, 0, 0, ...rest), "image/webp");
    expect(webp("VP8X", 0, 0, 0, 0, 0x3f, 0x9c, 0, 0x2f, 0x75, 0)).toEqual({ width: 40_000, height: 30_000 });
    // 14 bits each: (300 − 1) | (200 − 1) << 14
    expect(webp("VP8L", 0x2f, 0x2b, 0xc1, 0x31, 0)).toEqual({ width: 300, height: 200 });
    expect(webp("VP8 ", 0, 0, 0, 0x9d, 1, 0x2a, 0x2c, 1, 0xc8, 0)).toEqual({ width: 300, height: 200 });
    expect(webp("ABCD")).toBeNull();
  });
  it("walks JPEG segments and skips a thumbnail in the metadata", () => {
    const sof = (w: number, h: number) => [0xff, 0xc2, 0, 11, 8, h >> 8, h & 255, w >> 8, w & 255, 1, 1, 0x11, 0];
    const thumbnail = [0xff, 0xd8, ...sof(160, 120)];
    const jpeg = bytes(0xff, 0xd8, 0xff, 0xe1, 0, thumbnail.length + 2, ...thumbnail, 0xff, 0xff, 0xc4, 0, 3, 0, ...sof(8_000, 6_000));
    expect(readDimensions(jpeg, "image/jpeg")).toEqual({ width: 8_000, height: 6_000 });
    expect(readDimensions(jpeg.subarray(0, 30), "image/jpeg")).toBeNull();
    expect(readDimensions(bytes(0xff, 0xd8, 0xff, 0xda, 0, 2), "image/jpeg")).toBeNull();
  });
});
