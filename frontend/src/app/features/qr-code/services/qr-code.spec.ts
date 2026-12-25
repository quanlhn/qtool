import { QrCodeManagement } from "../qr-code.management";
import jsQR from "jsqr";
import { VIETNAM_BANKS } from "../data/vietnam-banks";
import { QrKind, QrValues, qrContent } from "./qr-content";
import { QrImage, qrImage } from "./qr-image";

/** Paints the path the page shows and reads it with jsQR, a decoder that shares no code with the generator. */
function scan({ size, path }: QrImage, scale = 3): string | undefined {
  const width = size * scale,
    pixels = new Uint8ClampedArray(width * width * 4).fill(255);
  for (const [, x, y, run] of path.matchAll(/M(\d+) (\d+)h(\d+)v1h-\d+z/g))
    for (let py = +y * scale; py < (+y + 1) * scale; py++)
      for (let px = +x * scale; px < (+x + +run) * scale; px++)
        pixels.fill(0, (py * width + px) * 4, (py * width + px) * 4 + 3);
  const found = jsQR(pixels, width, width);
  return (
    found?.binaryData &&
    new TextDecoder().decode(new Uint8Array(found.binaryData))
  );
}
const EMPTY = {
  text: "",
  link: "",
  ssid: "",
  password: "",
  security: "WPA",
  hidden: "",
  name: "",
  phone: "",
  email: "",
  company: "",
  job: "",
  website: "",
  bank: "",
  account: "",
  amount: "",
  message: "",
};
const build = (kind: QrKind, values: QrValues) =>
  qrContent(kind, { ...EMPTY, ...values });
const read = (kind: QrKind, values: QrValues) => {
  const { content, errors } = build(kind, values);
  expect(errors).toEqual({});
  const scanned = scan(qrImage(content));
  expect(scanned).toBe(content);
  return scanned;
};
describe("FR-30 QR codes read back by an independent decoder", () => {
  it("keeps Vietnamese text, emoji and line breaks (FR-30-Q01)", () => {
    read("text", { text: "Trăm năm trong cõi người ta\nđồng 👋 ₫" });
    read("text", { text: "0" });
    read("text", { text: "ư".repeat(500) });
  });
  it("completes a link and refuses other schemes (FR-30-Q02)", () => {
    expect(read("link", { link: "example.vn/a?b=1&c=ế" })).toBe(
      "https://example.vn/a?b=1&c=ế",
    );
    for (const link of [
      "javascript:alert(1)",
      "khong phai link",
      "a",
      "ftp://a.vn",
    ])
      expect(build("link", { link }).errors["link"]).toBeTruthy();
  });
  it("escapes Wi-Fi names and passwords (FR-30-Q03)", () => {
    expect(
      read("wifi", { ssid: "Nhà; An", password: 'a:b,c"\\1234', hidden: "1" }),
    ).toBe('WIFI:T:WPA;S:Nhà\\; An;P:a\\:b\\,c\\"\\\\1234;H:true;;');
    expect(
      read("wifi", { ssid: "Quán", password: "cu", security: "nopass" }),
    ).toBe("WIFI:T:nopass;S:Quán;;");
    expect(build("wifi", { ssid: "A", password: "1234567" }).errors).toEqual({
      password: expect.stringContaining("8 đến 63"),
    });
    expect(
      build("wifi", { ssid: "ế".repeat(11), password: "12345678" }).errors[
        "ssid"
      ],
    ).toContain("32 byte");
  });
  it("writes a contact card without letting a field add lines (FR-30-Q04)", () => {
    expect(
      read("contact", {
        name: "Nguyễn Văn An",
        phone: "+84 912 345 678",
        company: "A; B, C",
      }),
    ).toBe(
      "BEGIN:VCARD\r\nVERSION:3.0\r\nN:Nguyễn Văn An;;;;\r\nFN:Nguyễn Văn An\r\nORG:A\\; B\\, C\r\nTEL:+84912345678\r\nEND:VCARD",
    );
    expect(
      Object.keys(build("contact", { phone: "abc", email: "x" }).errors),
    ).toEqual(["name", "phone", "email"]);
  });
  it("makes a VietQR from typed values (FR-30-Q05)", () => {
    expect(
      read("transfer", {
        bank: "970416",
        account: "257 678 859",
        amount: "10.000",
        message: "Chuyển tiền",
      }),
    ).toContain("5405100005802VN62150811Chuyen tien6304");
    expect(
      Object.keys(
        build("transfer", {
          account: "1-é",
          amount: "0",
          message: "x".repeat(26),
        }).errors,
      ),
    ).toEqual(["bank", "account", "amount", "message"]);
    for (const bank of VIETNAM_BANKS) expect(bank.bin).toMatch(/^\d{6}$/);
    expect(new Set(VIETNAM_BANKS.map((b) => b.bin)).size).toBe(
      VIETNAM_BANKS.length,
    );
  });
  it("never guesses an amount with a fraction or mixed separators (FR-30-Q05)", () => {
    const amount = (typed: string) =>
      build("transfer", { bank: "970416", account: "1", amount: typed });
    for (const typed of [
      "1500.5",
      "100.00",
      "1.500,50",
      "1.500,000",
      "1.50.000",
      "-5",
      "1e3",
    ]) {
      expect(amount(typed).errors["amount"], typed).toBeTruthy();
      expect(amount(typed).content, typed).toBe("");
    }
    for (const typed of [
      "1500000",
      "1.500.000",
      "1,500,000",
      "1 500 000",
      " 1.500.000 ",
    ])
      expect(amount(typed).content, typed).toContain("54071500000");
    expect(
      Object.keys(
        build("transfer", { bank: "970416", account: "1", message: "🎁" })
          .errors,
      ),
    ).toEqual(["message"]);
  });
  it("shows the amount and message the code really carries (FR-30-Q05)", () => {
    const state = new QrCodeManagement();
    state.kind.set("transfer");
    state.set("bank", "970416");
    state.set("account", "257678859");
    state.set("amount", "1.500.000");
    state.set("message", "1 & 2 (Đức)");
    expect(state.transfer()).toContain('257678859 · 1.500.000 đ · "1 2 Duc"');
    state.set("amount", "1500.5");
    expect(state.transfer()).toBe("");
  });
  it("stays silent on an empty form and refuses too much text (FR-30-Q06)", () => {
    for (const kind of ["text", "link", "wifi", "contact", "transfer"] as const)
      expect(build(kind, {})).toEqual({ content: "", errors: {} });
    expect(build("text", { text: "ế".repeat(334) }).errors["text"]).toContain(
      "1.002 byte",
    );
  });
});
