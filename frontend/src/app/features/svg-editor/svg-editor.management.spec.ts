import { SvgEditorManagement } from "./svg-editor.management";
import { SvgIndexedDbRepository } from "../svg-library/storage/svg-indexeddb.repository";
import { SvgSafetyService } from "../svg-library/services/svg-safety.service";
import { SvgRasterService } from "../svg-library/services/svg-raster.service";
import { SourceReadResult } from "../svg-library/storage/svg-storage.tokens";
import { COLLECTION_ID } from "../svg-library/models/svg-library.models";
describe("FR-07 source and revision races", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });
  it("ignores a stale missing source while a newer source opens and undo restores the source checkpoint", async () => {
    vi.spyOn(SvgSafetyService.prototype, "validate").mockImplementation(
      async (file) => ({ blob: file, policyVersion: 1 }),
    );
    vi.spyOn(SvgRasterService.prototype, "create").mockResolvedValue({
      blob: new Blob(["png"], { type: "image/png" }),
      width: 512,
      height: 512,
    });
    vi.stubGlobal("URL", {
      createObjectURL: vi.fn(() => "blob:preview"),
      revokeObjectURL: vi.fn(),
    });
    const file = new Blob([
      '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="10"><path fill="red" d="M0 0h10v10z"/></svg>',
    ]);
    let finish!: (value: SourceReadResult) => void;
    const repo = {
      readSource: vi
        .fn()
        .mockImplementationOnce(
          () =>
            new Promise<SourceReadResult>((resolve) => {
              finish = resolve;
            }),
        )
        .mockResolvedValue({
          status: "found",
          source: {
            itemId: "b",
            metadata: {
              id: "b",
              collectionId: COLLECTION_ID,
              originalName: "b.svg",
              sizeBytes: file.size,
            },
            original: { itemId: "b", blob: file },
          },
        }),
      close: vi.fn(),
    };
    const state = new SvgEditorManagement(
      repo as unknown as SvgIndexedDbRepository,
    );
    const first = state.loadSource("a");
    state.cancelOpening();
    expect(await state.loadSource("b")).toBe(true);
    finish({ status: "missing" });
    expect(await first).toBe(false);
    expect(state.sourceId()).toBe("b");
    expect(state.error()).toBe("");
    expect(state.dirty()).toBe(false);
    const original = state.xml();
    await state.change(() =>
      state.documents.property(
        state.xml(),
        state.selectionKey(),
        "fill",
        "blue",
      ),
    );
    expect(state.dirty()).toBe(true);
    await state.undo();
    expect(state.xml()).toBe(original);
    expect(state.dirty()).toBe(false);
    state.destroy();
    expect(repo.close).toHaveBeenCalledOnce();
  });
});
