import {
  ChangeDetectionStrategy,
  Component,
  effect,
  input,
  signal,
} from "@angular/core";
import { ICONS } from "./icons";
import { ToolSymbolPipe } from "./tool-symbol.pipe";

/** Icon button that copies one short value shown next to it (FR-COM-02); `app-copy-code` is the box for long text. */
@Component({
  selector: "app-copy-button",
  imports: [ToolSymbolPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<button
      class="pt-icon-button"
      type="button"
      [attr.aria-label]="'Sao chép ' + label()"
      [title]="message() || 'Sao chép ' + label()"
      (click)="copy()"
      [innerHTML]="(copied() ? icons.check : icons.copy) | toolSymbol"
    ></button
    ><span
      role="status"
      [class.visually-hidden]="copied() || !message()"
      class="error"
      >{{ message() }}</span
    >`,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      gap: var(--pt-space-1);
    }
    .error {
      color: var(--pt-danger);
      font-size: var(--pt-text-sm);
      font-weight: 400;
    }
  `,
})
export class CopyButtonComponent {
  readonly value = input.required<string>();
  readonly label = input.required<string>();
  readonly icons = ICONS;
  readonly copied = signal(false);
  readonly message = signal("");
  constructor() {
    effect(() => {
      this.value();
      this.copied.set(false);
      this.message.set("");
    });
  }
  async copy(): Promise<void> {
    const value = this.value();
    try {
      await navigator.clipboard.writeText(value);
      if (value !== this.value()) return;
      this.copied.set(true);
      this.message.set("Đã sao chép.");
    } catch {
      this.copied.set(false);
      this.message.set("Không sao chép được, hãy bôi đen rồi nhấn Ctrl+C.");
    }
  }
}
