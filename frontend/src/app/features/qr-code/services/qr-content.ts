import { vietQr } from "./vietqr";

export type QrKind = "text" | "link" | "wifi" | "contact" | "transfer";
export type QrValues = Readonly<Record<string, string>>;
export type QrErrors = Readonly<Record<string, string>>;
/** content "" with no errors: the form is still empty. */
export interface QrContent {
  readonly content: string;
  readonly errors: QrErrors;
}
/** More bytes than this still fit in the standard, but phone cameras struggle with such small squares. */
export const MAX_BYTES = 1_000;
export const bytes = (text: string): number =>
  new TextEncoder().encode(text).length;

export const plainAscii = (text: string): string =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/[^A-Za-z0-9 .,_/-]/g, " ")
    .replace(/ +/g, " ")
    .trim();

/** Whole dong only: plain digits, or groups of three with one kind of separator. Anything else ("1500.5") is null, never a guess. */
export const vndAmount = (typed: string): string | null => {
  const text = typed.trim();
  if (!/^(?:\d+|\d{1,3}(?:([.,\s])\d{3})(?:\1\d{3})*)$/.test(text)) return null;
  const digits = text.replace(/\D/g, "");
  return /^[1-9]\d{0,12}$/.test(digits) ? digits : null;
};

const BUILD: Readonly<
  Record<QrKind, (v: QrValues, errors: Record<string, string>) => string>
> = {
  text: (v) => v["text"],
  link: (v, errors) => {
    const typed = v["link"].trim();
    if (!typed) return "";
    const address = /^[a-z][a-z\d+.-]*:/i.test(typed)
      ? typed
      : "https://" + typed;
    try {
      const url = new URL(address);
      if (/^https?:$/.test(url.protocol) && url.hostname.includes("."))
        return address;
    } catch {
      /* reported below */
    }
    errors["link"] = "Nhập địa chỉ web, ví dụ https://example.vn/trang.";
    return "";
  },
  wifi: (v, errors) => {
    const name = v["ssid"],
      password = v["password"],
      open = v["security"] === "nopass";
    if (!name && !password) return "";
    if (!name) errors["ssid"] = "Nhập tên mạng Wi-Fi.";
    else if (bytes(name) > 32) errors["ssid"] = "Tên mạng dài quá 32 byte.";
    if (
      !open &&
      v["security"] === "WPA" &&
      !/^.{8,63}$|^[\da-f]{64}$/i.test(password)
    )
      errors["password"] = "Mật khẩu WPA có từ 8 đến 63 ký tự.";
    else if (!open && !password) errors["password"] = "Nhập mật khẩu.";
    const escape = (t: string) => t.replace(/[\\;,:"]/g, "\\$&");
    return `WIFI:T:${v["security"]};S:${escape(name)};${open ? "" : `P:${escape(password)};`}${v["hidden"] ? "H:true;" : ""};`;
  },
  contact: (v, errors) => {
    const t = (id: string) => v[id].trim();
    if (!["name", "phone", "email", "company", "job", "website"].some(t))
      return "";
    if (!t("name")) errors["name"] = "Nhập họ tên.";
    if (t("phone") && !/^\+?[\d ().-]{6,20}$/.test(t("phone")))
      errors["phone"] = "Số điện thoại chỉ gồm chữ số, có thể có + ở đầu.";
    if (t("email") && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t("email")))
      errors["email"] = "Email chưa đúng dạng ten@example.vn.";
    const escape = (s: string) => s.replace(/[\\;,]/g, "\\$&");
    const line = (key: string, id: string) =>
      t(id) ? [`${key}:${escape(t(id))}`] : [];
    return [
      "BEGIN:VCARD",
      "VERSION:3.0",
      `N:${escape(t("name"))};;;;`,
      ...line("FN", "name"),
      ...line("ORG", "company"),
      ...line("TITLE", "job"),
      ...(t("phone") ? [`TEL:${t("phone").replace(/[ ().-]/g, "")}`] : []),
      ...line("EMAIL", "email"),
      ...line("URL", "website"),
      "END:VCARD",
    ].join("\r\n");
  },
  transfer: (v, errors) => {
    const account = v["account"].replace(/[\s.-]/g, ""),
      typedAmount = v["amount"].trim(),
      amount = typedAmount ? vndAmount(typedAmount) : "",
      message = plainAscii(v["message"]);
    if (!v["bank"] && !account && !typedAmount && !v["message"].trim())
      return "";
    if (!v["bank"]) errors["bank"] = "Chọn ngân hàng nhận.";
    if (!/^[A-Za-z\d]{1,19}$/.test(account))
      errors["account"] = "Số tài khoản có từ 1 đến 19 chữ số hoặc chữ cái.";
    if (amount === null)
      errors["amount"] =
        "Nhập số tiền nguyên lớn hơn 0, không có phần lẻ, ví dụ 1.500.000.";
    if (!message && v["message"].trim())
      errors["message"] = "Nội dung cần có chữ hoặc số.";
    if (message.length > 25)
      errors["message"] =
        `Nội dung dài ${message.length} ký tự, tối đa 25 ký tự không dấu.`;
    return vietQr({ bin: v["bank"], account, amount: amount ?? "", message });
  },
};
export function qrContent(kind: QrKind, values: QrValues): QrContent {
  const errors: Record<string, string> = {},
    content = BUILD[kind](values, errors);
  if (Object.keys(errors).length) return { content: "", errors };
  const size = bytes(content);
  if (size > MAX_BYTES)
    return {
      content: "",
      errors: {
        [kind === "contact" ? "name" : kind]:
          `Nội dung dài ${size.toLocaleString("vi-VN")} byte, tối đa ${MAX_BYTES.toLocaleString("vi-VN")} byte để điện thoại còn quét được.`,
      },
    };
  return { content, errors };
}
