import {
  JsonFormatterManagement,
  MAX_JSON_LENGTH,
} from "./json-formatter.management";
describe("FR-18 JSON formatter state", () => {
  it("formats, re-runs when options change and drops the result on edit (FR-18-J06)", () => {
    const state = new JsonFormatterManagement();
    state.edit('{"b":1,"a":[true]}');
    state.setSortKeys(true);
    expect(state.outcome()).toBeNull();
    state.run("format");
    expect(state.outcome()?.text).toBe(
      '{\n  "a": [\n    true\n  ],\n  "b": 1\n}',
    );
    state.setIndent("tab");
    expect(state.outcome()?.text).toBe('{\n\t"a": [\n\t\ttrue\n\t],\n\t"b": 1\n}');
    state.setSortKeys(false);
    state.run("minify");
    expect(state.outcome()?.text).toBe('{"b":1,"a":[true]}');
    state.run("check");
    expect(state.outcome()).toMatchObject({
      text: "",
      summary: "JSON hợp lệ: 2 khóa, 1 phần tử mảng, sâu 2 cấp.",
    });
    state.edit("{");
    expect(state.outcome()).toBeNull();
  });
  it("shows the place of the error and keeps the text (FR-18-J04)", () => {
    const state = new JsonFormatterManagement();
    state.edit('{\n  "a": 1,\n  "b": 2,\n}');
    state.run("format");
    expect(state.message()).toBe(
      "Dòng 3, cột 9: Thừa dấu phẩy trước dấu }.",
    );
    expect(state.error()?.excerpt).toBe('  "b": 2,\n        ^');
    expect(state.input()).toContain('"b": 2');
    state.edit("x");
    state.run("check");
    expect(state.error()?.excerpt).toBe("x\n^");
    state.edit("");
    state.run("check");
    expect(state.message()).toBe("Dòng 1, cột 1: Chưa có nội dung JSON.");
    state.edit(" ".repeat(MAX_JSON_LENGTH + 1));
    state.run("check");
    expect(state.message()).toContain("5.000.000");
  });
  it("lists duplicate keys as a warning, not an error (FR-18-J05)", () => {
    const state = new JsonFormatterManagement();
    state.edit('{"a":1,\n"a":2}');
    state.run("minify");
    expect(state.outcome()).toMatchObject({
      text: '{"a":1,"a":2}',
      duplicates: ["“a” ở dòng 2, cột 1"],
    });
  });
});
