import {
  Compress,
  ImageCompressorManagement,
} from "./image-compressor.management";
import { MAX_FILES } from "./services/image-processing";
const image = (name: string, size = 1000) =>
  new File([new Uint8Array(size)], name);
const half: Compress = async (file) => ({
  blob: new Blob([new Uint8Array(file.size / 2)], { type: "image/webp" }),
  mime: "image/webp",
  width: 100,
  height: 50,
  originalWidth: 200,
  originalHeight: 100,
});
const setup = (compress: Compress = half) => {
  const state = new ImageCompressorManagement(),
    live = new Set<string>();
  let n = 0;
  state.compress = compress;
  state.urls = {
    create: () => {
      const url = "blob:" + n++;
      live.add(url);
      return url;
    },
    revoke: (url) => void live.delete(url),
  };
  return { state, live };
};
describe("FR-25 image compressor state", () => {
  it("processes a batch one file at a time and reports before/after (FR-25-N01/N04)", async () => {
    let active = 0,
      peak = 0;
    const { state } = setup(async (file, settings) => {
      peak = Math.max(peak, ++active);
      await Promise.resolve();
      active--;
      return file.name === "b.png"
        ? { error: "Ảnh hỏng" }
        : half(file, settings);
    });
    await state.add([image("a.png"), image("b.png"), image("c.png")]);
    expect(peak).toBe(1);
    expect(state.rows().map((r) => [r.name, r.status, r.error])).toEqual([
      ["a.png", "done", ""],
      ["b.png", "error", "Ảnh hỏng"],
      ["c.png", "done", ""],
    ]);
    expect(state.rows()[0]).toMatchObject({
      change: "−50%",
      dimensions: "200 × 100 → 100 × 50",
      outputName: "a.webp",
    });
    expect(state.total()).toBe("2 ảnh: 2 KB → 1.000 byte (−50%)");
    expect(state.busy()).toBe(false);
  });
  it("passes checked settings and refuses wrong ones (FR-25-N02)", async () => {
    const seen: unknown[] = [];
    const { state } = setup(async (file, settings) => {
      seen.push(settings);
      return half(file, settings);
    });
    state.maxWidth.set("1600");
    state.format.set("image/webp");
    await state.add([image("a.png")]);
    expect(seen).toEqual([
      { format: "image/webp", quality: 80, maxWidth: 1600, maxHeight: null },
    ]);
    for (const bad of ["0", "101", "", "8.5"]) {
      state.quality.set(bad);
      expect(state.valid()).toBe(false);
    }
    state.quality.set("70");
    state.maxHeight.set("abc");
    expect(state.errors().maxHeight).toContain("1 đến 10000");
    await state.restart();
    expect(seen).toHaveLength(1);
    await state.add([image("b.png")]);
    expect(state.rows()[1].error).toContain("Sửa cài đặt");
    state.maxHeight.set("");
    await state.restart();
    expect(state.rows().map((r) => r.status)).toEqual(["done", "done"]);
  });
  it("marks results as old after a setting changes, until a new run (FR-25-N02)", async () => {
    const { state } = setup();
    state.change(() => state.quality.set("60"));
    expect(state.stale()).toBe(false);
    await state.add([image("a.png")]);
    state.change(() => state.quality.set("50"));
    expect(state.stale()).toBe(true);
    await state.restart();
    expect(state.stale()).toBe(false);
  });
  it("releases previews on remove, restart and leaving the page (FR-25-N06)", async () => {
    const { state, live } = setup();
    await state.add([image("a.png"), image("a.png")]);
    expect(state.rows().map((r) => r.outputName)).toEqual([
      "a.webp",
      "a (2).webp",
    ]);
    expect(live.size).toBe(2);
    await state.restart();
    expect(live.size).toBe(2);
    state.remove(state.rows()[0].id);
    expect(live.size).toBe(1);
    expect(state.rows()[0].outputName).toBe("a.webp");
    state.ngOnDestroy();
    expect(live.size).toBe(0);
  });
  it("ignores a result that arrives after the list was cleared and caps the batch (FR-25-N01)", async () => {
    let finish!: () => void;
    const { state, live } = setup(
      (file, settings) =>
        new Promise((resolve) => {
          finish = () => void half(file, settings).then(resolve);
        }),
    );
    const pending = state.add([image("a.png")]);
    await Promise.resolve();
    state.clear();
    finish();
    await pending;
    expect(state.rows()).toEqual([]);
    expect(live.size).toBe(0);
    const { state: many } = setup();
    await many.add(Array.from({ length: MAX_FILES + 2 }, () => image("x.png")));
    expect(many.rows()).toHaveLength(MAX_FILES);
    expect(many.notice()).toContain("bỏ qua 2 tệp");
  });
});
