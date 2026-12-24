import { parseJson, printJson } from "../../../shared/json/json-document";
import {
  detectDelimiter,
  parseCsv,
  readSepLine,
  tableToJson,
  toTable,
} from "./csv";
import { jsonToTable, writeCsv } from "./json-table";
const rows = (text: string, d = ",") => {
  const r = parseCsv(text, d);
  if (!r.ok) throw new Error(r.error);
  return r.rows;
};
const table = (json: string) => {
  const p = parseJson(json);
  if (!p.ok) throw new Error(p.error.message);
  return jsonToTable(p.root);
};
describe("FR-28 CSV", () => {
  it("reads quoted cells, line breaks inside cells, BOM and all line ends (FR-28-T01)", () => {
    expect(rows('\uFEFFa,b\r\n"x, ""y""","1\n2"\n,\r\r\n"",3')).toEqual([
      ["a", "b"],
      ['x, "y"', "1\n2"],
      ["", ""],
      ["", "3"],
    ]);
    expect(rows("a,b\n")).toEqual([["a", "b"]]);
    expect(rows("a,\n")).toEqual([["a", ""]]);
    expect(rows('a\n""\n\nb')).toEqual([["a"], [""], ["b"]]);
    expect(rows('5" ống,2')).toEqual([['5" ống', "2"]]);
    expect(rows("")).toEqual([]);
  });
  it("names the line of a broken quote (FR-28-T01)", () => {
    expect(parseCsv('a,b\n"x,1\ny', ",")).toEqual({
      ok: false,
      error: "Dấu nháy kép mở ở dòng 2 chưa được đóng.",
    });
    expect(parseCsv('a\n"x"y', ",")).toMatchObject({
      error: expect.stringContaining("Dòng 2"),
    });
  });
  it("detects the delimiter (FR-28-T02)", () => {
    expect(detectDelimiter("a,b,c\n1,2,3")).toBe(",");
    expect(detectDelimiter("tên;giá\nBút;3,5\nVở;12,0")).toBe(";");
    expect(detectDelimiter("a\tb\n1,5\t2,5")).toBe("\t");
    expect(detectDelimiter("a|b\n1|2")).toBe("|");
    expect(detectDelimiter('"a;b;c",d\n"1;2",3')).toBe(",");
    expect(detectDelimiter("một cột\nhai")).toBe(",");
    expect(readSepLine("sep=;\r\na;b")).toEqual({ delimiter: ";", body: "a;b" });
    expect(readSepLine("a;b").delimiter).toBeNull();
  });
  it("keeps every column when names repeat, are empty or rows differ in length (FR-28-T03)", () => {
    expect(toTable(rows("a,a,,a (2)\n1,2,3,4,5\n6"), true)).toEqual({
      headers: ["a", "a (2)", "Cột 3", "a (2) (2)", "Cột 5"],
      rows: [
        ["1", "2", "3", "4", "5"],
        ["6", "", "", "", ""],
      ],
      ragged: 2,
    });
    expect(toTable(rows("1,2\n3,4"), false)).toMatchObject({
      headers: ["Cột 1", "Cột 2"],
      ragged: 0,
    });
  });
  it("writes JSON without damaging codes and long numbers (FR-28-T04)", () => {
    const t = toTable(
      rows(
        "__proto__,sdt,so,co,trong,dai\nx,0901234567,-1.50,TRUE,,12345678901234567890",
      ),
      true,
    );
    expect(printJson(tableToJson(t, true, true), "")).toBe(
      '[{"__proto__":"x","sdt":"0901234567","so":-1.50,"co":true,"trong":null,"dai":"12345678901234567890"}]',
    );
    expect(printJson(tableToJson(t, true, false), "")).toContain('"so":"-1.50"');
    expect(
      printJson(tableToJson(toTable(rows("1,a"), false), false, true), ""),
    ).toBe('[[1,"a"]]');
  });
  it("turns JSON into rows with the union of keys (FR-28-T05)", () => {
    expect(
      table('[{"a":1,"b":null},{"c":{"x":[1]},"a":"hai\\n"},{}]'),
    ).toEqual({
      ok: true,
      headers: ["a", "b", "c"],
      rows: [
        ["1", "", ""],
        ["hai\n", "", '{"x":[1]}'],
        ["", "", ""],
      ],
      nested: 1,
    });
    expect(table('{"a":12345678901234567890}')).toMatchObject({
      rows: [["12345678901234567890"]],
    });
    expect(table('[[1,"b"],[2]]')).toMatchObject({
      headers: null,
      rows: [["1", "b"], ["2"]],
    });
    for (const bad of ["[]", "1", "[1,2]", "[{}]", '[{"a":1},[2]]'])
      expect([bad, table(bad).ok]).toEqual([bad, false]);
  });
  it("writes CSV that reads back the same, with an optional formula guard (FR-28-T06)", () => {
    const data = [
      ["a,b", 'c"d', " e "],
      ["x\ny", "", "ế"],
    ];
    for (const d of [",", ";", "\t", "|"])
      expect(rows(writeCsv(data, d, false), d)).toEqual(data);
    expect(rows(writeCsv([["a"], [""], ["b"]], ",", false))).toEqual([
      ["a"],
      [""],
      ["b"],
    ]);
    expect(writeCsv([["=1+1", "@x", "-5", "+84", "-a"]], ",", true)).toBe(
      "'=1+1,'@x,-5,+84,'-a",
    );
    expect(writeCsv([["=1+1"]], ",", false)).toBe("=1+1");
  });
});
