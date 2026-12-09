import { IDBFactory } from "fake-indexeddb";
import { SvgIndexedDbRepository } from "./svg-indexeddb.repository";
import { COLLECTION_ID, PreparedSvgItem } from "../models/svg-library.models";
import { SvgErrorCode } from "../models/svg-library.enums";
import { StorageHooks } from "./svg-storage.tokens";

describe("FR-06 IndexedDB transaction boundary", () => {
  let factory: IDBFactory;
  let hooks: StorageHooks;
  let reads: string[];
  let commits: number;
  let repo: SvgIndexedDbRepository;
  const item = (id: string): PreparedSvgItem => ({
    metadata: {
      id,
      collectionId: COLLECTION_ID,
      originalName: "arrow.svg",
      normalizedName: "arrow.svg",
      sizeBytes: 4,
      createdAt: 1,
      policyVersion: 1,
      thumbnailVersion: 1,
    },
    thumbnail: {
      itemId: id,
      blob: new Blob(["png"], { type: "image/png" }),
      mimeType: "image/png",
      width: 128,
      height: 128,
      version: 1,
    },
    original: { itemId: id, blob: new Blob(["svg!"]) },
  });
  beforeEach(() => {
    factory = new IDBFactory();
    hooks = {};
    reads = [];
    commits = 0;
    repo = new SvgIndexedDbRepository(
      factory,
      "test-svg",
      { read: (store) => reads.push(store), committed: () => commits++ },
      hooks,
    );
  });
  afterEach(() => repo.close());
  it("FR-06-E02 distinguishes missing source from read failures without initializing a collection", async () => {
    expect(await repo.readSource("missing")).toEqual({ status: "missing" });
    expect((await repo.loadSnapshot()).collection).toBeNull();
    hooks.beforeRead = () => {
      throw new Error("read");
    };
    await expect(repo.readSource("missing")).rejects.toMatchObject({
      code: SvgErrorCode.SourceRead,
    });
    delete hooks.beforeRead;
    await repo.ensureDefaultCollection();
    await repo.commitItem(item("a"));
    // jsdom Blobs lose data on fake structured clone; native Chrome verifies real source bytes.
    await expect(repo.readSource("a")).rejects.toMatchObject({
      code: SvgErrorCode.SourceCorrupt,
    });
  });
  it("FR-06-L08 trims names, rejects blank names and cascades removal by ID without original reads", async () => {
    await repo.ensureDefaultCollection();
    await repo.commitItem(item("a"));
    await repo.commitItem(item("b"));
    await expect(
      repo.renameCollection(COLLECTION_ID, "   "),
    ).rejects.toMatchObject({ code: SvgErrorCode.InvalidName });
    expect((await repo.renameCollection(COLLECTION_ID, "  Icons  ")).name).toBe(
      "Icons",
    );
    reads.length = 0;
    await repo.removeItem(COLLECTION_ID, "a");
    expect(reads).not.toContain("originals");
    expect((await repo.loadSnapshot()).metadata.map((row) => row.id)).toEqual([
      "b",
    ]);
    await expect(repo.getThumbnail("a")).rejects.toMatchObject({
      code: SvgErrorCode.Read,
    });
    await expect(repo.readOriginal("a")).rejects.toMatchObject({
      code: SvgErrorCode.Read,
    });
    expect(await repo.readOriginal("b")).toMatchObject({
      itemId: "b",
      blob: expect.anything(),
    });
  });
  it("FR-06-L08 rolls rename and removal back after request success", async () => {
    await repo.ensureDefaultCollection();
    await repo.commitItem(item("a"));
    hooks.afterMutation = (tx) => tx.abort();
    await expect(
      repo.renameCollection(COLLECTION_ID, "Lost"),
    ).rejects.toMatchObject({ code: SvgErrorCode.Aborted });
    await expect(repo.removeItem(COLLECTION_ID, "a")).rejects.toMatchObject({
      code: SvgErrorCode.Aborted,
    });
    expect((await repo.loadSnapshot()).collection?.name).toBe("Bộ SVG của tôi");
    expect((await repo.loadSnapshot()).metadata).toHaveLength(1);
    expect(await repo.getThumbnail("a")).toMatchObject({
      itemId: "a",
      blob: expect.anything(),
    });
    expect(await repo.readOriginal("a")).toMatchObject({
      itemId: "a",
      blob: expect.anything(),
    });
  });
  it("starts empty and creates the default collection only after a successful read", async () => {
    expect(await repo.loadSnapshot()).toEqual({
      collection: null,
      metadata: [],
    });
    await repo.ensureDefaultCollection();
    expect((await repo.loadSnapshot()).collection?.name).toBe("Bộ SVG của tôi");
  });
  it("keeps duplicate names separate and restores metadata without reading either Blob store", async () => {
    await repo.ensureDefaultCollection();
    await repo.commitItem(item("a"));
    await repo.commitItem(item("b"));
    reads.length = 0;
    const snapshot = await repo.loadSnapshot();
    expect(snapshot.metadata.map((value) => value.id)).toEqual(["a", "b"]);
    expect(reads).toEqual(["collections", "itemMetadata"]);
    expect(snapshot.metadata.every((value) => !("blob" in value))).toBe(true);
    expect(commits).toBe(2);
  });
  it("rolls back all stores when aborted after an add request succeeded", async () => {
    await repo.ensureDefaultCollection();
    hooks.afterAdd = (tx) => tx.abort();
    await expect(repo.commitItem(item("aborted"))).rejects.toMatchObject({
      code: SvgErrorCode.Aborted,
    });
    expect(commits).toBe(0);
    expect((await repo.loadSnapshot()).metadata).toEqual([]);
    await expect(repo.getThumbnail("aborted")).rejects.toMatchObject({
      code: SvgErrorCode.Read,
    });
    await expect(repo.readOriginal("aborted")).rejects.toMatchObject({
      code: SvgErrorCode.Read,
    });
  });
  it("never overwrites an existing ID and preserves earlier commits after a later failure", async () => {
    await repo.ensureDefaultCollection();
    await repo.commitItem(item("a"));
    await expect(repo.commitItem(item("a"))).rejects.toMatchObject({
      code: SvgErrorCode.Aborted,
    });
    expect((await repo.loadSnapshot()).metadata).toHaveLength(1);
    expect(commits).toBe(1);
  });
  it("does not turn a read error into an empty snapshot", async () => {
    hooks.beforeRead = () => {
      throw new DOMException("test", "SecurityError");
    };
    await expect(repo.loadSnapshot()).rejects.toMatchObject({
      code: SvgErrorCode.Read,
    });
    delete hooks.beforeRead;
    expect((await repo.loadSnapshot()).collection).toBeNull();
  });
  it("reports storage unavailable rather than silently keeping an unsaved RAM collection", async () => {
    const missing = new SvgIndexedDbRepository(undefined, "unavailable");
    await expect(missing.loadSnapshot()).rejects.toMatchObject({
      code: SvgErrorCode.Unavailable,
    });
  });
  it("concurrent tabs initialize a single default and close on versionchange without deleting data", async () => {
    const second = new SvgIndexedDbRepository(factory, "test-svg");
    const invalidated = vi.fn();
    repo.onInvalidated(invalidated);
    const [a, b] = await Promise.all([
      repo.ensureDefaultCollection(),
      second.ensureDefaultCollection(),
    ]);
    expect(a).toEqual(b);
    await repo.commitItem(item("persisted"));
    second.close();
    await new Promise<void>((resolve, reject) => {
      const upgrade = factory.open("test-svg", 2);
      upgrade.onsuccess = () => {
        upgrade.result.close();
        resolve();
      };
      upgrade.onerror = () => reject(upgrade.error);
    });
    await expect(repo.loadSnapshot()).rejects.toMatchObject({
      code: SvgErrorCode.Blocked,
    });
    expect(invalidated).toHaveBeenCalledExactlyOnceWith(SvgErrorCode.Blocked);
    const rows = await new Promise<unknown[]>((resolve, reject) => {
      const request = factory.open("test-svg", 2);
      request.onsuccess = () => {
        const db = request.result;
        const tx = db.transaction("itemMetadata");
        const get = tx.objectStore("itemMetadata").getAll();
        tx.oncomplete = () => {
          db.close();
          resolve(get.result);
        };
        tx.onabort = () => reject(tx.error);
      };
    });
    expect(rows).toHaveLength(1);
  });
});
