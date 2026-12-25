import {
  Decimal,
  add,
  div,
  formatDecimal,
  mul,
  negate,
  parseDecimal,
  sub,
} from "./decimal";

export type CalcError =
  | "divide-by-zero"
  | "missing-paren"
  | "extra-paren"
  | "incomplete"
  | "comma"
  | "too-deep"
  | "invalid-token";
export const CALC_MESSAGES: Readonly<Record<CalcError, string>> = {
  "divide-by-zero": "Không thể chia cho 0.",
  "missing-paren": 'Thiếu ngoặc đóng ")".',
  "extra-paren": 'Thừa ngoặc đóng ")" hoặc ngoặc mở bị thiếu.',
  incomplete: "Biểu thức chưa hoàn chỉnh: thiếu số hoặc toán tử.",
  comma: "Số lẻ dùng dấu chấm, ví dụ 1.5; không dùng dấu phẩy.",
  "too-deep": "Quá nhiều ngoặc lồng nhau (tối đa 200 cấp).",
  "invalid-token":
    "Biểu thức không hợp lệ: chỉ dùng chữ số, + - * /, ngoặc và dấu chấm.",
};
const MAX_DEPTH = 200;
/** The signs printed on the keys, which also come along when pasting. */
const SIGNS: Readonly<Record<string, string>> = {
  "×": "*",
  "÷": "/",
  "−": "-",
};
class Failure {
  constructor(readonly code: CalcError) {}
}

/** Recursive-descent parser over a closed arithmetic grammar; input is never executed as code (FR-15-K05). */
export function evaluate(
  text: string,
): { result: string } | { error: CalcError } {
  const tokens =
    text
      .replace(/[×÷−]/g, (sign) => SIGNS[sign])
      .match(/[0-9.]+|[-+*/()]|\s+|./g)
      ?.filter((t) => t.trim()) ?? [];
  if (/^[\d\s.,+*/()×÷−-]*$/.test(text) && /\d\s*,\s*\d/.test(text))
    return { error: "comma" };
  if (tokens.some((t) => !/^([-+*/()]|\d+\.?\d*|\.\d+)$/.test(t)))
    return { error: "invalid-token" };
  let position = 0,
    depth = 0,
    dividedByZero = false;
  const peek = () => tokens[position];
  const expression = (): Decimal => {
    let value = term();
    while (peek() === "+" || peek() === "-") {
      const op = tokens[position++];
      const right = term();
      value = op === "+" ? add(value, right) : sub(value, right);
    }
    return value;
  };
  const term = (): Decimal => {
    let value = unary();
    while (peek() === "*" || peek() === "/") {
      const op = tokens[position++];
      const right = unary();
      if (op === "*") value = mul(value, right);
      else if (right.n === 0n) dividedByZero = true;
      else value = div(value, right);
    }
    return value;
  };
  const unary = (): Decimal => {
    let negative = false;
    for (; peek() === "-" || peek() === "+"; position++)
      if (peek() === "-") negative = !negative;
    const value = primary();
    return negative ? negate(value) : value;
  };
  const primary = (): Decimal => {
    const token = peek();
    if (token === "(") {
      if (++depth > MAX_DEPTH) throw new Failure("too-deep");
      position++;
      const value = expression();
      depth--;
      if (peek() !== ")")
        throw new Failure(
          peek() === undefined ? "missing-paren" : "incomplete",
        );
      position++;
      return value;
    }
    if (token !== undefined && /[\d.]/.test(token)) {
      position++;
      return parseDecimal(token);
    }
    throw new Failure("incomplete");
  };
  try {
    const value = expression();
    if (position < tokens.length)
      return { error: peek() === ")" ? "extra-paren" : "incomplete" };
    return dividedByZero
      ? { error: "divide-by-zero" }
      : { result: formatDecimal(value) };
  } catch (error) {
    if (error instanceof Failure) return { error: error.code };
    throw error;
  }
}
