import { SvgThumbnailService } from "./svg-thumbnail.service";
import { SvgErrorCode } from "../models/svg-library.enums";

describe("FR-06 PNG preview lifecycle", () => {
  let service: SvgThumbnailService;
  beforeEach(() => {
    service = new SvgThumbnailService();
  });
  afterEach(() => vi.unstubAllGlobals());
  it.each(["png", "null", "throw", "timeout"])(
    "contains the image in 128px PNG and releases resources: %s",
    async (mode) => {
      vi.useFakeTimers();
      const revoke = vi.fn();
      vi.stubGlobal("URL", {
        createObjectURL: () => "blob:test",
        revokeObjectURL: revoke,
      });
      class TestImage {
        onload: (() => void) | null = null;
        onerror = null;
        naturalWidth = 256;
        naturalHeight = 64;
        set src(value: string) {
          if (value && mode !== "timeout")
            Promise.resolve().then(() => this.onload?.());
        }
      }
      vi.stubGlobal("Image", TestImage);
      const drawImage = vi.fn();
      const png = new Blob(["png"], { type: "image/png" });
      const context = vi
        .spyOn(HTMLCanvasElement.prototype, "getContext")
        .mockReturnValue({ drawImage } as unknown as CanvasRenderingContext2D);
      const toBlob = vi
        .spyOn(HTMLCanvasElement.prototype, "toBlob")
        .mockImplementation((callback) => {
          if (mode === "throw") throw new Error("canvas");
          callback(mode === "null" ? null : png);
        });
      const result = service.create(
        { blob: new Blob(["original"]), policyVersion: 1 },
        "id",
      );
      const assertion =
        mode === "png"
          ? expect(result).resolves.toMatchObject({
              blob: png,
              width: 128,
              height: 128,
              mimeType: "image/png",
            })
          : expect(result).rejects.toMatchObject({
              code: SvgErrorCode.Preview,
            });
      await vi.advanceTimersByTimeAsync(10001);
      await assertion;
      if (mode === "png")
        expect(drawImage).toHaveBeenCalledWith(
          expect.anything(),
          0,
          48,
          128,
          32,
        );
      expect(revoke).toHaveBeenCalledOnce();
      expect(vi.getTimerCount()).toBe(0);
      context.mockRestore();
      toBlob.mockRestore();
      vi.useRealTimers();
    },
  );
  it("releases the SVG URL when image decoding fails and reports a preview error", async () => {
    const create = vi.fn(() => "blob:test");
    const revoke = vi.fn();
    vi.stubGlobal("URL", { createObjectURL: create, revokeObjectURL: revoke });
    class BrokenImage {
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      set src(value: string) {
        if (value) queueMicrotask(() => this.onerror?.());
      }
    }
    vi.stubGlobal("Image", BrokenImage);
    await expect(
      service.create({ blob: new Blob(["svg"]), policyVersion: 1 }, "id"),
    ).rejects.toMatchObject({ code: SvgErrorCode.Preview });
    expect(revoke).toHaveBeenCalledExactlyOnceWith("blob:test");
  });
  it("honors cancellation without retaining the image URL", async () => {
    const revoke = vi.fn();
    vi.stubGlobal("URL", {
      createObjectURL: () => "blob:test",
      revokeObjectURL: revoke,
    });
    class PendingImage {
      onload = null;
      onerror = null;
      src = "";
    }
    vi.stubGlobal("Image", PendingImage);
    const controller = new AbortController();
    const result = service.create(
      { blob: new Blob(["svg"]), policyVersion: 1 },
      "id",
      controller.signal,
    );
    controller.abort();
    await expect(result).rejects.toMatchObject({ code: SvgErrorCode.Preview });
    expect(revoke).toHaveBeenCalledOnce();
  });
});
