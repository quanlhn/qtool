import { base64ToBytes, decodeUtf8 } from "../../../shared/encoding/base64";
import { parseJson, printJson } from "../../../shared/json/json-document";

export const MAX_TOKEN_LENGTH = 100_000;
export type ClaimState = "ok" | "warning";
export interface JwtTime {
  readonly claim: "exp" | "nbf" | "iat";
  readonly label: string;
  readonly local: string;
  readonly iso: string;
  readonly state: ClaimState;
  readonly note: string;
}
export interface DecodedJwt {
  readonly algorithm: string;
  readonly header: string;
  readonly payload: string;
  readonly signature: string;
  readonly times: readonly JwtTime[];
  readonly hasExpiry: boolean;
}
export type JwtResult =
  { ok: true; value: DecodedJwt } | { ok: false; error: string };

const LABELS = {
  exp: "Hết hạn (exp)",
  nbf: "Có hiệu lực từ (nbf)",
  iat: "Phát hành lúc (iat)",
} as const;

/** Reads header and payload only. The signature is never verified, so nothing here proves the token is genuine. */
export function decodeJwt(
  raw: string,
  now: number,
  timeZone: string,
): JwtResult {
  const fail = (error: string): JwtResult => ({ ok: false, error });
  if (raw.length > MAX_TOKEN_LENGTH)
    return fail("Token dài quá 100.000 ký tự.");
  const token = raw.trim().replace(/^(?:Authorization:\s*)?Bearer\s+/i, ""),
    parts = token.replace(/\s+/g, "").split(".");
  if (parts.length === 5)
    return fail(
      "Đây là JWE (token đã mã hóa, 5 phần). Không đọc được nội dung khi không có khóa.",
    );
  if (parts.length !== 3)
    return fail(
      `JWT gồm 3 phần cách nhau bằng dấu chấm, nội dung này có ${parts.length} phần.`,
    );
  const header = readPart(parts[0], "Header"),
    payload = readPart(parts[1], "Payload");
  if (!header.ok) return fail(header.error);
  if (!payload.ok) return fail(payload.error);
  if (parts[2] && !base64ToBytes(parts[2]))
    return fail("Phần chữ ký không phải Base64URL.");
  const algorithm = header.data["alg"];
  return {
    ok: true,
    value: {
      algorithm: typeof algorithm === "string" ? algorithm : "(không ghi)",
      header: header.text,
      payload: payload.text,
      signature: parts[2],
      hasExpiry: "exp" in payload.data,
      times: (["exp", "nbf", "iat"] as const)
        .filter((claim) => claim in payload.data)
        .map((claim) => readTime(claim, payload.data[claim], now, timeZone)),
    },
  };
}

function readPart(
  part: string,
  name: string,
):
  | { ok: true; text: string; data: Record<string, unknown> }
  | { ok: false; error: string } {
  const bytes = /^[\w-]+=*$/.test(part) ? base64ToBytes(part) : null;
  if (!bytes) return { ok: false, error: `${name} không phải Base64URL.` };
  const text = decodeUtf8(bytes);
  if (text === null)
    return { ok: false, error: `${name} không phải văn bản UTF-8.` };
  const parsed = parseJson(text);
  if (!parsed.ok)
    return { ok: false, error: `${name} không phải JSON hợp lệ.` };
  if (parsed.root.kind !== "object")
    return { ok: false, error: `${name} phải là một đối tượng JSON.` };
  return {
    ok: true,
    text: printJson(parsed.root, "  "),
    data: JSON.parse(text.replace(/^\uFEFF/, "")) as Record<string, unknown>,
  };
}

function readTime(
  claim: JwtTime["claim"],
  value: unknown,
  now: number,
  timeZone: string,
): JwtTime {
  const label = LABELS[claim],
    ms = typeof value === "number" ? value * 1000 : NaN;
  if (Number.isNaN(new Date(ms).getTime()))
    return {
      claim,
      label,
      local: "—",
      iso: "—",
      state: "warning",
      note: "Giá trị không phải số giây tính từ năm 1970.",
    };
  const date = new Date(ms),
    left = ms - now;
  const base = {
    claim,
    label,
    iso: date.toISOString(),
    local: new Intl.DateTimeFormat("vi-VN", {
      timeZone,
      weekday: "long",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    }).format(date),
  };
  const warning = (note: string): JwtTime => ({
      ...base,
      state: "warning",
      note,
    }),
    ok = (note: string): JwtTime => ({ ...base, state: "ok", note });
  // Year 5138 in seconds is 100 billion; larger values are almost always milliseconds by mistake.
  if (Math.abs(ms) >= 1e14)
    return warning("Có vẻ là mili giây; chuẩn JWT dùng giây.");
  if (claim === "exp")
    return left > 0
      ? ok(`Còn ${duration(left)}`)
      : warning(`Đã hết hạn ${duration(-left)} trước`);
  if (claim === "nbf")
    return left > 0
      ? warning(`Chưa có hiệu lực, còn ${duration(left)}`)
      : ok("Đã có hiệu lực");
  return left > 60_000
    ? warning("Nằm ở tương lai so với đồng hồ máy này")
    : ok(`Cách đây ${duration(Math.max(0, -left))}`);
}

/** Two largest units, rounded down: "2 giờ 5 phút". */
export function duration(ms: number): string {
  let seconds = Math.floor(ms / 1000);
  const parts: string[] = [];
  for (const [size, unit] of [
    [86400, "ngày"],
    [3600, "giờ"],
    [60, "phút"],
    [1, "giây"],
  ] as const) {
    const n = Math.floor(seconds / size);
    seconds -= n * size;
    if (n) parts.push(`${n.toLocaleString("vi-VN")} ${unit}`);
    else if (parts.length) break;
    if (parts.length === 2) break;
  }
  return parts.join(" ") || "0 giây";
}
