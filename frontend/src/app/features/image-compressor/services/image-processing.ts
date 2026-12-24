import { HEADER_BYTES, readDimensions } from "../../../shared/image-dimensions";
import { ImageMime, sniffImage } from "../../../shared/image-sniff";
import { readBytes } from "../../../shared/read-bytes";

export type OutputFormat = "keep" | ImageMime;
export interface CompressSettings {
  readonly format: OutputFormat;
  /** 1–100; PNG ignores it. */
  readonly quality: number;
  /** null = no limit on that side. */
  readonly maxWidth: number | null;
  readonly maxHeight: number | null;
}
export interface CompressedImage {
  readonly blob: Blob;
  readonly mime: ImageMime;
  readonly width: number;
  readonly height: number;
  readonly originalWidth: number;
  readonly originalHeight: number;
}
export const MAX_FILES = 30;
export const MAX_FILE_BYTES = 25 * 1024 * 1024;
export const MAX_PIXELS = 50_000_000;
export const COMPRESS_ERRORS = {
  empty: "Tệp rỗng.",
  tooLarge: "Tệp vượt 25 MB.",
  format: "Không phải ảnh PNG, JPEG hoặc WebP (xét theo nội dung tệp).",
  corrupt: "Ảnh hỏng, trình duyệt không đọc được.",
  pixels: "Ảnh vượt 50 triệu điểm ảnh.",
  output: "Trình duyệt này không xuất được định dạng đã chọn.",
} as const;

/** Fits inside the limits, keeps the ratio, never enlarges, never below 1 px. */
export function fitSize(
  width: number,
  height: number,
  maxWidth: number | null,
  maxHeight: number | null,
): { width: number; height: number } {
  const scale = Math.min(
    1,
    (maxWidth ?? Infinity) / width,
    (maxHeight ?? Infinity) / height,
  );
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

const EXTENSIONS: Readonly<Record<ImageMime, string>> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};
/** "ảnh.PNG" → "ảnh.webp"; repeated names in one batch get " (2)", " (3)"… */
export function outputNames(
  files: readonly { readonly name: string; readonly mime: ImageMime }[],
): readonly string[] {
  const used = new Set<string>();
  return files.map(({ name, mime }) => {
    const base =
        name.replace(/\.[^.]*$/, "").replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_") ||
        "anh",
      extension = EXTENSIONS[mime];
    let candidate = `${base}.${extension}`;
    for (let n = 2; used.has(candidate.toLowerCase()); n++)
      candidate = `${base} (${n}).${extension}`;
    used.add(candidate.toLowerCase());
    return candidate;
  });
}

/** "−62%" or "+8%" compared with the original. */
export function sizeChange(before: number, after: number): string {
  const percent = Math.round(((after - before) / before) * 100);
  return percent === 0
    ? "bằng bản gốc"
    : `${percent > 0 ? "+" : "−"}${Math.abs(percent)}%`;
}
export function formatBytes(bytes: number): string {
  const [value, unit] =
    bytes < 1024
      ? [bytes, "byte"]
      : bytes < 1024 * 1024
        ? [bytes / 1024, "KB"]
        : [bytes / 1024 / 1024, "MB"];
  return `${value.toLocaleString("vi-VN", { maximumFractionDigits: unit === "byte" ? 0 : 1 })} ${unit}`;
}

/** Decode → draw → encode in this browser. Drawing drops metadata such as GPS position, and applies EXIF rotation. */
export async function compressImage(
  file: File,
  settings: CompressSettings,
): Promise<CompressedImage | { readonly error: string }> {
  if (!file.size) return { error: COMPRESS_ERRORS.empty };
  if (file.size > MAX_FILE_BYTES) return { error: COMPRESS_ERRORS.tooLarge };
  let bitmap: ImageBitmap | undefined;
  try {
    const header = await readBytes(file.slice(0, HEADER_BYTES)),
      source = sniffImage(header);
    if (!source) return { error: COMPRESS_ERRORS.format };
    // Decoding a small file can need gigabytes, so the size in the header is checked first.
    const stated = readDimensions(header, source);
    if (stated && stated.width * stated.height > MAX_PIXELS)
      return { error: COMPRESS_ERRORS.pixels };
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const { width: originalWidth, height: originalHeight } = bitmap;
    if (originalWidth * originalHeight > MAX_PIXELS)
      return { error: COMPRESS_ERRORS.pixels };
    const mime = settings.format === "keep" ? source : settings.format,
      size = fitSize(
        originalWidth,
        originalHeight,
        settings.maxWidth,
        settings.maxHeight,
      );
    const canvas = document.createElement("canvas");
    canvas.width = size.width;
    canvas.height = size.height;
    const context = canvas.getContext("2d");
    if (!context) return { error: COMPRESS_ERRORS.output };
    if (mime === "image/jpeg") {
      // JPEG has no transparency; without this the transparent area turns black.
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, size.width, size.height);
    }
    context.imageSmoothingQuality = "high";
    context.drawImage(bitmap, 0, 0, size.width, size.height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, mime, settings.quality / 100),
    );
    // A browser without WebP output silently returns PNG.
    if (!blob || blob.type !== mime) return { error: COMPRESS_ERRORS.output };
    return { blob, mime, ...size, originalWidth, originalHeight };
  } catch {
    return { error: COMPRESS_ERRORS.corrupt };
  } finally {
    bitmap?.close();
  }
}
