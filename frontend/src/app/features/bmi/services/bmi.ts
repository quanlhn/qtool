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
