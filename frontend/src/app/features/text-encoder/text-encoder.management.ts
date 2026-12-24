import { Injectable, computed, signal } from "@angular/core";
import {
  CodecResult,
  HashAlgorithm,
  UrlScope,
  UuidVersion,
  decodeBase64,
  decodeUrl,
  encodeBase64,
  encodeUrl,
  generateUuids,
  hashText,
} from "./services/text-codec";

export const MAX_TEXT_LENGTH = 2_000_000;
export type EncoderTool = "base64" | "url" | "hash" | "uuid";
export type Direction = "encode" | "decode";
const EMPTY: CodecResult = { ok: true, text: "" };

/** One text is shared by Base64, URL and hash; UUID needs no text (FR-20). */
@Injectable()
export class TextEncoderManagement {
  readonly tool = signal<EncoderTool>("base64");
  readonly direction = signal<Direction>("encode");
  readonly text = signal("");
  readonly urlSafe = signal(false);
  readonly urlScope = signal<UrlScope>("component");
  readonly plusIsSpace = signal(false);
  readonly hashes = signal<
    readonly { algorithm: HashAlgorithm; hex: string }[]
  >([]);
  readonly hashError = signal("");
  readonly uuidVersion = signal<UuidVersion>("v4");
  readonly uuidCount = signal("5");
  readonly uuids = signal<readonly string[]>([]);
  readonly uuidError = signal("");
  private generation = 0;

  private readonly result = computed((): CodecResult => {
    const text = this.text(),
      tool = this.tool();
    if (text.length > MAX_TEXT_LENGTH)
      return {
        ok: false,
        error: `Văn bản vượt ${MAX_TEXT_LENGTH.toLocaleString("vi-VN")} ký tự.`,
      };
    if (!text || (tool !== "base64" && tool !== "url")) return EMPTY;
    const encode = this.direction() === "encode";
    if (tool === "base64")
      return encode ? encodeBase64(text, this.urlSafe()) : decodeBase64(text);
    return encode
      ? encodeUrl(text, this.urlScope())
      : decodeUrl(text, this.plusIsSpace());
  });
  readonly output = computed(() => {
    const r = this.result();
    return r.ok ? r.text : "";
  });
  readonly error = computed(() => {
    const r = this.result();
    return r.ok ? "" : r.error;
  });

  select(tool: EncoderTool): void {
    this.tool.set(tool);
    void this.hash();
  }
  edit(text: string): void {
    this.text.set(text);
    void this.hash();
  }
  /** Puts the result into the input and flips the direction, to check a round trip. */
  swap(): void {
    if (this.error()) return;
    const output = this.output();
    this.direction.update((d) => (d === "encode" ? "decode" : "encode"));
    this.text.set(output);
  }
  /** Digests finish out of order; only the newest text may show its result. */
  async hash(): Promise<void> {
    const generation = ++this.generation;
    this.hashes.set([]);
    this.hashError.set("");
    if (this.tool() !== "hash" || !this.text() || this.error()) return;
    try {
      const hashes = await hashText(this.text());
      if (generation === this.generation) this.hashes.set(hashes);
    } catch (e) {
      if (generation === this.generation)
        this.hashError.set(
          e instanceof Error ? e.message : "Không tính được hash.",
        );
    }
  }
  generate(): void {
    const r = generateUuids(this.uuidVersion(), this.uuidCount());
    if ("error" in r) {
      this.uuidError.set(r.error);
      return;
    }
    this.uuidError.set("");
    this.uuids.set(r.uuids);
  }
}
