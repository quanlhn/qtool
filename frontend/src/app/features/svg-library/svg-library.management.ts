import { normalizeCatalogText } from "../../core/catalog/catalog-search";
import { computed, signal } from "@angular/core";
import {
  LoadStatus,
  ImportStatus,
  MutationStatus,
  SVG_MESSAGES,
  SvgErrorCode,
  errorCode,
} from "./models/svg-library.enums";
import {
  ImportBatch,
  ImportEntry,
  LibrarySnapshot,
  SvgCollection,
  SvgItemMetadata,
} from "./models/svg-library.models";
import { SvgImportService } from "./services/svg-import.service";

interface SnapshotReader {
  loadSnapshot(): Promise<LibrarySnapshot>;
  ensureDefaultCollection(): Promise<SvgCollection>;
  onInvalidated?(listener: (code: SvgErrorCode) => void): () => void;
  renameCollection(
    collectionId: string,
    draftName: string,
  ): Promise<SvgCollection>;
  removeItem(collectionId: string, itemId: string): Promise<void>;
}

export class SvgLibraryManagement {
  readonly loadStatus = signal(LoadStatus.Loading);
  readonly collection = signal<SvgCollection | null>(null);
  readonly metadata = signal<readonly SvgItemMetadata[]>([]);
  readonly batch = signal<ImportBatch | null>(null);
  readonly busy = signal(false);
  readonly loadError = signal("");
  readonly ready = computed(() => this.loadStatus() === LoadStatus.Ready);
  readonly query = signal("");
  readonly visibleItems = computed(() => {
    const query = normalizeCatalogText(this.query());
    return this.metadata().filter((item) =>
      normalizeCatalogText(item.normalizedName).includes(query),
    );
  });
  readonly viewportItemIds = signal<readonly string[]>([]);
  readonly collectionNameDraft = signal("");
  readonly mutationStatus = signal(MutationStatus.Idle);
  readonly mutationError = signal("");
  readonly nameError = signal("");
  readonly locked = computed(
    () =>
      this.busy() ||
      this.mutationStatus() === MutationStatus.Saving ||
      !this.ready(),
  );
  private failedMutation?:
    { kind: "rename" } | { kind: "remove"; itemId: string };
  private readonly lifetime = new AbortController();
  private batchController?: AbortController;
  private readonly unsubscribe?: () => void;

  constructor(
    private readonly repository: SnapshotReader,
    private readonly importer: SvgImportService,
  ) {
    this.unsubscribe = repository.onInvalidated?.((code) => {
      this.batchController?.abort();
      this.loadStatus.set(LoadStatus.ReadError);
      this.loadError.set(SVG_MESSAGES[code]);
    });
  }

  async load(): Promise<void> {
    this.loadStatus.set(LoadStatus.Loading);
    this.loadError.set("");
    try {
      const snapshot = await this.repository.loadSnapshot();
      const collection =
        snapshot.collection ??
        (await this.repository.ensureDefaultCollection());
      if (this.lifetime.signal.aborted) return;
      this.collection.set(collection);
      this.collectionNameDraft.set(collection.name);
      this.metadata.set(snapshot.metadata);
      this.loadStatus.set(LoadStatus.Ready);
      performance.mark("svg-metadata-ready");
    } catch (error) {
      if (this.lifetime.signal.aborted) return;
      this.loadStatus.set(LoadStatus.ReadError);
      this.loadError.set(SVG_MESSAGES[errorCode(error, SvgErrorCode.Read)]);
    }
  }

  setQuery(value: string): void {
    performance.mark("svg-filter-input");
    this.query.set(value);
  }

  async importFiles(files: readonly File[]): Promise<void> {
    if (!files.length || this.locked() || this.lifetime.signal.aborted) return;
    const id = crypto.randomUUID();
    this.batch.set({
      id,
      entries: files.map((file, index) => ({
        id: id + ":" + index,
        fileName: file.name,
        status: ImportStatus.Queued,
      })),
      total: files.length,
      processed: 0,
      succeeded: 0,
      failed: 0,
    });
    this.busy.set(true);
    this.batchController = new AbortController();
    try {
      await this.importer.run(
        files,
        id,
        {
          entry: (entry) => this.updateEntry(entry),
          saved: (metadata) =>
            this.metadata.update((items) => [...items, metadata]),
        },
        this.batchController.signal,
      );
    } finally {
      this.batchController = undefined;
      this.busy.set(false);
    }
  }

  async renameCollection(): Promise<boolean> {
    if (this.locked() || this.lifetime.signal.aborted) return false;
    this.nameError.set("");
    this.mutationError.set("");
    this.failedMutation = undefined;
    const name = this.collectionNameDraft().trim();
    if (!name) {
      this.nameError.set(SVG_MESSAGES[SvgErrorCode.InvalidName]);
      return false;
    }
    this.mutationStatus.set(MutationStatus.Saving);
    try {
      const collection = await this.repository.renameCollection(
        this.collection()!.id,
        name,
      );
      if (!this.lifetime.signal.aborted) {
        this.collection.set(collection);
        this.collectionNameDraft.set(collection.name);
      }
      this.mutationStatus.set(MutationStatus.Idle);
      return true;
    } catch (error) {
      this.mutationFailed(error, { kind: "rename" });
      return false;
    }
  }

  async removeItem(itemId: string): Promise<boolean> {
    if (
      this.locked() ||
      this.lifetime.signal.aborted ||
      !this.metadata().some((item) => item.id === itemId)
    )
      return false;
    this.mutationError.set("");
    this.failedMutation = undefined;
    this.mutationStatus.set(MutationStatus.Saving);
    try {
      await this.repository.removeItem(this.collection()!.id, itemId);
      if (!this.lifetime.signal.aborted)
        this.metadata.update((items) =>
          items.filter((item) => item.id !== itemId),
        );
      this.mutationStatus.set(MutationStatus.Idle);
      return true;
    } catch (error) {
      this.mutationFailed(error, { kind: "remove", itemId });
      return false;
    }
  }

  async retryMutation(): Promise<boolean> {
    const failed = this.failedMutation;
    return failed?.kind === "remove"
      ? this.removeItem(failed.itemId)
      : failed?.kind === "rename"
        ? this.renameCollection()
        : false;
  }

  private mutationFailed(
    error: unknown,
    failed: NonNullable<SvgLibraryManagement["failedMutation"]>,
  ): void {
    this.failedMutation = failed;
    this.mutationError.set(
      SVG_MESSAGES[errorCode(error, SvgErrorCode.Aborted)],
    );
    this.mutationStatus.set(MutationStatus.Error);
  }

  private updateEntry(entry: ImportEntry): void {
    this.batch.update((batch) => {
      if (!batch) return batch;
      const entries = batch.entries.map((value) =>
        value.id === entry.id ? entry : value,
      );
      const succeeded = entries.filter(
        (value) => value.status === ImportStatus.Saved,
      ).length;
      const failed = entries.filter(
        (value) => value.status === ImportStatus.Failed,
      ).length;
      return {
        ...batch,
        entries,
        succeeded,
        failed,
        processed: succeeded + failed,
      };
    });
  }

  destroy(): void {
    this.lifetime.abort();
    this.batchController?.abort();
    this.unsubscribe?.();
  }
}
