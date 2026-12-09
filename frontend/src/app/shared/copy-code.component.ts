import {
  ChangeDetectionStrategy,
  Component,
  effect,
  input,
  signal,
} from "@angular/core";
import { NbButtonModule } from "@nebular/theme";

@Component({
  selector: "app-copy-code",
  imports: [NbButtonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<section>
    <label
      >{{ label()
      }}<textarea
        readonly
        [value]="value()"
        rows="5"
        (focus)="select($event)"
        spellcheck="false"
      ></textarea>
    </label>
    <button
      nbButton
      type="button"
      [disabled]="status() === 'copying'"
      (click)="copy()"
    >
      Sao chép {{ label() }}
    </button>
    <p role="status">{{ message() }}</p>
  </section>`,
  styles: [
    `
      :host {
        display: block;
        min-width: 0;
      }
      textarea {
        display: block;
        width: 100%;
        max-width: 100%;
        overflow: auto;
        white-space: pre;
        font-family: monospace;
        margin-block: var(--pt-space-2);
      }
      section {
        min-width: 0;
      }
    `,
  ],
})
export class CopyCodeComponent {
  readonly value = input.required<string>();
  readonly label = input.required<string>();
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
