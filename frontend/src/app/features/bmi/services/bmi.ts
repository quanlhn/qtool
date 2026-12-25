export interface BmiResult {
  readonly weight?: string;
  readonly height?: string;
  readonly value?: string;
}
const parsePositive = (
  raw: string,
  label: string,
): { value?: number; error?: string } => {
  const text = raw.trim().replace(",", ".");
  if (!text) return { error: `Nhập ${label}.` };
  if (!/^(\d+\.?\d*|\.\d+)$/.test(text))
    return {
      error: `${label[0].toUpperCase() + label.slice(1)} phải là số, ví dụ 65,5.`,
    };
  const value = Number(text);
  return value > 0
    ? { value }
    : { error: `${label[0].toUpperCase() + label.slice(1)} phải lớn hơn 0.` };
};
// Intl rounds half away from zero, which equals half-up for positive values (FR-05-B02).
const format = new Intl.NumberFormat("vi-VN", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
/** Field errors keyed by input; value only when both inputs are valid (FR-05-B01–B03). */
export function bmi(weight: string, height: string): BmiResult {
  const w = parsePositive(weight, "cân nặng"),
    h = parsePositive(height, "chiều cao");
  if (w.error || h.error) return { weight: w.error, height: h.error };
  const value = w.value! / (h.value! / 100) ** 2;
  return Number.isFinite(value)
    ? { value: format.format(value) }
    : { height: "Chiều cao quá nhỏ để tính." };
}
export interface HeightHint {
  readonly text: string;
  /** Set when the number looks like metres: the same height in centimetres. */
  readonly centimetres?: string;
}
/** 1.7 is almost surely metres; other heights far from a person's get a reminder, not an error (FR-05-B04). */
export function heightHint(height: string): HeightHint | undefined {
  const { value } = parsePositive(height, "chiều cao");
  if (value === undefined || (value >= 50 && value <= 250)) return undefined;
  if (value >= 0.5 && value < 3)
    return {
      text: "Bạn nhập theo mét?",
      centimetres: String(Math.round(value * 1000) / 10).replace(".", ","),
    };
  return { text: "Chiều cao này khác thường. Kiểm tra lại đơn vị cm." };
}
