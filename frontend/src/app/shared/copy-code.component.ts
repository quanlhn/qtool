import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  signal,
} from "@angular/core";
import { downloadBlob } from "./download";
import { ICONS } from "./icons";
import { ToolSymbolPipe } from "./tool-symbol.pipe";

/** Laying out a long textarea blocks the page for many seconds, so the box shows only this much. */
export const MAX_SHOWN_CHARACTERS = 100_000;
export const MAX_SHOWN_LINES = 2_000;

/** Read-only code box with an icon copy button at the top right of its label row (FR-COM-02). */
@Component({
  selector: "app-copy-code",
  imports: [ToolSymbolPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="head">
      <span class="label">{{ label() }}</span>
      <button
        class="pt-icon-button"
        type="button"
        [attr.aria-label]="'Sao chép ' + label()"
        [title]="'Sao chép ' + label()"
        [disabled]="status() === 'copying'"
        (click)="copy()"
        [innerHTML]="
          (status() === 'copied' ? icons.check : icons.copy) | toolSymbol
        "
      ></button>
    </div>
    @if (truncated()) {
      <p class="truncated">
        <span
          >Bản xem trước: chỉ hiển thị {{ shownLength() }} ký tự đầu trên tổng
          số {{ fullLength() }}. Nút Sao chép và Tải về lấy đủ nội dung.</span
        >
        <button class="download" type="button" (click)="download()">
          Tải về toàn bộ
        </button>
      </p>
    }
    <textarea
      readonly
      [attr.aria-label]="truncated() ? label() + ' (bản xem trước)' : label()"
      [value]="shown()"
      [rows]="rows()"
      (focus)="select($event)"
      spellcheck="false"
    ></textarea>
    <p role="status" class="message">{{ message() }}</p>`,
  styles: [
    `
      :host {
        display: block;
        min-width: 0;
      }
      .head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--pt-space-2);
        min-height: 32px;
      }
      .label {
        font-size: var(--pt-text-sm);
        font-weight: 600;
        color: var(--pt-text-muted);
      }
      textarea {
        display: block;
        width: 100%;
        max-width: 100%;
        overflow: auto;
        white-space: pre;
        font-family: var(--pt-font-mono);
        font-size: var(--pt-text-sm);
        padding: var(--pt-space-2);
        border: 1px solid var(--pt-border);
        border-radius: var(--pt-radius);
        background: var(--pt-surface-muted);
        color: var(--pt-text);
        resize: vertical;
      }
      .truncated {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: var(--pt-space-2);
        margin: 0 0 var(--pt-space-2);
        padding: var(--pt-space-2) var(--pt-space-3);
        background: var(--pt-warning-soft);
        border-radius: var(--pt-radius);
        font-size: var(--pt-text-sm);
      }
      .download {
        padding-inline: var(--pt-space-3);
        color: var(--pt-text);
        background: var(--pt-surface);
        border: 1px solid var(--pt-border-strong);
        border-radius: var(--pt-radius);
        font: inherit;
        font-weight: 600;
        cursor: pointer;
      }
      .message {
        margin: var(--pt-space-1) 0 0;
        font-size: var(--pt-text-sm);
        color: var(--pt-text-muted);
      }
      .message:empty {
        margin: 0;
      }
    `,
  ],
})
export class CopyCodeComponent {
  readonly value = input.required<string>();
  readonly label = input.required<string>();
  readonly rows = input(2);
  /** Name of the file with the full text, offered when the box is truncated. */
  readonly fileName = input("ket-qua.txt");
  readonly shown = computed(() => previewOf(this.value()));
  readonly truncated = computed(
    () => this.shown().length < this.value().length,
  );
  readonly shownLength = computed(() =>
    this.shown().length.toLocaleString("vi-VN"),
  );
  readonly fullLength = computed(() =>
    this.value().length.toLocaleString("vi-VN"),
  );
  readonly icons = ICONS;
  readonly status = signal<"idle" | "copying" | "copied" | "error">("idle");
  readonly message = signal("");
  private generation = 0;
  constructor() {
    effect(() => {
      this.value();
      this.generation++;
      this.status.set("idle");
      this.message.set("");
    });
  }
  download(): void {
    downloadBlob(
      new Blob([this.value()], { type: "text/plain;charset=utf-8" }),
      this.fileName(),
    );
  }
  select(event: Event): void {
    (event.target as HTMLTextAreaElement).select();
  }
  async copy(): Promise<void> {
    const generation = ++this.generation;
    this.status.set("copying");
    this.message.set("");
    try {
      if (!navigator.clipboard) throw new Error();
      await navigator.clipboard.writeText(this.value());
      if (generation === this.generation) {
        this.status.set("copied");
        this.message.set("Đã sao chép.");
      }
    } catch {
      if (generation === this.generation) {
        this.status.set("error");
        this.message.set(
          this.truncated()
            ? "Không sao chép được. Dùng nút Tải về toàn bộ để lấy đủ nội dung."
            : "Không sao chép được. Chọn vùng mã rồi dùng Ctrl+C hoặc ⌘C.",
        );
      }
    }
  }
}
/** Whole lines where possible, never half of a surrogate pair. */
function previewOf(text: string): string {
  let end = 0;
  for (let line = 0; line < MAX_SHOWN_LINES; line++) {
    const next = text.indexOf("\n", end);
    if (next < 0) {
      end = text.length;
      break;
    }
    if (next + 1 > MAX_SHOWN_CHARACTERS) break;
    end = next + 1;
  }
  // The first line that crosses the limit, for example one long Base64 line, is cut inside the line.
  if (end === 0 || end > MAX_SHOWN_CHARACTERS) end = MAX_SHOWN_CHARACTERS;
  if (end < text.length && /[\uD800-\uDBFF]/.test(text[end - 1])) end--;
  return text.slice(0, end);
}
