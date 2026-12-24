import {
  COMPRESS_ERRORS,
  compressImage,
  fitSize,
  formatBytes,
  outputNames,
  sizeChange,
} from "./image-processing";
import { readBytes } from "../../../shared/read-bytes";
import { crc32, zipStore } from "./zip-store";
const settings = {
  format: "keep",
  quality: 80,
  maxWidth: null,
  maxHeight: null,
} as const;
describe("FR-25 image processing", () => {
  it("fits the limits, keeps the ratio and never enlarges (FR-25-N02)", () => {
    expect(fitSize(4000, 3000, 1600, null)).toEqual({ width: 1600, height: 1200 });
    expect(fitSize(4000, 3000, 1600, 600)).toEqual({ width: 800, height: 600 });
    expect(fitSize(800, 600, 1600, 1600)).toEqual({ width: 800, height: 600 });
    expect(fitSize(5000, 3, 100, null)).toEqual({ width: 100, height: 1 });
    expect(fitSize(800, 600, null, null)).toEqual({ width: 800, height: 600 });
  });
  it("names outputs by format without collisions (FR-25-N03)", () => {
    expect(
      outputNames([
        { name: "ảnh bìa.PNG", mime: "image/webp" },
        { name: "ảnh bìa.jpg", mime: "image/webp" },
        { name: "ẢNH BÌA.webp", mime: "image/webp" },
        { name: ".png", mime: "image/png" },
        { name: "a/b:c.v2.jpeg", mime: "image/jpeg" },
      ]),
    ).toEqual([
      "ảnh bìa.webp",
      "ảnh bìa (2).webp",
      "ẢNH BÌA (3).webp",
      "anh.png",
      "a_b_c.v2.jpg",
    ]);
  });
  it("describes sizes honestly, also when the result is larger (FR-25-N04)", () => {
    expect(sizeChange(1000, 380)).toBe("−62%");
    expect(sizeChange(1000, 1080)).toBe("+8%");
    expect(sizeChange(1000, 1001)).toBe("bằng bản gốc");
    expect(formatBytes(900)).toBe("900 byte");
    expect(formatBytes(1536)).toBe("1,5 KB");
    expect(formatBytes(3 * 1024 * 1024)).toBe("3 MB");
  });
  it("rejects empty and foreign files before decoding (FR-25-N01)", async () => {
    expect(await compressImage(new File([], "a.png"), settings)).toEqual({
      error: COMPRESS_ERRORS.empty,
    });
    expect(
      await compressImage(new File(["<svg/>"], "a.png"), settings),
    ).toEqual({ error: COMPRESS_ERRORS.format });
  });
  it("refuses too many pixels from the header, before decoding (FR-25-N02)", async () => {
    const decode = vi.fn();
    vi.stubGlobal("createImageBitmap", decode);
    const png = new Uint8Array(33);
    png.set([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82]);
    new DataView(png.buffer).setUint32(16, 40_000);
    new DataView(png.buffer).setUint32(20, 30_000);
    expect(await compressImage(new File([png], "bom.png"), settings)).toEqual({
      error: COMPRESS_ERRORS.pixels,
    });
    expect(decode).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
  it("writes a ZIP with correct sizes, checksums and UTF-8 names (FR-25-N05)", async () => {
    const text = new TextEncoder().encode("123456789");
    expect(crc32(text).toString(16)).toBe("cbf43926");
    const blob = zipStore(
        [
          { name: "ảnh.png", bytes: text },
          { name: "b.webp", bytes: new Uint8Array() },
        ],
        new Date(2026, 11, 24, 7, 30, 10),
      ),
      bytes = await readBytes(blob),
      view = new DataView(bytes.buffer);
    const end = bytes.length - 22;
    expect(view.getUint32(end, true)).toBe(0x06054b50);
    expect(view.getUint16(end + 10, true)).toBe(2);
    let at = view.getUint32(end + 16, true);
    expect(at + view.getUint32(end + 12, true)).toBe(end);
    const names: string[] = [];
    for (let i = 0; i < 2; i++) {
      expect(view.getUint32(at, true)).toBe(0x02014b50);
      const nameLength = view.getUint16(at + 28, true),
        size = view.getUint32(at + 24, true),
        local = view.getUint32(at + 42, true);
      names.push(
        new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLength)),
      );
      expect(view.getUint32(local, true)).toBe(0x04034b50);
      const data = local + 30 + view.getUint16(local + 26, true);
      expect(crc32(bytes.subarray(data, data + size))).toBe(
        view.getUint32(at + 16, true),
      );
      at += 46 + nameLength;
    }
    expect(names).toEqual(["ảnh.png", "b.webp"]);
  });
});
