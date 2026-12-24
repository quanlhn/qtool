import { Injectable, OnDestroy, computed, signal } from "@angular/core";
import { readBytes } from "../../shared/read-bytes";
import {
  CompressSettings,
  CompressedImage,
  MAX_FILES,
  OutputFormat,
  compressImage,
  formatBytes,
  outputNames,
  sizeChange,
} from "./services/image-processing";
import { zipStore } from "./services/zip-store";

export interface ImageItem {
  readonly id: number;
  readonly file: File;
  readonly status: "waiting" | "working" | "done" | "error";
  readonly error: string;
  readonly result: CompressedImage | null;
  readonly previewUrl: string;
}
export type Compress = typeof compressImage;
export interface ObjectUrls {
  create(blob: Blob): string;
  revoke(url: string): void;
}
const BROWSER_URLS: ObjectUrls = {
  create: (blob) => URL.createObjectURL(blob),
  revoke: (url) => URL.revokeObjectURL(url),
};
const SIDE_ERROR = "Nhập số nguyên từ 1 đến 10000 hoặc để trống.";

/** FR-25: files are processed one at a time so a batch of large photos does not fill the memory. */
@Injectable()
export class ImageCompressorManagement implements OnDestroy {
  /** Replaced in tests, where there is no canvas. */
  compress: Compress = compressImage;
  urls: ObjectUrls = BROWSER_URLS;
  readonly items = signal<readonly ImageItem[]>([]);
  readonly format = signal<OutputFormat>("keep");
  readonly quality = signal("80");
  readonly maxWidth = signal("");
  readonly maxHeight = signal("");
  readonly notice = signal("");
  /** True when settings changed after the last run, so shown results are not from the visible settings. */
  readonly stale = signal(false);
  private nextId = 1;
  private run = 0;

  readonly errors = computed(() => {
    const q = Number(this.quality());
    return {
      quality:
        /^\d{1,3}$/.test(this.quality().trim()) && q >= 1 && q <= 100
          ? ""
          : "Chất lượng từ 1 đến 100.",
      maxWidth: readSide(this.maxWidth()) === undefined ? SIDE_ERROR : "",
      maxHeight: readSide(this.maxHeight()) === undefined ? SIDE_ERROR : "",
    };
  });
  readonly valid = computed(() =>
    Object.values(this.errors()).every((e) => !e),
  );
  readonly busy = computed(() =>
    this.items().some((i) => i.status === "waiting" || i.status === "working"),
  );
  private readonly names = computed(() => {
    const done = this.items().filter((i) => i.result),
      names = outputNames(
        done.map((i) => ({ name: i.file.name, mime: i.result!.mime })),
      );
    return new Map(done.map((i, k) => [i.id, names[k]]));
  });
  readonly rows = computed(() =>
    this.items().map((i) => ({
      id: i.id,
      name: i.file.name,
      status: i.status,
      error: i.error,
      previewUrl: i.previewUrl,
      outputName: this.names().get(i.id) ?? "",
      before: formatBytes(i.file.size),
      after: i.result ? formatBytes(i.result.blob.size) : "",
      change: i.result ? sizeChange(i.file.size, i.result.blob.size) : "",
      larger: !!i.result && i.result.blob.size > i.file.size,
      dimensions: i.result
        ? i.result.width === i.result.originalWidth &&
          i.result.height === i.result.originalHeight
          ? `${i.result.width} × ${i.result.height}`
          : `${i.result.originalWidth} × ${i.result.originalHeight} → ${i.result.width} × ${i.result.height}`
        : "",
    })),
  );
  readonly total = computed(() => {
    const done = this.items().filter((i) => i.result);
    if (!done.length) return "";
    const before = done.reduce((s, i) => s + i.file.size, 0),
      after = done.reduce((s, i) => s + i.result!.blob.size, 0);
    return `${done.length} ảnh: ${formatBytes(before)} → ${formatBytes(after)} (${sizeChange(before, after)})`;
  });

  /** Any change of a setting; results stay until the user runs again. */
  change(set: () => void): void {
    set();
    if (this.items().length) this.stale.set(true);
  }
  async add(files: readonly File[]): Promise<void> {
    const room = MAX_FILES - this.items().length,
      accepted = files.slice(0, Math.max(0, room));
    this.notice.set(
      accepted.length < files.length
        ? `Tối đa ${MAX_FILES} ảnh mỗi lượt, đã bỏ qua ${files.length - accepted.length} tệp.`
        : "",
    );
    this.items.update((list) => [
      ...list,
      ...accepted.map((file) => ({
        id: this.nextId++,
        file,
        status: "waiting" as const,
        error: "",
        result: null,
        previewUrl: "",
      })),
    ]);
    await this.process();
  }
  async restart(): Promise<void> {
    if (!this.valid()) return;
    for (const item of this.items()) this.release(item);
    this.items.update((list) =>
      list.map((i) => ({
        ...i,
        status: "waiting" as const,
        error: "",
        result: null,
        previewUrl: "",
      })),
    );
    this.stale.set(false);
    await this.process();
  }
  remove(id: number): void {
    const item = this.items().find((i) => i.id === id);
    if (item) this.release(item);
    this.items.update((list) => list.filter((i) => i.id !== id));
  }
  clear(): void {
    this.run++;
    for (const item of this.items()) this.release(item);
    this.items.set([]);
    this.stale.set(false);
    this.notice.set("");
  }
  file(id: number): { blob: Blob; name: string } | null {
    const result = this.items().find((i) => i.id === id)?.result,
      name = this.names().get(id);
    return result && name ? { blob: result.blob, name } : null;
  }
  async zip(now = new Date()): Promise<Blob> {
    const entries = [];
    for (const item of this.items())
      if (item.result)
        entries.push({
          name: this.names().get(item.id)!,
          bytes: await readBytes(item.result.blob),
        });
    return zipStore(entries, now);
  }
  ngOnDestroy(): void {
    this.clear();
  }

  private async process(): Promise<void> {
    const run = ++this.run;
    if (!this.valid()) {
      // Files wait; "Nén lại" starts them once the settings are corrected.
      this.items.update((list) =>
        list.map((i) =>
          i.status === "waiting" || i.status === "working"
            ? { ...i, status: "error", error: "Sửa cài đặt rồi chọn Nén lại." }
            : i,
        ),
      );
      return;
    }
    const settings: CompressSettings = {
      format: this.format(),
      quality: Number(this.quality()),
      maxWidth: readSide(this.maxWidth()) ?? null,
      maxHeight: readSide(this.maxHeight()) ?? null,
    };
    for (;;) {
      const next = this.items().find(
        (i) => i.status === "waiting" || i.status === "working",
      );
      if (!next || run !== this.run) return;
      this.patch(next.id, { status: "working" });
      const outcome = await this.compress(next.file, settings);
      // A newer run, or removing the file, makes this result obsolete.
      if (run !== this.run) return;
      if ("error" in outcome)
        this.patch(next.id, { status: "error", error: outcome.error });
      else if (this.items().some((i) => i.id === next.id))
        this.patch(next.id, {
          status: "done",
          result: outcome,
          previewUrl: this.urls.create(outcome.blob),
        });
    }
  }
  private patch(id: number, change: Partial<ImageItem>): void {
    this.items.update((list) =>
      list.map((i) => (i.id === id ? { ...i, ...change } : i)),
    );
  }
  private release(item: ImageItem): void {
    if (item.previewUrl) this.urls.revoke(item.previewUrl);
  }
}
/** null when empty, undefined when wrong. */
function readSide(text: string): number | null | undefined {
  const t = text.trim();
  if (!t) return null;
  const value = Number(t);
  return /^\d{1,5}$/.test(t) && value >= 1 && value <= 10_000
    ? value
    : undefined;
}
