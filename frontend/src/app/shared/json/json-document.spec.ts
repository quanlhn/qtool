import {
  JsonNode,
  locate,
  parseJson,
  printJson,
  summarizeJson,
} from "./json-document";
const root = (text: string): JsonNode => {
  const r = parseJson(text);
  if (!r.ok) throw new Error(r.error.message);
  return r.root;
};
const error = (text: string) => {
  const r = parseJson(text);
  if (r.ok) throw new Error("expected an error for " + text);
  return r.error;
};
describe("FR-18 JSON document", () => {
  it("formats, minifies and keeps number text, escapes and key order (FR-18-J01/J02)", () => {
    const text =
      '{"b":12345678901234567890,"a":[1.0,-0,2e+3,{"c":"\\u0041 é"}],"e":{},"f":[]}';
    expect(printJson(root(text), "")).toBe(text);
    expect(printJson(root(text), "  ")).toBe(
      [
        "{",
        '  "b": 12345678901234567890,',
        '  "a": [',
        "    1.0,",
        "    -0,",
        "    2e+3,",
        "    {",
        '      "c": "\\u0041 é"',
        "    }",
        "  ],",
        '  "e": {},',
        '  "f": []',
        "}",
      ].join("\n"),
    );
    expect(printJson(root("[1,2]"), "\t")).toBe("[\n\t1,\n\t2\n]");
    expect(printJson(root(" \uFEFF ".trim() + '"x"'), "")).toBe('"x"');
  });
  it("sorts keys at every level but never array items (FR-18-J03)", () => {
    expect(
      printJson(root('{"b":{"z":1,"a":2},"a":[3,1,2],"B":0}'), "", true),
    ).toBe('{"B":0,"a":[3,1,2],"b":{"a":2,"z":1}}');
  });
  it("matches JSON.parse on what is valid and what is not", () => {
    const samples = [
      "1", "-1.5e-7", '""', "[[]]", " [ 1 , 2 ] ", '{"a":{"a":null}}', "true",
      '"\\ud83d\\ude00"', '"\u2028"', "01", "1.", ".5", "+1", "NaN", "-", "[1,]",
      '{"a":1,}', "{a:1}", "{'a':1}", '{"a" 1}', "[1 2]", '"a', '"\\x"', '"\t"',
      "", "[", "{", '{"a":', "1 2", "tru", "True", "/*x*/1", "[1]]", "1e", "0x1",
      "\u00a01", '{"a":1 "b":2}', "nullx", "-01", "[,1]", '{,"a":1}', '"\\u12"',
    ];
    for (const s of samples) {
      let expected: unknown,
        valid = true;
      try {
        expected = JSON.parse(s);
      } catch {
        valid = false;
      }
      const r = parseJson(s);
      expect([s, r.ok]).toEqual([s, valid]);
      if (r.ok) expect(JSON.parse(printJson(r.root, "  "))).toEqual(expected);
    }
  });
  it("points at the line and column of the first error (FR-18-J04)", () => {
    expect(error('{\n  "a": 1,\n  "b": 2,\n}')).toMatchObject({
      line: 3,
      column: 9,
      message: "Thừa dấu phẩy trước dấu }.",
    });
    expect(error('{"a": 1\n "b": 2}')).toMatchObject({ line: 2, column: 2 });
    expect(error('{"a": 1\r\n "b": 2}')).toMatchObject({ line: 2, column: 2 });
    expect(error('{"a": \'x\'}').message).toContain("nháy kép");
    expect(error('[1,\n[2').message).toContain("mở ở dòng 2, cột 1");
    expect(error("[1]\u00a0").message).toContain("U+00A0");
    expect(error("[007]").message).toContain("số 0 ở đầu");
    expect(error("[" .repeat(600)).message).toContain("500 cấp");
    expect(locate("a\rb\r\nc", 5)).toEqual({ line: 3, column: 1 });
  });
  it("counts keys and reports duplicate keys with their place (FR-18-J05)", () => {
    const text = '{"a":1,"b":{"a":2},"a":[1,2]}';
    const s = summarizeJson(root(text));
    expect(s).toMatchObject({ keys: 4, items: 2, depth: 2 });
    expect(s.duplicates).toEqual([{ key: "a", offset: 19 }]);
    expect(printJson(root(text), "")).toBe(text);
  });
});
