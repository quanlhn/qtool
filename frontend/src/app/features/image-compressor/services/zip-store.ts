/** Minimal ZIP writer without compression: images are already compressed (APPNOTE 6.3.x, UTF-8 names, no ZIP64). */
export interface ZipEntry {
  readonly name: string;
  readonly bytes: Uint8Array;
}
const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
export function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (const b of bytes) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
const UTF8_NAMES = 0x0800;
export function zipStore(entries: readonly ZipEntry[], date: Date): Blob {
  const files = entries.map((e) => ({
    name: new TextEncoder().encode(e.name),
    bytes: e.bytes,
    crc: crc32(e.bytes),
  }));
  const time =
      (date.getHours() << 11) |
      (date.getMinutes() << 5) |
      (date.getSeconds() >> 1),
    day =
      ((date.getFullYear() - 1980) << 9) |
      ((date.getMonth() + 1) << 5) |
      date.getDate();
  const body: BlobPart[] = [],
    directory: BlobPart[] = [];
  let offset = 0,
    directorySize = 0;
  for (const f of files) {
    // Fields shared by the local header and the central directory record.
    const shared: [number, number][] = [
      [2, 20],
      [2, UTF8_NAMES],
      [2, 0],
      [2, time],
      [2, day],
      [4, f.crc],
      [4, f.bytes.length],
      [4, f.bytes.length],
      [2, f.name.length],
      [2, 0],
    ];
    const local = record([[4, 0x04034b50], ...shared], f.name),
      central = record(
        [
          [4, 0x02014b50],
          [2, 20],
          ...shared,
          [2, 0],
          [2, 0],
          [2, 0],
          [4, 0],
          [4, offset],
        ],
        f.name,
      );
    body.push(local, f.bytes as Uint8Array<ArrayBuffer>);
    directory.push(central);
    offset += local.length + f.bytes.length;
    directorySize += central.length;
  }
  const end = record([
    [4, 0x06054b50],
    [2, 0],
    [2, 0],
    [2, files.length],
    [2, files.length],
    [4, directorySize],
    [4, offset],
    [2, 0],
  ]);
  return new Blob([...body, ...directory, end], { type: "application/zip" });
}
/** Little-endian fields given as [size, value], then an optional name. */
function record(
  fields: readonly [number, number][],
  name: Uint8Array = new Uint8Array(),
): Uint8Array<ArrayBuffer> {
  const size = fields.reduce((sum, [bytes]) => sum + bytes, 0),
    out = new Uint8Array(size + name.length),
    view = new DataView(out.buffer);
  let at = 0;
  for (const [bytes, value] of fields) {
    if (bytes === 2) view.setUint16(at, value, true);
    else view.setUint32(at, value, true);
    at += bytes;
  }
  out.set(name, at);
  return out;
}
