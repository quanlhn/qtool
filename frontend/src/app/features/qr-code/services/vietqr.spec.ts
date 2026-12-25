import { crc16, vietQr } from "./vietqr";
describe("FR-30-Q05 VietQR", () => {
  it("computes the CRC of the catalogue check string", () => {
    expect(crc16("123456789")).toBe("29B1");
  });
  it("writes the same strings as other VietQR libraries", () => {
    // npm vietnam-qr-pay, README
    expect(
      vietQr({ bin: "970416", account: "257678859", amount: "", message: "" }),
    ).toBe(
      "00020101021138530010A0000007270123000697041601092576788590208QRIBFTTA53037045802VN6304AE9F",
    );
    expect(
      vietQr({
        bin: "970416",
        account: "257678859",
        amount: "10000",
        message: "Chuyen tien",
      }),
    ).toBe(
      "00020101021238530010A0000007270123000697041601092576788590208QRIBFTTA53037045405100005802VN62150811Chuyen tien630453E6",
    );
  });
  it("has a CRC that matches strings made elsewhere, with other fields too", () => {
    for (const text of [
      "00020101021238530010A0000007270123000697041601092576788590208QRIBFTTA5303704540410005802VN62150811Chuyen tien6304BBB8",
      // npm napas-qr, README
      "00020101021238530010A0000007270123000697041601092245284790208QRIBFTTA53037045405100005802VN62340107NPS68690819TRANSFER TO SOMEONE6304AC13",
      "00020101021126280010A0000007750110010531314453037045408210900005802VN5910CELLPHONES62600312CPSHN ONLINE0517021908061613127850705ONLHN0810CellphoneS63047685",
    ])
      expect(crc16(text.slice(0, -4))).toBe(text.slice(-4));
  });
});
