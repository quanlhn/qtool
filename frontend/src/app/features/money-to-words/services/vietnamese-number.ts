export interface ReadingStyle {
  /** 105: "một trăm linh năm" or "một trăm lẻ năm". */
  readonly zeroTen: "linh" | "lẻ";
  /** 1.000: "một nghìn" or "một ngàn". */
  readonly thousand: "nghìn" | "ngàn";
  /** 24: "hai mươi tư" or "hai mươi bốn". */
  readonly four: "tư" | "bốn";
}
export const DEFAULT_STYLE: ReadingStyle = {
  zeroTen: "linh",
  thousand: "nghìn",
  four: "tư",
};
export const MAX_DIGITS = 27;
const DIGITS = [
  "không",
  "một",
  "hai",
  "ba",
  "bốn",
  "năm",
  "sáu",
  "bảy",
  "tám",
  "chín",
];

export type AmountResult =
  | { readonly ok: true; readonly negative: boolean; readonly digits: string }
  | { readonly ok: false; readonly error: string };

/** Whole amounts only: "1234567", "1.234.567", "1,234,567 đ", "1.234.567,00". A separator must group digits by three. */
export function parseAmount(text: string): AmountResult {
  const fail = (error: string): AmountResult => ({ ok: false, error });
  const t = text
    .trim()
    .replace(/\s*(?:₫|đ|đồng|vnd|vnđ)\.?$/iu, "")
    .replace(/^[−–]/, "-");
  const m = /^(-?)\s*(\d[\d.,\s]*)$/u.exec(t);
  if (!m) return fail("Nhập số tiền bằng chữ số, ví dụ 1.250.000.");
  // "1.250.000,00": a zero decimal part changes nothing. Its separator must not be the grouping one, and
  // "100.00" stays refused because it may be an unfinished "100.000".
  const body = m[2]
    .trim()
    .replace(/^([\d.,\s]*\d)([.,])0{1,2}$/u, (all, whole: string, mark: string) =>
      whole.includes(mark) || /^\d{1,3}$/.test(whole) ? all : whole,
    );
  if (
    !/^\d+$/.test(body) &&
    !/^\d{1,3}(?:([.,]|\s)\d{3})(?:\1\d{3})*$/u.test(body)
  )
    return fail(
      /[.,]\d+$/.test(body)
        ? "Chỉ đọc số nguyên. Dấu chấm hoặc phẩy phải ngăn từng nhóm 3 chữ số, ví dụ 1.250.000."
        : "Các nhóm chữ số chưa đúng, ví dụ đúng: 1.250.000 hoặc 1250000.",
    );
  const digits = body.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
  if (digits.length > MAX_DIGITS)
    return fail(`Tối đa ${MAX_DIGITS} chữ số.`);
  return { ok: true, negative: m[1] === "-" && digits !== "0", digits };
}

/** `padded`: a larger group was read before this one, so its hundreds are read even when 0. */
function readTriple(
  value: number,
  padded: boolean,
  style: ReadingStyle,
): string[] {
  const hundreds = Math.floor(value / 100),
    tens = Math.floor(value / 10) % 10,
    units = value % 10,
    words: string[] = [];
  const hasHundreds = hundreds > 0 || padded;
  if (hasHundreds) words.push(DIGITS[hundreds], "trăm");
  if (tens === 0) {
    if (units) {
      if (hasHundreds) words.push(style.zeroTen);
      words.push(DIGITS[units]);
    }
    return words;
  }
  words.push(...(tens === 1 ? ["mười"] : [DIGITS[tens], "mươi"]));
  if (units === 1) words.push(tens === 1 ? "một" : "mốt");
  else if (units === 4) words.push(tens === 1 ? "bốn" : style.four);
  else if (units === 5) words.push("lăm");
  else if (units) words.push(DIGITS[units]);
  return words;
}

/** Groups of nine digits are counted in "tỷ": 10^12 is "một nghìn tỷ", 10^18 is "một tỷ tỷ". */
export function readDigits(
  digits: string,
  style: ReadingStyle = DEFAULT_STYLE,
): string {
  if (/^0*$/.test(digits)) return DIGITS[0];
  const text = digits.padStart(Math.ceil(digits.length / 9) * 9, "0"),
    words: string[] = [];
  for (let at = 0; at < text.length; at += 9) {
    const nine = text.slice(at, at + 9);
    if (nine === "000000000") continue;
    ["triệu", style.thousand, ""].forEach((unit, i) => {
      const value = Number(nine.slice(i * 3, i * 3 + 3));
      if (!value) return;
      words.push(...readTriple(value, words.length > 0, style));
      if (unit) words.push(unit);
    });
    const billions = text.length / 9 - 1 - at / 9;
    for (let i = 0; i < billions; i++) words.push("tỷ");
  }
  return words.join(" ");
}

export interface MoneyOptions extends ReadingStyle {
  readonly unit: string;
  /** Adds "chẵn", the custom on receipts when nothing follows the amount. */
  readonly even: boolean;
}
export function moneyToWords(
  amount: { readonly negative: boolean; readonly digits: string },
  options: MoneyOptions,
): string {
  const unit = options.unit.trim().replace(/\s+/g, " ");
  const text = [
    amount.negative ? "âm" : "",
    readDigits(amount.digits, options),
    unit,
    options.even ? "chẵn" : "",
  ]
    .filter(Boolean)
    .join(" ");
  return text.charAt(0).toLocaleUpperCase("vi") + text.slice(1);
}
export const groupDigits = (digits: string): string =>
  digits.replace(/\B(?=(\d{3})+$)/g, ".");
