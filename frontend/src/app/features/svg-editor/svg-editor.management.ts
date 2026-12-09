import { computed, signal } from "@angular/core";
import { SvgSafetyService } from "../svg-library/services/svg-safety.service";
import { SvgRasterService } from "../svg-library/services/svg-raster.service";
import { SvgThumbnailService } from "../svg-library/services/svg-thumbnail.service";
import { SvgIndexedDbRepository } from "../svg-library/storage/svg-indexeddb.repository";
import { COLLECTION_ID } from "../svg-library/models/svg-library.models";
import {
  errorCode,
  SvgErrorCode,
  SVG_MESSAGES,
} from "../svg-library/models/svg-library.enums";
import { SvgDocumentService } from "./services/svg-document.service";
interface Snapshot {
  readonly xml: string;
  readonly stateId: string;
  readonly selectionKey: string;
  readonly lock: boolean;
}
export class SvgEditorManagement {
  readonly documentId = signal("");
  readonly xml = signal("");
  readonly name = signal("");
  readonly originalBytes = signal<Blob | null>(null);
  readonly sourceId = signal<string | null>(null);
  readonly selectionKey = signal("");
  readonly lock = signal(true);
  readonly previewUrl = signal("");
  readonly busy = signal(false);
  readonly error = signal("");
  readonly message = signal("");
  readonly fieldError = signal("");
  readonly opening = signal(false);
  readonly currentStateId = signal("");
  readonly initialStateId = signal("");
  readonly savedStateId = signal("");
  readonly exportedStateId = signal("");
  readonly undoStack = signal<readonly Snapshot[]>([]);
  readonly revision = signal(0);
  readonly dirty = computed(
    () =>
      !!this.xml() &&
      ![
        this.initialStateId(),
        this.savedStateId(),
        this.exportedStateId(),
      ].includes(this.currentStateId()),
  );
  readonly elements = computed(() =>
    this.xml() ? this.documents.elements(this.xml()) : [],
  );
  readonly selected = computed(() =>
    this.elements().find((e) => e.key === this.selectionKey()),
  );
  readonly selectedProperties = computed(() => ({
    fill: this.xml()
      ? this.documents.describe(this.xml(), this.selectionKey(), "fill")
      : "",
    stroke: this.xml()
      ? this.documents.describe(this.xml(), this.selectionKey(), "stroke")
      : "",
    strokeWidth: this.xml()
      ? this.documents.describe(this.xml(), this.selectionKey(), "stroke-width")
      : "",
  }));
  readonly dimensions = computed(() =>
    this.xml()
      ? this.documents.dimensions(this.xml())
      : { width: null, height: null, editable: false },
  );
  private generation = 0;
  private controller = new AbortController();
  private disposed = false;
  readonly documents = new SvgDocumentService();
  private readonly safety = new SvgSafetyService();
  constructor(private readonly repository: SvgIndexedDbRepository) {}
  private describe(error: unknown): string {
    return SVG_MESSAGES[errorCode(error, SvgErrorCode.Preview)];
  }
  private async read(blob: Blob): Promise<string> {
    const bytes = await new Promise<ArrayBuffer>((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result as ArrayBuffer);
      r.onerror = () => reject();
      r.readAsArrayBuffer(blob);
    });
    const b = new Uint8Array(bytes);
    return new TextDecoder(
      b[0] === 255 && b[1] === 254
        ? "utf-16le"
        : b[0] === 254 && b[1] === 255
          ? "utf-16be"
          : "utf-8",
      { fatal: true },
    ).decode(bytes);
  }
  private async preview(xml: string): Promise<string> {
    const file = new File([xml], "preview.svg", { type: "image/svg+xml" });
    const accepted = await this.safety.validate(file);
    const png = await new SvgRasterService().create(
      accepted,
      512,
      this.controller.signal,
    );
    return URL.createObjectURL(png.blob);
  }
  async loadSource(id: string): Promise<boolean> {
    if (this.busy() || this.disposed) return false;
    this.busy.set(true);
    this.opening.set(true);
    this.error.set("");
    const generation = ++this.generation;
    try {
      const result = await this.repository.readSource(id);
      if (this.disposed || generation !== this.generation) return false;
      if (result.status === "missing") {
        this.error.set(
          "SVG nguồn không còn trên trình duyệt này. Quay lại thư viện hoặc chọn tệp.",
        );
        return false;
      }
      return await this.openBlob(
        result.source.original.blob,
        result.source.metadata.originalName,
        id,
        generation,
      );
    } catch (error) {
      if (generation === this.generation && !this.disposed)
        this.error.set(this.describe(error));
      return false;
    } finally {
      if (generation === this.generation) {
        this.busy.set(false);
        this.opening.set(false);
      }
    }
  }
  async openFile(file: File): Promise<boolean> {
    if (this.busy() || this.disposed) return false;
    this.busy.set(true);
    this.opening.set(true);
    this.error.set("");
    const generation = ++this.generation;
    try {
      return await this.openBlob(file, file.name, null, generation);
    } catch (error) {
      if (generation === this.generation && !this.disposed)
        this.error.set(this.describe(error));
      return false;
    } finally {
      if (generation === this.generation) {
        this.busy.set(false);
        this.opening.set(false);
      }
    }
  }
  private async openBlob(
    blob: Blob,
    name: string,
    id: string | null,
    generation: number,
  ): Promise<boolean> {
    await this.safety.validate(
      new File([blob], name, { type: "image/svg+xml" }),
    );
    const xml = this.documents.serialize(
        this.documents.parse(await this.read(blob)),
      ),
      url = await this.preview(xml);
    if (this.disposed || generation !== this.generation) {
      URL.revokeObjectURL(url);
      return false;
    }
    this.releasePreview();
    this.previewUrl.set(url);
    this.xml.set(xml);
    this.name.set(name);
    this.sourceId.set(id);
    this.originalBytes.set(blob);
    const stateId = crypto.randomUUID();
    this.documentId.set(crypto.randomUUID());
    this.currentStateId.set(stateId);
    this.initialStateId.set(stateId);
    this.savedStateId.set("");
    this.exportedStateId.set("");
    this.undoStack.set([]);
    this.lock.set(true);
    this.revision.update((v) => v + 1);
    this.selectionKey.set(this.elements().find((e) => e.editable)?.key ?? "");
    this.message.set("");
    this.fieldError.set("");
    return true;
  }
  private snapshot(): Snapshot {
    return {
      xml: this.xml(),
      selectionKey: this.selectionKey(),
      stateId: this.currentStateId(),
      lock: this.lock(),
    };
  }
  async change(command: () => string): Promise<void> {
    if (this.busy() || !this.xml() || this.disposed) return;
    this.fieldError.set("");
    this.error.set("");
    this.message.set("");
    let xml: string;
    try {
      xml = command();
    } catch (error) {
      this.fieldError.set(
        error instanceof Error ? error.message : "Giá trị không hợp lệ.",
      );
      return;
    }
    if (xml === this.xml()) return;
    const before = this.snapshot(),
      generation = ++this.generation;
    this.busy.set(true);
    try {
      const url = await this.preview(xml);
      if (this.disposed || generation !== this.generation) {
        URL.revokeObjectURL(url);
        return;
      }
      this.releasePreview();
      this.previewUrl.set(url);
      this.undoStack.update((v) => [...v, before]);
      this.xml.set(xml);
      this.currentStateId.set(crypto.randomUUID());
      this.revision.update((v) => v + 1);
    } catch (error) {
      this.error.set(this.describe(error));
    } finally {
      if (generation === this.generation) this.busy.set(false);
    }
  }
  async undo(): Promise<void> {
    const history = this.undoStack(),
      last = history.at(-1);
    if (!last || this.busy() || this.disposed) return;
    const generation = ++this.generation;
    this.busy.set(true);
    this.error.set("");
    this.fieldError.set("");
    try {
      const url = await this.preview(last.xml);
      if (this.disposed || generation !== this.generation) {
        URL.revokeObjectURL(url);
        return;
      }
      this.releasePreview();
      this.previewUrl.set(url);
      this.xml.set(last.xml);
      this.currentStateId.set(last.stateId);
      this.selectionKey.set(last.selectionKey);
      this.lock.set(last.lock);
      this.undoStack.set(history.slice(0, -1));
      this.revision.update((v) => v + 1);
      this.message.set("");
    } catch (error) {
      this.error.set(this.describe(error));
    } finally {
      if (generation === this.generation) this.busy.set(false);
    }
  }
  async save(): Promise<void> {
    if (this.busy() || !this.xml() || this.disposed) return;
    this.busy.set(true);
    this.error.set("");
    this.message.set("");
    const generation = this.generation,
      stateId = this.currentStateId();
    try {
      const id = crypto.randomUUID(),
        name = this.outputName(),
        file = new File([this.xml()], name, { type: "image/svg+xml" }),
        accepted = await this.safety.validate(file);
      const thumbnail = await new SvgThumbnailService().create(
        accepted,
        id,
        this.controller.signal,
      );
      const snapshot = await this.repository.loadSnapshot();
      if (!snapshot.collection) await this.repository.ensureDefaultCollection();
      if (this.disposed || generation !== this.generation) return;
      await this.repository.commitItem({
        metadata: {
          id,
          collectionId: COLLECTION_ID,
          originalName: name,
          normalizedName: name.toLowerCase(),
          sizeBytes: file.size,
          createdAt: Date.now(),
          policyVersion: 1,
          thumbnailVersion: 1,
        },
        thumbnail,
        original: { itemId: id, blob: file },
      });
      if (!this.disposed && generation === this.generation) {
        this.savedStateId.set(stateId);
        this.message.set("Đã lưu thành mục mới trong thư viện.");
      }
    } catch (error) {
      if (!this.disposed) this.error.set(this.describe(error));
    } finally {
      if (!this.disposed) this.busy.set(false);
    }
  }
  outputName(): string {
    return this.name().replace(/\.svg$/i, "") + "-edited.svg";
  }
  async download(): Promise<void> {
    if (this.busy() || !this.xml() || this.disposed) return;
    this.busy.set(true);
    this.error.set("");
    const generation = this.generation;
    try {
      const file = new File([this.xml()], this.outputName(), {
        type: "image/svg+xml",
      });
      await this.safety.validate(file);
      if (this.disposed || generation !== this.generation) return;
      const url = URL.createObjectURL(file),
        link = document.createElement("a");
      link.href = url;
      link.download = file.name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      this.exportedStateId.set(this.currentStateId());
      this.message.set("Đã chuyển tệp cho trình duyệt tải xuống.");
    } catch {
      this.error.set("Không xuất được SVG. Bản đang chỉnh được giữ nguyên.");
    } finally {
      if (!this.disposed) this.busy.set(false);
    }
  }
  private releasePreview(): void {
    if (this.previewUrl()) URL.revokeObjectURL(this.previewUrl());
  }
  cancelOpening(): void {
    if (this.opening()) {
      this.generation++;
      this.opening.set(false);
      this.busy.set(false);
    }
  }
  reset(): void {
    if (this.busy()) return;
    this.generation++;
    this.releasePreview();
    this.previewUrl.set("");
    this.xml.set("");
    this.sourceId.set(null);
    this.originalBytes.set(null);
    this.undoStack.set([]);
    this.error.set("");
    this.message.set("");
  }
  destroy(): void {
    this.disposed = true;
    this.generation++;
    this.controller.abort();
    this.releasePreview();
    this.repository.close();
  }
}
