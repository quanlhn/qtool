export type ImageMime = "image/png" | "image/jpeg" | "image/webp";
export interface ImageEncoding {
  readonly fileName: string;
  readonly mime: ImageMime;
  readonly size: number;
  readonly base64: string;
  readonly dataUrl: string;
}
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const IMAGE_REJECTIONS = {
  empty: "Tệp rỗng (0 byte), không có dữ liệu ảnh.",
  tooLarge: "Tệp vượt giới hạn 5 MB.",
  format:
    "Tệp không phải ảnh PNG, JPEG hoặc WebP. Định dạng được xác định theo nội dung tệp, không theo tên tệp.",
  corrupt: "Ảnh bị hỏng, trình duyệt không giải mã được.",
  read: "Không đọc được tệp trên thiết bị.",
} as const;

const read = (blob: Blob, as: "buffer" | "dataUrl") =>
  new Promise<string | ArrayBuffer>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string | ArrayBuffer);
    r.onerror = () => reject(r.error);
    if (as === "buffer") r.readAsArrayBuffer(blob);
    else r.readAsDataURL(blob);
  });
/** Signature sniffing on the first 12 bytes (research R7). */
export function sniffImage(b: Uint8Array): ImageMime | null {
  const starts = (sig: number[], at = 0) =>
    sig.every((v, i) => b[at + i] === v);
  if (starts([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    return "image/png";
  if (starts([0xff, 0xd8, 0xff])) return "image/jpeg";
  if (starts([0x52, 0x49, 0x46, 0x46]) && starts([0x57, 0x45, 0x42, 0x50], 8))
    return "image/webp";
  return null;
}
const decodeInBrowser = async (blob: Blob) => {
  (await createImageBitmap(blob)).close();
};

/** Everything stays in the browser; MIME comes from the bytes, never from File.type or the extension (FR-13-I02/I03). */
export async function encodeImage(
  file: File,
  maxBytes = MAX_IMAGE_BYTES,
  decode: (blob: Blob) => Promise<void> = decodeInBrowser,
): Promise<ImageEncoding | { rejected: string }> {
  if (file.size === 0) return { rejected: IMAGE_REJECTIONS.empty };
  if (file.size > maxBytes) return { rejected: IMAGE_REJECTIONS.tooLarge };
  try {
    const mime = sniffImage(
      new Uint8Array((await read(file.slice(0, 12), "buffer")) as ArrayBuffer),
    );
    if (!mime) return { rejected: IMAGE_REJECTIONS.format };
    try {
      await decode(file);
    } catch {
      return { rejected: IMAGE_REJECTIONS.corrupt };
    }
    const raw = (await read(file, "dataUrl")) as string,
      base64 = raw.slice(raw.indexOf(",") + 1);
    return {
      fileName: file.name,
      mime,
      size: file.size,
      base64,
      dataUrl: `data:${mime};base64,${base64}`,
    };
  } catch {
    return { rejected: IMAGE_REJECTIONS.read };
  }
}
