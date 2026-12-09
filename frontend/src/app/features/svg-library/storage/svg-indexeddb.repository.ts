import {
  COLLECTION_ID,
  LibrarySnapshot,
  PreparedSvgItem,
  SvgCollection,
  SvgItemMetadata,
  SvgOriginal,
  SvgThumbnail,
} from "../models/svg-library.models";
import { SvgErrorCode, SvgLibraryError } from "../models/svg-library.enums";
import {
  SourceReadResult,
  StorageDiagnostics,
  StorageHooks,
  SvgLibraryIndexRepository,
  SvgOriginalReader,
  SvgStoreName,
} from "./svg-storage.tokens";

const STORES: SvgStoreName[] = [
  "collections",
  "itemMetadata",
  "thumbnails",
  "originals",
];
const NO_DIAGNOSTICS: StorageDiagnostics = {
  read: () => undefined,
  committed: () => undefined,
};

/** FR-06: all mutations resolve at transaction completion, never at request success. */
export class SvgIndexedDbRepository
  implements SvgLibraryIndexRepository, SvgOriginalReader
{
  private db?: IDBDatabase;
  private opening?: Promise<IDBDatabase>;
  private invalidated = false;
  private readonly listeners = new Set<(code: SvgErrorCode) => void>();

  constructor(
    private readonly factory: IDBFactory | undefined,
    private readonly name: string,
    private readonly diagnostics: StorageDiagnostics = NO_DIAGNOSTICS,
    private readonly hooks: StorageHooks = {},
  ) {}

  close(): void {
    this.db?.close();
    this.db = undefined;
    this.opening = undefined;
  }
  onInvalidated(listener: (code: SvgErrorCode) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private async open(): Promise<IDBDatabase> {
    if (this.invalidated) throw new SvgLibraryError(SvgErrorCode.Blocked);
    if (this.db) return this.db;
    if (!this.factory) throw new SvgLibraryError(SvgErrorCode.Unavailable);
    if (!this.opening) {
      this.opening = new Promise<IDBDatabase>((resolve, reject) => {
        let settled = false;
        let request: IDBOpenDBRequest;
        try {
          request = this.factory!.open(this.name, 1);
        } catch {
          reject(new SvgLibraryError(SvgErrorCode.Unavailable));
          return;
        }
        request.onupgradeneeded = () => {
          const db = request.result;
          db.createObjectStore("collections", { keyPath: "id" });
          const metadata = db.createObjectStore("itemMetadata", {
            keyPath: "id",
          });
          metadata.createIndex("byCollectionId", "collectionId", {
            unique: false,
          });
          db.createObjectStore("thumbnails", { keyPath: "itemId" });
          db.createObjectStore("originals", { keyPath: "itemId" });
        };
        request.onblocked = () => {
          settled = true;
          reject(new SvgLibraryError(SvgErrorCode.Blocked));
        };
        request.onerror = () => {
          settled = true;
          reject(
            new SvgLibraryError(
              request.error?.name === "VersionError"
                ? SvgErrorCode.Blocked
                : SvgErrorCode.Unavailable,
            ),
          );
        };
        request.onsuccess = () => {
          if (settled) {
            request.result.close();
            return;
          }
          this.db = request.result;
          this.db.onversionchange = () => {
            this.invalidated = true;
            this.close();
            this.hooks.invalidated?.(SvgErrorCode.Blocked);
            for (const listener of this.listeners)
              listener(SvgErrorCode.Blocked);
          };
          resolve(this.db);
        };
      });
    }
    try {
      return await this.opening;
    } catch (error) {
      this.opening = undefined;
      throw error;
    }
  }

  private failure(error: unknown, fallback: SvgErrorCode): SvgLibraryError {
    if (error instanceof SvgLibraryError) return error;
    return new SvgLibraryError(
      error instanceof DOMException && error.name === "QuotaExceededError"
        ? SvgErrorCode.Quota
        : fallback,
    );
  }

  private async transaction<T>(
    stores: SvgStoreName[],
    mode: IDBTransactionMode,
    enqueue: (tx: IDBTransaction, set: (result: T) => void) => void,
  ): Promise<T> {
    const fallback =
      mode === "readonly" ? SvgErrorCode.Read : SvgErrorCode.Aborted;
    const db = await this.open();
    try {
      if (mode === "readonly") this.hooks.beforeRead?.();
      else this.hooks.beforeWrite?.();
      return await new Promise<T>((resolve, reject) => {
        const tx = db.transaction(stores, mode);
        let result: T;
        let reason: unknown;
        tx.oncomplete = () => resolve(result);
        tx.onerror = () => {
          reason ??= tx.error;
        };
        tx.onabort = () => reject(this.failure(reason ?? tx.error, fallback));
        try {
          enqueue(tx, (value) => {
            result = value;
          });
        } catch (error) {
          reason = error;
          tx.abort();
        }
      });
    } catch (error) {
      throw this.failure(error, fallback);
    }
  }

  async loadSnapshot(): Promise<LibrarySnapshot> {
    return this.transaction(
      ["collections", "itemMetadata"],
      "readonly",
      (tx, set) => {
        const collection = tx.objectStore("collections").get(COLLECTION_ID);
        const metadata = tx
          .objectStore("itemMetadata")
          .index("byCollectionId")
          .getAll(COLLECTION_ID);
        metadata.onsuccess = () => {
          const items = metadata.result as SvgItemMetadata[];
          this.diagnostics.read("collections", collection.result ? 1 : 0);
          this.diagnostics.read("itemMetadata", items.length);
          set({
            collection:
              (collection.result as SvgCollection | undefined) ?? null,
            metadata: items.sort(
              (a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id),
            ),
          });
        };
      },
    );
  }

  async ensureDefaultCollection(): Promise<SvgCollection> {
    const snapshot = await this.loadSnapshot();
    if (snapshot.collection) return snapshot.collection;
    if (snapshot.metadata.length) throw new SvgLibraryError(SvgErrorCode.Read);
    return this.transaction(["collections"], "readwrite", (tx, set) => {
      const store = tx.objectStore("collections");
      const request = store.get(COLLECTION_ID);
      request.onsuccess = () => {
        if (request.result) {
          set(request.result as SvgCollection);
          return;
        }
        const collection: SvgCollection = {
          id: COLLECTION_ID,
          name: "Bộ SVG của tôi",
          updatedAt: Date.now(),
        };
        store.add(collection);
        set(collection);
      };
    });
  }

  async commitItem(item: PreparedSvgItem): Promise<SvgItemMetadata> {
    const { metadata, thumbnail, original } = item;
    if (
      !metadata.id ||
      metadata.collectionId !== COLLECTION_ID ||
      metadata.normalizedName !== metadata.originalName.toLowerCase() ||
      metadata.sizeBytes <= 0 ||
      metadata.sizeBytes !== original.blob.size ||
      !Number.isInteger(metadata.sizeBytes) ||
      !Number.isFinite(metadata.createdAt) ||
      metadata.createdAt < 0 ||
      metadata.policyVersion !== 1 ||
      metadata.thumbnailVersion !== 1 ||
      thumbnail.itemId !== metadata.id ||
      original.itemId !== metadata.id ||
      thumbnail.blob.type !== "image/png" ||
      thumbnail.blob.size === 0 ||
      thumbnail.mimeType !== "image/png" ||
      thumbnail.width !== 128 ||
      thumbnail.height !== 128 ||
      thumbnail.version !== 1
    ) {
      throw new SvgLibraryError(SvgErrorCode.Aborted);
    }
    const result = await this.transaction<SvgItemMetadata>(
      STORES,
      "readwrite",
      (tx, set) => {
        const add = tx.objectStore("itemMetadata").add(metadata);
        tx.objectStore("thumbnails").add(thumbnail);
        tx.objectStore("originals").add(original);
        const collection = tx.objectStore("collections").get(COLLECTION_ID);
        collection.onsuccess = () => {
          if (!collection.result) {
            tx.abort();
            return;
          }
          tx.objectStore("collections").put({
            ...(collection.result as SvgCollection),
            updatedAt: Date.now(),
          });
        };
        add.onsuccess = () => {
          try {
            this.hooks.afterAdd?.(tx);
          } catch {
            tx.abort();
          }
        };
        set(metadata);
      },
    );
    this.diagnostics.committed();
    return result;
  }

  async renameCollection(
    collectionId: string,
    draftName: string,
  ): Promise<SvgCollection> {
    const name = draftName.trim();
    if (!name) throw new SvgLibraryError(SvgErrorCode.InvalidName);
    if (collectionId !== COLLECTION_ID)
      throw new SvgLibraryError(SvgErrorCode.Aborted);
    return this.transaction(["collections"], "readwrite", (tx, set) => {
      const store = tx.objectStore("collections");
      const request = store.get(collectionId);
      request.onsuccess = () => {
        if (!request.result) {
          tx.abort();
          return;
        }
        const collection: SvgCollection = {
          ...(request.result as SvgCollection),
          name,
          updatedAt: Date.now(),
        };
        const write = store.put(collection);
        write.onsuccess = () => {
          try {
            this.hooks.afterMutation?.(tx);
          } catch {
            tx.abort();
          }
        };
        set(collection);
      };
    });
  }

  async removeItem(collectionId: string, itemId: string): Promise<void> {
    if (collectionId !== COLLECTION_ID)
      throw new SvgLibraryError(SvgErrorCode.Aborted);
    return this.transaction(STORES, "readwrite", (tx, set) => {
      const request = tx.objectStore("itemMetadata").get(itemId);
      request.onsuccess = () => {
        const metadata = request.result as SvgItemMetadata | undefined;
        if (!metadata || metadata.collectionId !== collectionId) {
          tx.abort();
          return;
        }
        tx.objectStore("itemMetadata").delete(itemId);
        tx.objectStore("thumbnails").delete(itemId);
        tx.objectStore("originals").delete(itemId);
        const collections = tx.objectStore("collections");
        const collection = collections.get(collectionId);
        collection.onsuccess = () => {
          if (!collection.result) {
            tx.abort();
            return;
          }
          const write = collections.put({
            ...(collection.result as SvgCollection),
            updatedAt: Date.now(),
          });
          write.onsuccess = () => {
            try {
              this.hooks.afterMutation?.(tx);
            } catch {
              tx.abort();
            }
          };
        };
        set(undefined);
      };
    });
  }

  async getThumbnail(itemId: string): Promise<SvgThumbnail> {
    return this.transaction(["thumbnails"], "readonly", (tx, set) => {
      const request = tx.objectStore("thumbnails").get(itemId);
      request.onsuccess = () => {
        this.diagnostics.read("thumbnails", request.result ? 1 : 0);
        const value = request.result as SvgThumbnail | undefined;
        if (!value) {
          tx.abort();
          return;
        }
        set(value);
      };
    });
  }

  async readOriginal(itemId: string): Promise<SvgOriginal> {
    return this.transaction(["originals"], "readonly", (tx, set) => {
      const request = tx.objectStore("originals").get(itemId);
      request.onsuccess = () => {
        this.diagnostics.read("originals", request.result ? 1 : 0);
        if (!request.result) {
          tx.abort();
          return;
        }
        set(request.result as SvgOriginal);
      };
    });
  }

  async readSource(itemId: string): Promise<SourceReadResult> {
    let corrupt = false;
    try {
      return await this.transaction<SourceReadResult>(
        ["itemMetadata", "originals"],
        "readonly",
        (tx, set) => {
          const meta = tx.objectStore("itemMetadata").get(itemId),
            original = tx.objectStore("originals").get(itemId);
          original.onsuccess = () => {
            const metadata = meta.result as SvgItemMetadata | undefined,
              value = original.result as SvgOriginal | undefined;
            this.diagnostics.read("itemMetadata", metadata ? 1 : 0);
            this.diagnostics.read("originals", value ? 1 : 0);
            if (!metadata && !value) {
              set({ status: "missing" });
              return;
            }
            if (
              !metadata ||
              !value ||
              metadata.id !== itemId ||
              value.itemId !== itemId ||
              metadata.collectionId !== COLLECTION_ID ||
              typeof metadata.originalName !== "string" ||
              !(value.blob instanceof Blob) ||
              !Number.isInteger(metadata.sizeBytes) ||
              metadata.sizeBytes <= 0 ||
              metadata.sizeBytes !== value.blob.size
            ) {
              corrupt = true;
              tx.abort();
              return;
            }
            set({
              status: "found",
              source: { itemId, metadata, original: value },
            });
          };
        },
      );
    } catch (error) {
      if (corrupt) throw new SvgLibraryError(SvgErrorCode.SourceCorrupt);
      if (
        error instanceof SvgLibraryError &&
        [SvgErrorCode.Blocked, SvgErrorCode.Unavailable].includes(error.code)
      )
        throw error;
      throw new SvgLibraryError(SvgErrorCode.SourceRead);
    }
  }
}
