import {
  DEFAULT_STYLE,
  groupDigits,
  moneyToWords,
  parseAmount,
  readDigits,
} from "./vietnamese-number";
const amount = (text: string) => {
  const r = parseAmount(text);
  if (!r.ok) throw new Error(r.error);
  return r;
};
const CASES: readonly (readonly [string, string])[] = [
  ["0", "không"],
  ["1", "một"],
  ["4", "bốn"],
  ["5", "năm"],
  ["10", "mười"],
  ["11", "mười một"],
  ["14", "mười bốn"],
  ["15", "mười lăm"],
  ["19", "mười chín"],
  ["20", "hai mươi"],
  ["21", "hai mươi mốt"],
  ["24", "hai mươi tư"],
  ["25", "hai mươi lăm"],
  ["55", "năm mươi lăm"],
  ["91", "chín mươi mốt"],
  ["100", "một trăm"],
  ["101", "một trăm linh một"],
  ["104", "một trăm linh bốn"],
  ["105", "một trăm linh năm"],
  ["110", "một trăm mười"],
  ["111", "một trăm mười một"],
  ["115", "một trăm mười lăm"],
  ["121", "một trăm hai mươi mốt"],
  ["555", "năm trăm năm mươi lăm"],
  ["1000", "một nghìn"],
  ["1001", "một nghìn không trăm linh một"],
  ["1010", "một nghìn không trăm mười"],
  ["1015", "một nghìn không trăm mười lăm"],
  ["1100", "một nghìn một trăm"],
  ["2024", "hai nghìn không trăm hai mươi tư"],
  ["10000", "mười nghìn"],
  ["21000", "hai mươi mốt nghìn"],
  ["105000", "một trăm linh năm nghìn"],
  ["999999", "chín trăm chín mươi chín nghìn chín trăm chín mươi chín"],
  ["1000000", "một triệu"],
  ["1000001", "một triệu không trăm linh một"],
  ["1005000", "một triệu không trăm linh năm nghìn"],
  ["1050000", "một triệu không trăm năm mươi nghìn"],
  ["1250000", "một triệu hai trăm năm mươi nghìn"],
  ["15000000", "mười lăm triệu"],
  [
    "1234567890",
    "một tỷ hai trăm ba mươi tư triệu năm trăm sáu mươi bảy nghìn tám trăm chín mươi",
  ],
  ["1000000000", "một tỷ"],
  ["1000000005", "một tỷ không trăm linh năm"],
  ["1000500000", "một tỷ năm trăm nghìn"],
  ["21000000000", "hai mươi mốt tỷ"],
  ["105000000000", "một trăm linh năm tỷ"],
  ["1000000000000", "một nghìn tỷ"],
  ["1005000000000", "một nghìn không trăm linh năm tỷ"],
  ["1000000000000000", "một triệu tỷ"],
  ["1000000000000000000", "một tỷ tỷ"],
  ["1000000001000000000", "một tỷ tỷ không trăm linh một tỷ"],
  ["1000000000000000001", "một tỷ tỷ không trăm linh một"],
];
describe("FR-27 Vietnamese amounts", () => {
  it.each(CASES)("reads %s (FR-27-D01/D02)", (digits, words) => {
    expect(readDigits(digits)).toBe(words);
  });
  it("supports regional spellings (FR-27-D03)", () => {
    expect(
      readDigits("1000104", { ...DEFAULT_STYLE, zeroTen: "lẻ" }),
    ).toBe("một triệu một trăm lẻ bốn");
    expect(
      readDigits("24000", { zeroTen: "linh", thousand: "ngàn", four: "bốn" }),
    ).toBe("hai mươi bốn ngàn");
  });
  it("never reads two different numbers the same way", () => {
    const seen = new Set<string>();
    for (let n = 0; n < 20_000; n++) seen.add(readDigits(String(n)));
    for (const n of ["20000000", "2000000000", "20000000000000"])
      seen.add(readDigits(n));
    expect(seen.size).toBe(20_003);
  });
  it("accepts grouped amounts and rejects unclear ones (FR-27-D04)", () => {
    for (const same of [
      "1250000",
      "1.250.000",
      "1,250,000",
      "1 250 000",
      "1\u00a0250\u00a0000",
      " 1.250.000 đ",
      "1.250.000đồng",
      "1250000 VND",
      "001250000",
      "1.250.000,00",
      "1,250,000.00 VND",
      "1250000,0",
    ])
      expect([same, amount(same).digits]).toEqual([same, "1250000"]);
    expect(amount("-5.000")).toMatchObject({ negative: true, digits: "5000" });
    expect(amount("−5000").negative).toBe(true);
    expect(amount("-0").negative).toBe(false);
    for (const bad of [
      "", "abc", "1.25", "1.250,5", "1.250.00", "1.250,000", "12.50.000", "1.250.000,50", "1.250.000,000", "1.250.000.00", "100.00", "100,00",
      "1e6", "1250.000", "--1", "5 đô", "1".repeat(28),
    ])
      expect([bad, parseAmount(bad).ok]).toEqual([bad, false]);
    expect(parseAmount("1".repeat(27)).ok).toBe(true);
  });
  it("builds the sentence for a receipt (FR-27-D05)", () => {
    const options = { ...DEFAULT_STYLE, unit: "đồng", even: false };
    expect(moneyToWords(amount("1.250.000"), options)).toBe(
      "Một triệu hai trăm năm mươi nghìn đồng",
    );
    expect(moneyToWords(amount("15000"), { ...options, even: true })).toBe(
      "Mười lăm nghìn đồng chẵn",
    );
    expect(moneyToWords(amount("-21"), { ...options, unit: " đô la  Mỹ " })).toBe(
      "Âm hai mươi mốt đô la Mỹ",
    );
    expect(moneyToWords(amount("5"), { ...options, unit: "" })).toBe("Năm");
    expect(groupDigits("1250000")).toBe("1.250.000");
    expect(groupDigits("125")).toBe("125");
  });
});
