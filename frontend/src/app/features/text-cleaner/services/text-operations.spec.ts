import { TEXT_OPERATIONS, countText } from "./text-operations";
const run = (id: string, text: string) =>
  TEXT_OPERATIONS.find((o) => o.id === id)!.apply(text);
describe("FR-26 text operations", () => {
  it("counts words, characters, lines and paragraphs (FR-26-V01)", () => {
    expect(countText("Xin chào — Việt Nam!\n\nDòng 2: 3,5 e-mail.")).toEqual({
      characters: 39,
      charactersNoSpaces: 32,
      words: 8,
      lines: 3,
      paragraphs: 2,
      bytes: 47,
    });
    expect(countText("")).toEqual({
      characters: 0,
      charactersNoSpaces: 0,
      words: 0,
      lines: 0,
      paragraphs: 0,
      bytes: 0,
    });
    expect(countText("ế".normalize("NFD")).characters).toBe(1);
    expect(countText("👋").characters).toBe(1);
    expect(countText("a\r\nb").lines).toBe(2);
  });
  it("cleans spaces and line breaks (FR-26-V02)", () => {
    expect(run("spaces", "  a \t b\u00a0 c \n\n d\u200b ")).toBe("a b c\n\nd");
    expect(run("empty-lines", "a\n\n  \nb\r\n")).toBe("a\nb");
    expect(
      run("join-paragraph", "Một câu\nbị ngắt.\n \n\nĐoạn hai\n tiếp.\n"),
    ).toBe("Một câu bị ngắt.\n\nĐoạn hai tiếp.");
    expect(run("join-all", "a\n\nb\n c")).toBe("a b c");
  });
  it("removes Vietnamese marks and keeps letter case (FR-26-V03)", () => {
    expect(run("marks", "Đường Nguyễn Huệ, ở đâu? ƯƠ ưỡ")).toBe(
      "Duong Nguyen Hue, o dau? UO uo",
    );
    expect(run("marks", "Thuỷ".normalize("NFD"))).toBe("Thuy");
  });
  it("changes letter case the Vietnamese way (FR-26-V04)", () => {
    expect(run("upper", "đặng thị ổn")).toBe("ĐẶNG THỊ ỔN");
    expect(run("lower", "ĐẶNG THỊ ỔN")).toBe("đặng thị ổn");
    expect(run("title", "nguyễn văn ổn (ánh) 2a")).toBe(
      "Nguyễn Văn Ổn (Ánh) 2a",
    );
    expect(run("title", "nguyễn ổn".normalize("NFD"))).toBe("Nguyễn Ổn");
    expect(
      run(
        "sentence",
        "xin Chào. hôm nay THẾ nào? “tốt” v1.5 ổn!\nđồng ý… được",
      ),
    ).toBe("Xin chào. Hôm nay THẾ nào? “Tốt” v1.5 ổn!\nĐồng ý… Được");
    expect(run("title", "TRẦN VĂN AN")).toBe("Trần Văn An");
    expect(run("sentence", "THÔNG BÁO NGHỈ LỄ\nPhòng IT nghỉ.")).toBe(
      "Thông báo nghỉ lễ\nPhòng IT nghỉ.",
    );
  });
  it("keeps abbreviations, brand names and addresses (FR-26-V07)", () => {
    expect(run("sentence", "ở TP. HCM và API. dùng GitHub nhé")).toBe(
      "Ở TP. HCM và API. Dùng GitHub nhé",
    );
    expect(run("title", "đọc JSON từ www.abc.vn")).toBe(
      "Đọc JSON Từ www.abc.vn",
    );
    expect(run("sentence", "www.abc.vn hỏng. gửi an@abc.vn")).toBe(
      "www.abc.vn hỏng. Gửi an@abc.vn",
    );
  });
  it("stays fast on long runs of spaces, blank lines and punctuation (FR-26-V06)", () => {
    const started = performance.now();
    for (const run of [" ", "\n", ".", "! ", "\n ", "“", "\t\n", "̀"]) {
      const text = run.repeat(200_000 / run.length);
      for (const operation of TEXT_OPERATIONS) operation.apply(text + "x");
      countText(text + "x");
    }
    expect(performance.now() - started).toBeLessThan(15_000);
  });
  it("sorts in Vietnamese order with numbers and removes repeated lines (FR-26-V05)", () => {
    expect(run("sort", "đu đủ\ndừa\nân\nan\năn\nmục 10\nmục 9")).toBe(
      "an\năn\nân\ndừa\nđu đủ\nmục 9\nmục 10",
    );
    expect(run("sort-desc", "a\nc\nb")).toBe("c\nb\na");
    expect(run("dedupe", "b\na\nb\nB\na")).toBe("b\na\nB");
  });
});
