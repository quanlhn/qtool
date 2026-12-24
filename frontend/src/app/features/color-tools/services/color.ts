/** sRGB channels 0–1 (may leave that range before gamut mapping) and alpha 0–1. */
export interface Color {
  readonly r: number;
  readonly g: number;
  readonly b: number;
  readonly a: number;
}
export interface Oklch {
  /** 0–1. */
  readonly l: number;
  readonly c: number;
  /** Degrees 0–360. */
  readonly h: number;
}
export type ColorResult =
  | {
      readonly ok: true;
      readonly color: Color;
      /** The input was outside sRGB, so its chroma was reduced. */
      readonly clipped: boolean;
    }
  | { readonly ok: false; readonly error: string };
export const COLOR_ERROR =
  "Không đọc được màu. Ví dụ hợp lệ: #0F766E, rgb(15 118 110), hsl(175 77% 26%), oklch(51% 0.09 187).";

const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const wrapHue = (h: number) => ((h % 360) + 360) % 360;

export function parseColor(input: string): ColorResult {
  const text = input.trim().toLowerCase();
  const hex = /^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(text)?.[1];
  if (hex) {
    const full = hex.length < 6 ? hex.replace(/./g, "$&$&") : hex;
    const at = (i: number) => parseInt(full.slice(i, i + 2), 16) / 255;
    return {
      ok: true,
      clipped: false,
      color: {
        r: at(0),
        g: at(2),
        b: at(4),
        a: full.length === 8 ? at(6) : 1,
      },
    };
  }
  const call = /^(rgb|hsl|oklch)a?\(([^()]*)\)$/.exec(text);
  const parts = call?.[2].trim().split(/\s*[,/]\s*|\s+/) ?? [];
  if (!call || parts.length < 3 || parts.length > 4) return bad();
  const alpha = parts.length === 4 ? readNumber(parts[3], 1) : 1;
  const read =
    alpha === null ? null : READERS[call[1]](parts, clamp(alpha));
  return read ? { ok: true, ...read } : bad();
}
const bad = (): ColorResult => ({ ok: false, error: COLOR_ERROR });

/** A percentage is taken of `percentBase`; null when the text is not a number. */
function readNumber(text: string, percentBase: number): number | null {
  const m = /^([-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)(%?)$/.exec(text);
  return m ? (m[2] ? (Number(m[1]) / 100) * percentBase : Number(m[1])) : null;
}
function readHue(text: string): number | null {
  const v = readNumber(text.replace(/deg$/, ""), NaN);
  return v === null || Number.isNaN(v) ? null : wrapHue(v);
}
type Reader = (
  parts: readonly string[],
  a: number,
) => { color: Color; clipped: boolean } | null;
const READERS: Readonly<Record<string, Reader>> = {
  rgb: (p, a) => {
    const [r, g, b] = p.slice(0, 3).map((v) => readNumber(v, 255));
    return r === null || g === null || b === null
      ? null
      : {
          color: {
            r: clamp(r / 255),
            g: clamp(g / 255),
            b: clamp(b / 255),
            a,
          },
          clipped: false,
        };
  },
  hsl: (p, a) => {
    const h = readHue(p[0]),
      // hsl(175 77 26) without % is valid in modern CSS and means the same.
      [s, l] = p.slice(1, 3).map((v) => readNumber(v.replace(/%$/, ""), 1));
    return h === null || s === null || l === null
      ? null
      : {
          color: { ...hslToRgb(h, clamp(s / 100), clamp(l / 100)), a },
          clipped: false,
        };
  },
  oklch: (p, a) => {
    const l = readNumber(p[0], 1),
      c = readNumber(p[1], 0.4),
      h = readHue(p[2]);
    if (l === null || c === null || h === null) return null;
    const value = { l: clamp(l), c: Math.max(0, c), h };
    return {
      color: { ...oklchToRgb(value), a },
      clipped: !inGamut(rawOklchToRgb(value)),
    };
  },
};

function hslToRgb(h: number, s: number, l: number) {
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return { r: f(0), g: f(8), b: f(4) };
}
export function rgbToHsl({ r, g, b }: Color): { h: number; s: number; l: number } {
  const max = Math.max(r, g, b),
    min = Math.min(r, g, b),
    d = max - min,
    l = (max + min) / 2;
  if (d < 1e-9) return { h: 0, s: 0, l };
  const h =
    max === r
      ? ((g - b) / d) % 6
      : max === g
        ? (b - r) / d + 2
        : (r - g) / d + 4;
  return { h: wrapHue(h * 60), s: d / (1 - Math.abs(2 * l - 1)), l };
}

const toLinear = (v: number) =>
  Math.abs(v) <= 0.04045
    ? v / 12.92
    : Math.sign(v) * ((Math.abs(v) + 0.055) / 1.055) ** 2.4;
const toGamma = (v: number) =>
  Math.abs(v) <= 0.0031308
    ? v * 12.92
    : Math.sign(v) * (1.055 * Math.abs(v) ** (1 / 2.4) - 0.055);

/** Björn Ottosson's OKLab matrices, as used by CSS Color 4. */
export function rgbToOklch(color: Color): Oklch {
  const r = toLinear(color.r),
    g = toLinear(color.g),
    b = toLinear(color.b);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b),
    m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b),
    s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const c = Math.hypot(A, B);
  // Greys have no hue; report 0 instead of floating-point noise.
  return c < 1e-4
    ? { l: L, c: 0, h: 0 }
    : { l: L, c, h: wrapHue((Math.atan2(B, A) * 180) / Math.PI) };
}
function rawOklchToRgb({ l, c, h }: Oklch) {
  const angle = (h * Math.PI) / 180,
    a = c * Math.cos(angle),
    b = c * Math.sin(angle);
  const L = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3,
    M = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3,
    S = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return {
    r: toGamma(4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S),
    g: toGamma(-1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S),
    b: toGamma(-0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S),
  };
}
const inGamut = (c: { r: number; g: number; b: number }) =>
  [c.r, c.g, c.b].every((v) => v >= -0.0005 && v <= 1.0005);
/** Colors a screen cannot show lose chroma until they fit; lightness and hue stay. */
export function oklchToRgb(value: Oklch): { r: number; g: number; b: number } {
  let color = rawOklchToRgb(value);
  if (!inGamut(color)) {
    let low = 0,
      high = value.c;
    for (let i = 0; i < 24; i++) {
      const mid = (low + high) / 2;
      if (inGamut(rawOklchToRgb({ ...value, c: mid }))) low = mid;
      else high = mid;
    }
    color = rawOklchToRgb({ ...value, c: low });
  }
  return { r: clamp(color.r), g: clamp(color.g), b: clamp(color.b) };
}

const round = (v: number, digits: number) => Number(v.toFixed(digits));
const byte = (v: number) => Math.round(clamp(v) * 255);
export function toHex(c: Color): string {
  const values = [c.r, c.g, c.b, ...(c.a < 1 ? [c.a] : [])];
  return (
    "#" +
    values
      .map((v) => byte(v).toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase()
  );
}
export function formatColor(c: Color): {
  hex: string;
  rgb: string;
  hsl: string;
  oklch: string;
} {
  const alpha = c.a < 1 ? ` / ${round(c.a, 3)}` : "",
    hsl = rgbToHsl(c),
    lch = rgbToOklch(c);
  return {
    hex: toHex(c),
    rgb: `rgb(${byte(c.r)} ${byte(c.g)} ${byte(c.b)}${alpha})`,
    hsl: `hsl(${round(hsl.h, 1) % 360} ${round(hsl.s * 100, 1)}% ${round(hsl.l * 100, 1)}%${alpha})`,
    oklch: `oklch(${round(lch.l * 100, 2)}% ${round(lch.c, 4)} ${round(lch.h, 2) % 360}${alpha})`,
  };
}

const over = (top: Color, bottom: Color): Color => ({
  r: top.r * top.a + bottom.r * (1 - top.a),
  g: top.g * top.a + bottom.g * (1 - top.a),
  b: top.b * top.a + bottom.b * (1 - top.a),
  a: 1,
});
const WHITE: Color = { r: 1, g: 1, b: 1, a: 1 };
/** WCAG 2.x uses 0.03928 in its text; for 8-bit colors it gives the same result as 0.04045. */
const luminance = (c: Color) =>
  0.2126 * toLinear(byte(c.r) / 255) +
  0.7152 * toLinear(byte(c.g) / 255) +
  0.0722 * toLinear(byte(c.b) / 255);
export interface Contrast {
  readonly ratio: number;
  /** Cut, not rounded, to two decimals: 4.499 must not read as a passing 4.50. */
  readonly text: string;
  readonly checks: readonly {
    readonly label: string;
    readonly minimum: number;
    readonly pass: boolean;
  }[];
}
/** Translucent colors are judged as they look: text over background over white. */
export function contrast(text: Color, background: Color): Contrast {
  const base = over(background, WHITE),
    a = luminance(over(text, base)),
    b = luminance(base),
    ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  const check = (label: string, minimum: number) => ({
    label,
    minimum,
    pass: ratio >= minimum,
  });
  return {
    ratio,
    text: (Math.floor(ratio * 100 + 1e-9) / 100).toLocaleString("vi-VN", {
      minimumFractionDigits: 2,
    }),
    checks: [
      check("Chữ thường, mức AA (≥ 4,5:1)", 4.5),
      check("Chữ thường, mức AAA (≥ 7:1)", 7),
      check("Chữ lớn, mức AA (≥ 3:1)", 3),
      check("Chữ lớn, mức AAA (≥ 4,5:1)", 4.5),
      check("Biểu tượng và viền ô nhập, mức AA (≥ 3:1)", 3),
    ],
  };
}

export interface Shade {
  readonly step: number;
  readonly hex: string;
  readonly isBase: boolean;
  /** Text color with the better contrast on this shade. */
  readonly ink: "#000000" | "#FFFFFF";
}
const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const LIGHTNESS = [
  0.975, 0.945, 0.89, 0.81, 0.715, 0.62, 0.535, 0.455, 0.38, 0.31, 0.23,
];
/** Tints and shades with the same OKLCH hue; the chosen color replaces the step nearest to its lightness. */
export function shades(color: Color): readonly Shade[] {
  const opaque = { ...color, a: 1 },
    base = rgbToOklch(opaque);
  const distance = LIGHTNESS.map((l) => Math.abs(l - base.l)),
    baseIndex = distance.indexOf(Math.min(...distance));
  return STEPS.map((step, i) => {
    // Less chroma toward white and black, where strong color looks dirty or does not exist.
    const l = LIGHTNESS[i],
      fade = Math.min(1, (1 - l) / 0.3, l / 0.4);
    const value: Color =
      i === baseIndex
        ? opaque
        : { ...oklchToRgb({ l, c: base.c * fade, h: base.h }), a: 1 };
    return {
      step,
      hex: toHex(value),
      isBase: i === baseIndex,
      ink:
        contrast(WHITE, value).ratio >=
        contrast({ r: 0, g: 0, b: 0, a: 1 }, value).ratio
          ? "#FFFFFF"
          : "#000000",
    };
  });
}
