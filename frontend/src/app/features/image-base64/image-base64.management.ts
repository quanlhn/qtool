import { signal } from "@angular/core";
import { ImageEncoding, encodeImage } from "./services/image-encoding";

export const MULTIPLE_FILES = "Chỉ chọn một ảnh mỗi lần.";
/** empty → reading → ready | rejected; a rejection keeps the last valid result on screen (FR-13-I05). */
export class ImageBase64Management {
  readonly status = signal<"empty" | "reading" | "ready" | "rejected">("empty");
  readonly result = signal<ImageEncoding | null>(null);
  readonly rejection = signal("");
  private generation = 0;
  constructor(
    private readonly encode: (
      file: File,
    ) => Promise<ImageEncoding | { rejected: string }> = (file) =>
      encodeImage(file),
  ) {}
  async select(files: readonly File[]): Promise<void> {
    const generation = ++this.generation;
    if (files.length !== 1) {
      this.reject(MULTIPLE_FILES);
      return;
    }
    this.status.set("reading");
    this.rejection.set("");
    const outcome = await this.encode(files[0]);
    if (generation !== this.generation) return;
    if ("rejected" in outcome) this.reject(outcome.rejected);
    else {
      this.result.set(outcome);
      this.status.set("ready");
    }
  }
  private reject(reason: string): void {
    this.rejection.set(reason);
    this.status.set("rejected");
  }
}
