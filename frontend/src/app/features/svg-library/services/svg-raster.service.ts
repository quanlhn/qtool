import { AcceptedSvg } from "../models/svg-library.models";
import { SvgErrorCode, SvgLibraryError } from "../models/svg-library.enums";

export interface PngRasterResult {
  readonly blob: Blob;
  readonly width: number;
  readonly height: number;
}
export class SvgRasterService {
  async create(
    svg: AcceptedSvg,
    size: number,
    signal?: AbortSignal,
  ): Promise<PngRasterResult> {
    const url = URL.createObjectURL(
      new Blob([svg.blob], { type: "image/svg+xml" }),
    );
    const image = new Image();
    try {
      const blob = await new Promise<Blob>((resolve, reject) => {
        const fail = () => {
          clean();
          reject(new SvgLibraryError(SvgErrorCode.Preview));
        };
        const timer = setTimeout(fail, 10000);
        const clean = () => {
          clearTimeout(timer);
          signal?.removeEventListener("abort", fail);
        };
        signal?.addEventListener("abort", fail, { once: true });
        image.onerror = () => {
          clean();
          fail();
        };
        image.onload = () => {
          try {
            if (
              signal?.aborted ||
              !image.naturalWidth ||
              !image.naturalHeight
            ) {
              clean();
              fail();
              return;
            }
            const canvas = document.createElement("canvas");
            canvas.width = size;
            canvas.height = size;
            const context = canvas.getContext("2d");
            if (!context) {
              clean();
              fail();
              return;
            }
            const scale = Math.min(
              size / image.naturalWidth,
              size / image.naturalHeight,
            );
            const width = image.naturalWidth * scale,
              height = image.naturalHeight * scale;
            context.drawImage(
              image,
              (size - width) / 2,
              (size - height) / 2,
              width,
              height,
            );
            canvas.toBlob((value) => {
              clean();
              if (value && !signal?.aborted) resolve(value);
              else fail();
            }, "image/png");
          } catch {
            clean();
            fail();
          }
        };
        if (signal?.aborted) {
          clean();
          fail();
        } else image.src = url;
      });
      return { blob, width: size, height: size };
    } catch {
      throw new SvgLibraryError(SvgErrorCode.Preview);
    } finally {
      image.onload = null;
      image.onerror = null;
      image.src = "";
      URL.revokeObjectURL(url);
    }
  }
}
