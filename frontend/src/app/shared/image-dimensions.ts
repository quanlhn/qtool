import { ImageMime } from "./image-sniff";

export interface Dimensions {
  readonly width: number;
  readonly height: number;
}
/** Bytes that are enough for the size of nearly every file; a JPEG may carry long metadata first. */
export const HEADER_BYTES = 1024 * 1024;

/** Pixel size from the file header, without decoding. null when the header is damaged or longer than `b`. */
export function readDimensions(b: Uint8Array, mime: ImageMime): Dimensions | null {
  const view = new DataView(b.buffer, b.byteOffset, b.byteLength),
    found = (width: number, height: number) =>
      width && height ? { width, height } : null;
  try {
    if (mime === "image/png")
      return found(view.getUint32(16), view.getUint32(20));
    if (mime === "image/webp") {
      const kind = String.fromCharCode(...b.subarray(12, 16));
      if (kind === "VP8X")
        return found(
          (view.getUint32(24, true) & 0xffffff) + 1,
          (view.getUint32(26, true) >>> 8) + 1,
        );
      if (kind === "VP8L") {
        const bits = view.getUint32(21, true);
        return found((bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1);
      }
      return kind === "VP8 "
        ? found(view.getUint16(26, true) & 0x3fff, view.getUint16(28, true) & 0x3fff)
        : null;
    }
    // JPEG: walk the segments up to the frame header, so a thumbnail inside the metadata is not read by mistake.
    for (let at = 2; ; ) {
      if (view.getUint8(at) !== 0xff) return null;
      const marker = view.getUint8(at + 1);
      if (marker === 0xff) at++;
      else if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker))
        return found(view.getUint16(at + 7), view.getUint16(at + 5));
      else if (marker === 0xda || marker === 0xd9) return null;
      else at += 2 + view.getUint16(at + 2);
    }
  } catch {
    return null;
  }
}
