/**
 * VietQR transfer code (service QRIBFTTA, to an account): the EMVCo merchant-presented format with the NAPAS template in
 * field 38. Checked against sample strings published by three independent libraries, see vietqr.spec.ts.
 */
const field = (id: string, value: string) =>
  id + String(value.length).padStart(2, "0") + value;

/** CRC-16/CCITT-FALSE (polynomial 0x1021, start 0xFFFF), four capital hex digits, as EMVCo asks for in field 63. */
export function crc16(text: string): string {
  let crc = 0xffff;
  for (const byte of new TextEncoder().encode(text)) {
    crc ^= byte << 8;
    for (let i = 0; i < 8; i++)
      crc = ((crc << 1) ^ (crc & 0x8000 ? 0x1021 : 0)) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}
export interface Transfer {
  readonly bin: string;
  readonly account: string;
  /** Whole dong, digits only; "" lets the payer type it. */
  readonly amount: string;
  /** ASCII, at most 25 characters; "" for none. */
  readonly message: string;
}
export function vietQr({ bin, account, amount, message }: Transfer): string {
  const body =
    field("00", "01") +
    // 11: the same code is used many times; 12: made for one payment.
    field("01", amount ? "12" : "11") +
    field(
      "38",
      field("00", "A000000727") +
        field("01", field("00", bin) + field("01", account)) +
        field("02", "QRIBFTTA"),
    ) +
    field("53", "704") +
    (amount && field("54", amount)) +
    field("58", "VN") +
    (message && field("62", field("08", message))) +
    "6304";
  return body + crc16(body);
}
