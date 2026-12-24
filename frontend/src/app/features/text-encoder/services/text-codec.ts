import {
  base64ToBytes,
  bytesToBase64,
  decodeUtf8,
} from "../../../shared/encoding/base64";

export type CodecResult =
  { ok: true; text: string } | { ok: false; error: string };
const ok = (text: string): CodecResult => ({ ok: true, text });
const fail = (error: string): CodecResult => ({ ok: false, error });

export const encodeBase64 = (text: string, urlSafe: boolean): CodecResult =>
  ok(bytesToBase64(new TextEncoder().encode(text), urlSafe));
export function decodeBase64(text: string): CodecResult {
  const bytes = base64ToBytes(text);
  if (!bytes)
    return fail(
      "Không phải Base64: chỉ gồm A–Z, a–z, 0–9, + / (hoặc - _) và dấu = ở cuối.",
    );
  const decoded = decodeUtf8(bytes);
  return decoded === null
    ? fail(
        `Giải mã được ${bytes.length.toLocaleString("vi-VN")} byte nhưng không phải văn bản UTF-8 (có thể là ảnh hoặc tệp nhị phân).`,
      )
    : ok(decoded);
}

/** "component" escapes everything a query value needs; "address" keeps the characters that structure a URL. */
export type UrlScope = "component" | "address";
export function encodeUrl(text: string, scope: UrlScope): CodecResult {
  try {
    return ok(
      scope === "component" ? encodeURIComponent(text) : encodeURI(text),
    );
  } catch {
    return fail("Văn bản chứa nửa ký tự emoji bị hỏng, không mã hóa được.");
  }
}
export function decodeUrl(text: string, plusIsSpace: boolean): CodecResult {
  try {
    return ok(decodeURIComponent(plusIsSpace ? text.replace(/\+/g, " ") : text));
  } catch {
    return fail(
      "Chuỗi có dấu % không đi cùng hai chữ số hex, hoặc các byte không phải UTF-8.",
    );
  }
}

export const HASH_ALGORITHMS = ["SHA-256", "SHA-512", "SHA-384", "SHA-1"] as const;
export type HashAlgorithm = (typeof HASH_ALGORITHMS)[number];
export const HASH_UNAVAILABLE =
  "Trình duyệt chỉ cho tính hash khi mở trang qua HTTPS hoặc localhost.";
export async function hashText(
  text: string,
  subtle: SubtleCrypto | undefined = globalThis.crypto?.subtle,
): Promise<readonly { algorithm: HashAlgorithm; hex: string }[]> {
  if (!subtle) throw new Error(HASH_UNAVAILABLE);
  const bytes = new TextEncoder().encode(text);
  return Promise.all(
    HASH_ALGORITHMS.map(async (algorithm) => ({
      algorithm,
      hex: toHex(new Uint8Array(await subtle.digest(algorithm, bytes))),
    })),
  );
}
const toHex = (bytes: Uint8Array) =>
  Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");

export type UuidVersion = "v4" | "v7";
export const MAX_UUIDS = 100;
type RandomBytes = (size: number) => Uint8Array;
const secureRandom: RandomBytes = (size) =>
  crypto.getRandomValues(new Uint8Array(size));
/** crypto.randomUUID is missing on plain HTTP, getRandomValues is not, so both versions are built from bytes (RFC 9562). */
export function generateUuids(
  version: UuidVersion,
  countText: string,
  now = Date.now(),
  random: RandomBytes = secureRandom,
): { error: string } | { uuids: readonly string[] } {
  const count = /^\d{1,4}$/.test(countText.trim()) ? Number(countText) : 0;
  if (count < 1 || count > MAX_UUIDS)
    return { error: `Số lượng phải là số nguyên từ 1 đến ${MAX_UUIDS}.` };
  // v7: rand_a is a counter that starts low enough not to overflow, so one batch sorts in creation order.
  const seed = random(2),
    start = ((seed[0] << 8) | seed[1]) % (0x1000 - MAX_UUIDS);
  return {
    uuids: Array.from({ length: count }, (_, i) => {
      const b = random(16);
      if (version === "v7") {
        for (let k = 0; k < 6; k++)
          b[k] = Math.floor(now / 2 ** (8 * (5 - k))) % 256;
        const counter = start + i;
        b[6] = 0x70 | (counter >> 8);
        b[7] = counter & 0xff;
      } else b[6] = 0x40 | (b[6] & 0x0f);
      b[8] = 0x80 | (b[8] & 0x3f);
      return toHex(b).replace(
        /^(.{8})(.{4})(.{4})(.{4})(.{12})$/,
        "$1-$2-$3-$4-$5",
      );
    }),
  };
}
