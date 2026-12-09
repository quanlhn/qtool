import { TestBed } from "@angular/core/testing";
import { ApiError } from "../../core/api/api-client.service";
import { NoteEditorManagement, NotesListManagement } from "./notes.management";
import { Note, NotesService } from "./notes.service";

const note = (version: number, content: string): Note => ({
  id: "n1",
  title: "Họp",
  content,
  version,
  updatedAt: "2026-12-08T09:00:00Z",
});

describe("FR-03 notes management", () => {
  let service: { [K in keyof NotesService]: ReturnType<typeof vi.fn> };
  beforeEach(() => {
    service = {
      list: vi.fn(),
      get: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    };
    TestBed.configureTestingModule({
      providers: [
        NoteEditorManagement,
        NotesListManagement,
        { provide: NotesService, useValue: service },
      ],
    });
  });

  it("G04: a stale save keeps the draft, shows the server copy, and overwrite uses the shown version", async () => {
    const editor = TestBed.inject(NoteEditorManagement);
    service.get.mockResolvedValue(note(0, "gốc"));
    await editor.open("n1");
    editor.content.set("tab 2");
    expect(editor.dirty()).toBe(true);
    service.update.mockRejectedValueOnce(
      new ApiError("conflict", 409, "VERSION_CONFLICT", "x", [], {
        current: note(1, "tab 1"),
      }),
    );
    expect(await editor.save()).toBeNull();
    expect(editor.saveStatus()).toBe("conflict");
    expect(editor.content()).toBe("tab 2");
    expect(editor.conflict()?.content).toBe("tab 1");
    service.update.mockResolvedValueOnce(note(2, "tab 2"));
    await editor.overwrite();
    expect(service.update).toHaveBeenLastCalledWith(
      "n1",
      { title: "Họp", content: "tab 2" },
      1,
    );
    expect(editor.dirty()).toBe(false);
    expect(editor.conflict()).toBeNull();
  });

  it("G04: copying the server version replaces the draft", async () => {
    const editor = TestBed.inject(NoteEditorManagement);
    service.get.mockResolvedValue(note(0, "gốc"));
    await editor.open("n1");
    editor.content.set("nháp");
    service.update.mockRejectedValueOnce(
      new ApiError("conflict", 409, "VERSION_CONFLICT", "x", [], {
        current: note(3, "máy chủ"),
      }),
    );
    await editor.save();
    editor.useServerCopy();
    expect(editor.content()).toBe("máy chủ");
    expect(editor.base()?.version).toBe(3);
    expect(editor.dirty()).toBe(false);
  });

  it("G01/G05: validates the title, keeps the draft on network failure and session loss", async () => {
    const editor = TestBed.inject(NoteEditorManagement);
    editor.content.set("nội dung");
    expect(await editor.save()).toBeNull();
    expect(editor.titleError()).toBe("Nhập tiêu đề.");
    editor.title.set("Mới");
    service.create.mockRejectedValueOnce(
      new ApiError("network", 0, "NETWORK", "Không kết nối được máy chủ."),
    );
    await editor.save();
    expect(editor.error()).toContain("Không kết nối");
    expect(editor.content()).toBe("nội dung");
    service.create.mockRejectedValueOnce(
      new ApiError("unauthorized", 401, "UNAUTHENTICATED", "x"),
    );
    await editor.save();
    expect(editor.error()).toContain("Phiên đăng nhập đã hết hạn");
    expect(editor.dirty()).toBe(true);
    service.create.mockResolvedValueOnce({
      ...note(0, "nội dung"),
      title: "Mới",
    });
    expect((await editor.save())?.id).toBe("n1");
    expect(editor.dirty()).toBe(false);
  });

  it("G06: delete only clears after the server confirms", async () => {
    const editor = TestBed.inject(NoteEditorManagement);
    service.get.mockResolvedValue(note(0, "x"));
    await editor.open("n1");
    service.delete.mockRejectedValueOnce(
      new ApiError("server", 500, "INTERNAL_ERROR", "Máy chủ đang gặp lỗi."),
    );
    expect(await editor.remove()).toBe(false);
    expect(editor.base()).not.toBeNull();
    service.delete.mockResolvedValueOnce(undefined);
    expect(await editor.remove()).toBe(true);
  });

  it("G03: list search goes to the server with the trimmed query and ignores stale responses", async () => {
    const list = TestBed.inject(NotesListManagement);
    let resolveFirst!: (v: unknown) => void;
    service.list
      .mockReturnValueOnce(new Promise((r) => (resolveFirst = r)))
      .mockResolvedValueOnce([{ id: "2", title: "Họp", updatedAt: "" }]);
    const first = list.load();
    list.query.set("  hop ");
    await list.load();
    resolveFirst([{ id: "1", title: "cũ", updatedAt: "" }]);
    await first;
    expect(service.list).toHaveBeenLastCalledWith("hop");
    expect(list.items().map((n) => n.id)).toEqual(["2"]);
    list.destroy();
  });
});
