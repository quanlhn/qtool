import qrcode from "qrcode-generator";

/** Empty squares the standard asks for around the code. */
export const QUIET = 4;
export interface QrImage {
  /** Squares per side, quiet zone included. */
  readonly size: number;
  /** SVG path of the dark squares, one unit per square. */
  readonly path: string;
}
/** Error correction M (about 15%), the usual choice for screens and paper. */
export function qrImage(content: string): QrImage {
  const code = qrcode(0, "M");
  // One character per byte: the library would otherwise cut Vietnamese letters to 8 bits.
  code.addData(
    Array.from(new TextEncoder().encode(content), (b) =>
      String.fromCharCode(b),
    ).join(""),
    "Byte",
  );
  code.make();
  const count = code.getModuleCount();
  let path = "";
  for (let row = 0; row < count; row++)
    for (let col = 0; col < count; col++) {
      const from = col;
      while (col < count && code.isDark(row, col)) col++;
      if (col > from)
        path += `M${from + QUIET} ${row + QUIET}h${col - from}v1h-${col - from}z`;
    }
  return { size: count + 2 * QUIET, path };
}
export const qrSvg = ({ size, path }: QrImage): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size * 10}" height="${size * 10}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${size}v${size}H0z"/><path d="${path}"/></svg>`;
/** Whole pixels per square, at least 1,000 px wide, so edges stay sharp in print. */
export async function qrPng({ size, path }: QrImage): Promise<Blob> {
  const scale = Math.ceil(1_000 / size),
    canvas = document.createElement("canvas");
  canvas.width = canvas.height = size * scale;
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.scale(scale, scale);
  context.fillStyle = "#000";
  context.fill(new Path2D(path));
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("PNG"))),
      "image/png",
    ),
  );
}
