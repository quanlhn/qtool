import { CsvJsonManagement, MAX_BYTES, PREVIEW_ROWS } from "./csv-json.management";
const file = (...parts: BlobPart[]) => new File(parts, "a.csv");
describe("FR-28 CSV and JSON state", () => {
  it("converts CSV with a detected delimiter and shows the table (FR-28-T02/T07)", () => {
    const s = new CsvJsonManagement();
    s.edit('Tên;Mã\n"An; Bình";007\n');
    s.convert();
    expect(JSON.parse(s.outcome()!.text)).toEqual([
      { Tên: "An; Bình", Mã: "007" },
    ]);
    expect(s.outcome()!.summary).toBe(
      "1 dòng, 2 cột, ngăn cách bằng dấu chấm phẩy.",
    );
    s.option(() => s.hasHeader.set(false));
    expect(JSON.parse(s.outcome()!.text)[0]).toEqual(["Tên", "Mã"]);
    s.edit("khác");
    expect(s.outcome()).toBeNull();
    s.option(() => s.hasHeader.set(true));
    expect(s.outcome()).toBeNull();
  });
  it("shows only the first rows but converts all of them (FR-28-T07)", () => {
    const s = new CsvJsonManagement();
    s.edit("a\n" + Array.from({ length: 250 }, (_, i) => i).join("\n"));
    s.convert();
    expect(s.preview()!.rows).toHaveLength(PREVIEW_ROWS);
    expect(s.preview()!.note).toContain("100 trên 250 dòng");
    expect(JSON.parse(s.outcome()!.text)).toHaveLength(250);
  });
  it("reports JSON errors by line and column, and wrong shapes (FR-28-T05)", () => {
    const s = new CsvJsonManagement();
    s.setDirection("json-csv");
    s.edit('[\n{"a":1,}]');
    s.convert();
    expect(s.error()).toContain("Dòng 2, cột 7");
    s.edit('[{"a":"=1"}]');
    s.convert();
    expect(s.outcome()!.text).toBe("a\r\n'=1");
    s.option(() => s.guard.set(false));
    expect(s.outcome()!.text).toBe("a\r\n=1");
    s.edit('[{"a":1.5,"b":2}]');
    s.convert();
    expect(s.outcome()!.text).toBe("a;b\r\n1.5;2");
    expect(s.outcome()!.summary).toContain("dấu chấm phẩy");
    s.option(() => s.writeDelimiter.set(","));
    expect(s.outcome()!.text).toBe("a,b\r\n1.5,2");
    s.edit(" ");
    s.convert();
    expect(s.error()).toContain("Dán nội dung");
  });
  it("opens UTF-8 and UTF-16 files and refuses other encodings (FR-28-T08)", async () => {
    const s = new CsvJsonManagement();
    await s.open([file("\uFEFFtên,x\nẤn,1")]);
    expect(JSON.parse(s.outcome()!.text)).toEqual([{ tên: "Ấn", x: "1" }]);
    const utf16 = new Uint8Array(new Uint16Array([0xfeff, 97, 9, 98, 10, 49, 9, 50]).buffer);
    await s.open([file(utf16)]);
    expect(JSON.parse(s.outcome()!.text)).toEqual([{ a: "1", b: "2" }]);
    await s.open([file(new Uint8Array([0xc4, 0x20, 0xff]))]);
    expect(s.error()).toContain("CSV UTF-8");
    expect(s.outcome()).toBeNull();
    await s.open([file(new Uint8Array(MAX_BYTES + 1))]);
    expect(s.error()).toBe("Tệp vượt 5 MB.");
    await s.open([file("a"), file("b")]);
    expect(s.error()).toContain("một tệp");
  });
});
