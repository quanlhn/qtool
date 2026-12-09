/** Exact decimal value = n × 10^-scale (research R4). */
export interface Decimal {
  readonly n: bigint;
  readonly scale: number;
}
const TEN = 10n;
const pow10 = (k: number) => TEN ** BigInt(k);
export const parseDecimal = (text: string): Decimal => {
  const [i, f = ""] = text.split(".");
  return { n: BigInt((i || "0") + f), scale: f.length };
};
const align = (a: Decimal, b: Decimal): [bigint, bigint, number] => {
  const s = Math.max(a.scale, b.scale);
  return [a.n * pow10(s - a.scale), b.n * pow10(s - b.scale), s];
};
export const add = (a: Decimal, b: Decimal): Decimal => {
  const [x, y, scale] = align(a, b);
  return { n: x + y, scale };
};
export const sub = (a: Decimal, b: Decimal): Decimal => {
  const [x, y, scale] = align(a, b);
  return { n: x - y, scale };
};
export const mul = (a: Decimal, b: Decimal): Decimal => ({
  n: a.n * b.n,
  scale: a.scale + b.scale,
});
export const negate = (a: Decimal): Decimal => ({ n: -a.n, scale: a.scale });
/** Caller checks for a zero divisor. Keeps ≥25 significant digits so the 15-digit display rounding is exact enough. */
export function div(a: Decimal, b: Decimal): Decimal {
  const num = a.n * pow10(b.scale),
    den = b.n * pow10(a.scale);
  const scale = Math.max(0, 25 + den.toString().length - num.toString().length);
  return { n: (num * pow10(scale)) / den, scale };
}
/** Up to 15 significant digits, half away from zero, no trailing zeros; scientific outside 1e-7 ≤ |x| < 1e15 (FR-15-K02). */
export function formatDecimal(value: Decimal): string {
  if (value.n === 0n) return "0";
  const sign = value.n < 0n ? "-" : "";
  let digits = (value.n < 0n ? -value.n : value.n).toString();
  let exponent = digits.length - 1 - value.scale;
  if (digits.length > 15) {
    let kept = BigInt(digits.slice(0, 15)) + (digits[15] >= "5" ? 1n : 0n);
    if (kept.toString().length > 15) {
      kept /= TEN;
      exponent++;
    }
    digits = kept.toString();
  }
  digits = digits.replace(/0+$/, "");
  if (exponent >= 15 || exponent < -7)
    return `${sign}${digits[0]}${digits.length > 1 ? "." + digits.slice(1) : ""}e${exponent >= 0 ? "+" : ""}${exponent}`;
  if (exponent < 0) return `${sign}0.${"0".repeat(-exponent - 1)}${digits}`;
  const integer = digits.slice(0, exponent + 1).padEnd(exponent + 1, "0"),
    fraction = digits.slice(exponent + 1);
  return sign + integer + (fraction ? "." + fraction : "");
}
