import { SvgLibraryManagement } from "./svg-library.management";
import { SvgImportService } from "./services/svg-import.service";
import {
  SvgErrorCode,
  SvgLibraryError,
  LoadStatus,
} from "./models/svg-library.enums";
import { COLLECTION_ID, SvgItemMetadata } from "./models/svg-library.models";

describe("FR-06 metadata state", () => {
  const collection = {
    id: COLLECTION_ID,
    name: "Bộ SVG của tôi",
    updatedAt: 1,
  };
  const make = (id: string, name: string): SvgItemMetadata => ({
    id,
    collectionId: COLLECTION_ID,
    originalName: name,
    normalizedName: name.toLowerCase(),
    sizeBytes: 5,
    createdAt: 1,
    policyVersion: 1,
    thumbnailVersion: 1,
  });
  const setup = () => {
    const repo = {
      loadSnapshot: vi.fn(async () => ({
        collection,
        metadata: [
          make("a", "arrow.svg"),
          make("b", "arrow.svg"),
          make("c", "other.svg"),
        ],
      })),
      ensureDefaultCollection: vi.fn(async () => collection),
      renameCollection: vi.fn(async (_id: string, name: string) => ({
        ...collection,
        name: name.trim(),
      })),
      removeItem: vi.fn(async (): Promise<void> => undefined),
    };
    const importer = new SvgImportService(
      { validate: vi.fn() },
      { create: vi.fn() },
      { commitItem: vi.fn() },
    );
    return { repo, state: new SvgLibraryManagement(repo, importer) };
  };
  it("FR-06-L08 keeps draft, query and cards until mutation completes and permits retry", async () => {
    const { repo, state } = setup();
    await state.load();
    state.query.set("ARROW");
    state.collectionNameDraft.set(" New name ");
    repo.renameCollection.mockRejectedValueOnce(
      new SvgLibraryError(SvgErrorCode.Aborted),
    );
    await state.renameCollection();
    expect(state.collection()?.name).toBe(collection.name);
    expect(state.collectionNameDraft()).toBe(" New name ");
    expect(state.mutationError()).toBeTruthy();
    await state.retryMutation();
    expect(state.collection()?.name).toBe("New name");
    let finish!: () => void;
    repo.removeItem.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    const pending = state.removeItem("a");
    expect(state.metadata()).toHaveLength(3);
    await state.removeItem("b");
    expect(repo.removeItem).toHaveBeenCalledOnce();
    finish();
    expect(await pending).toBe(true);
    expect(state.visibleItems().map((item) => item.id)).toEqual(["b"]);
    repo.removeItem.mockRejectedValueOnce(
      new SvgLibraryError(SvgErrorCode.Aborted),
    );
    expect(await state.removeItem("b")).toBe(false);
    expect(state.visibleItems()).toHaveLength(1);
    await state.retryMutation();
    expect(state.visibleItems()).toHaveLength(0);
    expect(state.query()).toBe("ARROW");
    state.busy.set(true);
    await state.renameCollection();
    expect(await state.removeItem("c")).toBe(false);
    expect(repo.renameCollection).toHaveBeenCalledTimes(2);
    state.destroy();
  });
  it("restores metadata and keeps a read error distinct from an empty collection", async () => {
    const { repo, state } = setup();
    repo.loadSnapshot.mockRejectedValueOnce(
      new SvgLibraryError(SvgErrorCode.Read),
    );
    await state.load();
    expect(state.loadStatus()).toBe(LoadStatus.ReadError);
    expect(repo.ensureDefaultCollection).not.toHaveBeenCalled();
    await state.load();
    expect(state.loadStatus()).toBe(LoadStatus.Ready);
    expect(state.metadata()).toHaveLength(3);
    state.destroy();
  });
  it("does not start an import while load failed and serializes batches while reporting committed progress", async () => {
    const { repo, state } = setup();
    repo.loadSnapshot.mockRejectedValueOnce(
      new SvgLibraryError(SvgErrorCode.Read),
    );
    await state.load();
    await state.importFiles([new File(["x"], "x.svg")]);
    expect(state.batch()).toBeNull();
    await state.load();
    await state.importFiles([]);
    expect(state.batch()).toBeNull();
    state.destroy();
    await state.importFiles([new File(["x"], "x.svg")]);
    expect(state.batch()).toBeNull();
  });
  it("filters all 500 restored metadata records literally before any thumbnail is requested", async () => {
    const { repo, state } = setup();
    const metadata = Array.from({ length: 500 }, (_, index) =>
      make(
        "id-" + index,
        index === 37 || index === 463 ? "arrow.svg" : "icon-" + index + ".svg",
      ),
    );
    repo.loadSnapshot.mockResolvedValue({ collection, metadata });
    await state.load();
    expect(state.visibleItems()).toHaveLength(500);
    state.query.set("ARROW");
    expect(state.visibleItems().map((item) => item.id)).toEqual([
      "id-37",
      "id-463",
    ]);
    state.query.set("[");
    expect(state.visibleItems()).toHaveLength(0);
    expect(state.metadata()).toHaveLength(500);
    state.query.set("");
    expect(state.visibleItems()).toHaveLength(500);
    state.destroy();
  });
  it("locks a running batch and publishes only committed items and final per-file counts", async () => {
    let finish!: () => void;
    const pending = new Promise<void>((resolve) => {
      finish = resolve;
    });
    const commitItem = vi.fn(
      async (item: import("./models/svg-library.models").PreparedSvgItem) => {
        await pending;
        return item.metadata;
      },
    );
    const importer = new SvgImportService(
      { validate: async (file) => ({ blob: file, policyVersion: 1 }) },
      {
        create: async (_svg, id) => ({
          itemId: id,
          blob: new Blob(["png"], { type: "image/png" }),
          mimeType: "image/png",
          width: 128,
          height: 128,
          version: 1,
        }),
      },
      { commitItem },
    );
    const state = new SvgLibraryManagement(
      {
        loadSnapshot: async () => ({ collection, metadata: [] }),
        ensureDefaultCollection: async () => collection,
        renameCollection: async () => collection,
        removeItem: async () => undefined,
      },
      importer,
    );
    await state.load();
    const running = state.importFiles([
      new File(["a"], "arrow.svg"),
      new File(["b"], "arrow.svg"),
    ]);
    await vi.waitFor(() => expect(commitItem).toHaveBeenCalledOnce());
    const batchId = state.batch()!.id;
    await state.importFiles([new File(["c"], "ignored.svg")]);
    expect(state.batch()!.id).toBe(batchId);
    expect(state.metadata()).toHaveLength(0);
    expect(state.batch()!.processed).toBe(0);
    finish();
    await running;
    expect(state.batch()).toMatchObject({
      total: 2,
      processed: 2,
      succeeded: 2,
      failed: 0,
    });
    expect(new Set(state.metadata().map((item) => item.id)).size).toBe(2);
    expect(state.busy()).toBe(false);
    state.destroy();
  });
});
