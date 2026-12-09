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
  | "invalid-token";
export const CALC_MESSAGES: Readonly<Record<CalcError, string>> = {
  "divide-by-zero": "Không thể chia cho 0.",
  "missing-paren": 'Thiếu ngoặc đóng ")".',
  "extra-paren": 'Thừa ngoặc đóng ")" hoặc ngoặc mở bị thiếu.',
  incomplete: "Biểu thức chưa hoàn chỉnh: thiếu số hoặc toán tử.",
  "invalid-token":
    "Biểu thức không hợp lệ: chỉ dùng chữ số, + - * /, ngoặc và dấu chấm.",
};
class Failure {
  constructor(readonly code: CalcError) {}
}

/** Recursive-descent parser over a closed arithmetic grammar; input is never executed as code (FR-15-K05). */
export function evaluate(
  text: string,
): { result: string } | { error: CalcError } {
  const tokens =
    text.match(/[0-9.]+|[-+*/()]|\s+|./g)?.filter((t) => t.trim()) ?? [];
  if (tokens.some((t) => !/^([-+*/()]|\d+\.?\d*|\.\d+)$/.test(t)))
    return { error: "invalid-token" };
  let position = 0,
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
    if (peek() === "-") {
      position++;
      return negate(unary());
    }
    if (peek() === "+") {
      position++;
      return unary();
    }
    return primary();
  };
  const primary = (): Decimal => {
    const token = peek();
    if (token === "(") {
      position++;
      const value = expression();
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
