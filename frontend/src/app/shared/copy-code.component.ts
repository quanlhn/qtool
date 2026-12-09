import {
  ChangeDetectionStrategy,
  Component,
  effect,
  input,
  signal,
} from "@angular/core";
import { ICONS } from "./icons";
import { ToolSymbolPipe } from "./tool-symbol.pipe";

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
    <textarea
      readonly
      [attr.aria-label]="label()"
      [value]="value()"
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
          "Không sao chép được. Chọn vùng mã rồi dùng Ctrl+C hoặc ⌘C.",
        );
      }
    }
  }
}
