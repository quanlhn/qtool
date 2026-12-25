/** Text fields are kept as typed; CSS is built only from checked numbers and #RRGGBB colors. */
export interface GradientStop {
  readonly id: number;
  readonly color: string;
  readonly position: string;
}
export type GradientKind = "linear" | "radial" | "conic";
export interface GradientForm {
  readonly kind: GradientKind;
  readonly angle: string;
  readonly stops: readonly GradientStop[];
}
export interface ShadowLayer {
  readonly id: number;
  readonly x: string;
  readonly y: string;
  readonly blur: string;
  readonly spread: string;
  readonly color: string;
  readonly opacity: string;
  readonly inset: boolean;
}
export type CssResult =
  | { readonly ok: true; readonly css: string }
  | { readonly ok: false; readonly errors: Readonly<Record<string, string>> };
export const MIN_STOPS = 2;
export const MAX_STOPS = 6;
export const MAX_SHADOWS = 4;
export const SHADOW_FIELDS = [
  { key: "x", label: "Ngang (px)", min: -200, max: 200 },
  { key: "y", label: "Dọc (px)", min: -200, max: 200 },
  { key: "blur", label: "Độ nhòe (px)", min: 0, max: 200 },
  { key: "spread", label: "Lan rộng (px)", min: -100, max: 100 },
  { key: "opacity", label: "Đậm (%)", min: 0, max: 100 },
] as const;

const HEX = /^#[0-9a-f]{6}$/i;
/** Accepts a decimal comma. null when empty, not a number or out of range. */
export function readNumber(
  text: string,
  min: number,
  max: number,
): number | null {
  const t = text.trim().replace(",", ".");
  if (!/^-?(?:\d{1,6}(?:\.\d{0,3})?|\.\d{1,3})$/.test(t)) return null;
  const value = Number(t);
  return value >= min && value <= max ? value : null;
}
/** Where a new color fits best: the middle of the widest gap, with the color already seen there. */
export function nextStop(
  stops: readonly GradientStop[],
): Pick<GradientStop, "color" | "position"> {
  const known = stops
    .map((s) => ({ ...s, at: readNumber(s.position, 0, 100) }))
    .filter((s) => s.at !== null && HEX.test(s.color))
    .sort((a, b) => a.at! - b.at!);
  let best = 1;
  for (let i = 2; i < known.length; i++)
    if (known[i].at! - known[i - 1].at! > known[best].at! - known[best - 1].at!)
      best = i;
  if (known.length < 2) return { color: "#ffffff", position: "50" };
  const [a, b] = [known[best - 1], known[best]],
    mix = [1, 3, 5].map((i) =>
      Math.round(
        (parseInt(a.color.slice(i, i + 2), 16) +
          parseInt(b.color.slice(i, i + 2), 16)) /
          2,
      )
        .toString(16)
        .padStart(2, "0"),
    );
  return {
    color: "#" + mix.join(""),
    position: String(Math.round((a.at! + b.at!) / 2)),
  };
}
const rangeError = (min: number, max: number) =>
  `Nhập số từ ${min} đến ${max}.`;

/** Error keys: "angle", "stop-<id>-position", "stop-<id>-color". */
export function gradientCss(form: GradientForm): CssResult {
  const errors: Record<string, string> = {};
  const angle = readNumber(form.angle, -360, 360);
  if (form.kind !== "radial" && angle === null)
    errors["angle"] = rangeError(-360, 360);
  const stops = form.stops.map((s) => {
    const position = readNumber(s.position, 0, 100);
    if (position === null) errors[`stop-${s.id}-position`] = rangeError(0, 100);
    if (!HEX.test(s.color)) errors[`stop-${s.id}-color`] = "Màu không hợp lệ.";
    return { color: s.color.toUpperCase(), position: position ?? 0 };
  });
  if (Object.keys(errors).length) return { ok: false, errors };
  // CSS moves a stop that comes "too early"; writing them in order keeps the preview equal to the numbers.
  const list = stops
    .sort((a, b) => a.position - b.position)
    .map((s) => `${s.color} ${s.position}%`)
    .join(", ");
  const head = {
    linear: `linear-gradient(${angle}deg, `,
    radial: "radial-gradient(circle, ",
    conic: `conic-gradient(from ${angle}deg, `,
  }[form.kind];
  return { ok: true, css: `${head}${list})` };
}

/** Error keys: "shadow-<id>-<field>". */
export function shadowCss(layers: readonly ShadowLayer[]): CssResult {
  const errors: Record<string, string> = {};
  const parts = layers.map((layer) => {
    const [x, y, blur, spread, opacity] = SHADOW_FIELDS.map((f) => {
      const value = readNumber(layer[f.key], f.min, f.max);
      if (value === null)
        errors[`shadow-${layer.id}-${f.key}`] = rangeError(f.min, f.max);
      return value ?? 0;
    });
    if (!HEX.test(layer.color))
      errors[`shadow-${layer.id}-color`] = "Màu không hợp lệ.";
    const [r, g, b] = [1, 3, 5].map((i) =>
      parseInt(layer.color.slice(i, i + 2), 16),
    );
    const px = (v: number) => (v === 0 ? "0" : v + "px");
    return `${layer.inset ? "inset " : ""}${px(x)} ${px(y)} ${px(blur)} ${px(spread)} rgb(${r} ${g} ${b} / ${opacity}%)`;
  });
  return Object.keys(errors).length
    ? { ok: false, errors }
    : { ok: true, css: parts.join(", ") || "none" };
}
