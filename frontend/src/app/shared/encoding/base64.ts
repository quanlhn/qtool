/** Base64 ↔ bytes (RFC 4648). Decoding accepts the standard and URL-safe alphabets, whitespace and missing padding. */
export function bytesToBase64(bytes: Uint8Array, urlSafe = false): string {
  let binary = "";
  // Chunks keep String.fromCharCode below the engine's argument limit.
  for (let i = 0; i < bytes.length; i += 0x8000)
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  const text = btoa(binary);
  return urlSafe
    ? text.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
    : text;
}
/** null when the text is not Base64. */
export function base64ToBytes(text: string): Uint8Array | null {
  const compact = text.replace(/\s+/g, "");
  const body = compact.replace(/=+$/, "");
  const padding = compact.length - body.length;
  if (
    !/^[A-Za-z0-9+/_-]*$/.test(body) ||
    body.length % 4 === 1 ||
    padding > 2 ||
    (padding > 0 && compact.length % 4 !== 0)
  )
    return null;
  const binary = atob(body.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}
/** null when the bytes are not valid UTF-8. A leading BOM is kept as data. */
export function decodeUtf8(bytes: Uint8Array): string | null {
  try {
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
      bytes,
    );
  } catch {
    return null;
  }
}
