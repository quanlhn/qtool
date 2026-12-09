import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { NbButtonModule, NbInputModule } from "@nebular/theme";
import { ToolPageComponent } from "../../shared/tool-page.component";
import {
  CALC_MESSAGES,
  CalcError,
  evaluate,
} from "./services/expression-parser";

const KEYS: readonly {
  readonly value: string;
  readonly label: string;
  readonly name?: string;
}[] = [
  { value: "(", label: "(" },
  { value: ")", label: ")" },
  { value: "back", label: "⌫", name: "Xóa ký tự" },
  { value: "clear", label: "C", name: "Xóa toàn bộ" },
  { value: "7", label: "7" },
  { value: "8", label: "8" },
  { value: "9", label: "9" },
  { value: "/", label: "÷", name: "Chia" },
  { value: "4", label: "4" },
  { value: "5", label: "5" },
  { value: "6", label: "6" },
  { value: "*", label: "×", name: "Nhân" },
  { value: "1", label: "1" },
  { value: "2", label: "2" },
  { value: "3", label: "3" },
  { value: "-", label: "−", name: "Trừ" },
  { value: "0", label: "0" },
  { value: ".", label: ".", name: "Dấu chấm thập phân" },
  { value: "=", label: "=", name: "Tính" },
  { value: "+", label: "+", name: "Cộng" },
];
@Component({
  selector: "app-calculator-page",
  imports: [ToolPageComponent, NbButtonModule, NbInputModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-tool-page title="Máy tính">
    <div class="calc">
      <label for="calc-expression"
        >Biểu thức (Enter hoặc = để tính, Backspace xóa ký tự, Escape xóa toàn
        bộ)</label
      >
      <input
        #field
        id="calc-expression"
        nbInput
        fullWidth
        autocomplete="off"
        spellcheck="false"
        inputmode="decimal"
        [value]="text()"
        (input)="edit(field.value)"
        (keydown)="key($event)"
        [attr.aria-invalid]="!!error()"
        aria-describedby="calc-output"
      />
      <div id="calc-output">
        @if (error()) {
          <p role="alert" data-calc-error>{{ message(error()!) }}</p>
        } @else {
          <p role="status" data-calc-result>
            @if (result() !== null) {
              = <output>{{ result() }}</output>
            }
          </p>
        }
      </div>
      <div class="keys">
        @for (k of keys; track k.value) {
          <button
            nbButton
            type="button"
            [status]="k.value === '=' ? 'primary' : 'basic'"
            [attr.aria-label]="k.name ?? null"
            (click)="press(k.value); field.focus()"
          >
            {{ k.label }}
          </button>
        }
      </div>
    </div>
  </app-tool-page>`,
  styles: [
    `
      /* Label, display and keypad share one centered width. */
      .calc {
        display: grid;
        gap: var(--pt-space-3);
        width: min(100%, 24rem);
        margin-inline: auto;
        padding: var(--pt-space-5);
        background: linear-gradient(
          180deg,
          var(--pt-surface) 0%,
          var(--pt-surface-muted) 100%
        );
        border: 1px solid var(--pt-border);
        border-radius: 16px;
        box-shadow: 0 10px 30px rgb(31 35 40 / 0.1);
      }
      label {
        font-size: var(--pt-text-sm);
        color: var(--pt-text-muted);
      }
      input {
        font: 1.5rem var(--pt-font-mono);
        text-align: end;
      }
      [nbInput] {
        --input-medium-max-width: 100%;
        width: 100%;
        max-width: 100%;
      }
      #calc-output {
        min-height: 2.5rem;
        text-align: end;
      }
      #calc-output p {
        margin: 0;
      }
      output {
        font: 600 1.5rem var(--pt-font-mono);
        overflow-wrap: anywhere;
      }
      .keys {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: var(--pt-space-2);
      }
      .keys button {
        min-width: 0;
        height: 3rem;
        font-size: 1.125rem;
      }
    `,
  ],
})
export class CalculatorPageComponent {
  readonly keys = KEYS;
  readonly text = signal("");
  readonly result = signal<string | null>(null);
  readonly error = signal<CalcError | null>(null);
  message(code: CalcError): string {
    return CALC_MESSAGES[code];
  }
  /** Any edit clears the previous outcome so an old result is never shown for a new expression (FR-15-K04). */
  edit(value: string): void {
    this.text.set(value);
    this.result.set(null);
    this.error.set(null);
  }
  calculate(): void {
    const outcome = evaluate(this.text());
    if ("result" in outcome) this.result.set(outcome.result);
    else this.error.set(outcome.error);
  }
  press(value: string): void {
    if (value === "=") this.calculate();
    else if (value === "clear") this.edit("");
    else if (value === "back") this.edit(this.text().slice(0, -1));
    else this.edit(this.text() + value);
  }
  key(event: KeyboardEvent): void {
    if (event.key === "Enter" || event.key === "=") {
      event.preventDefault();
      this.calculate();
    }
    // Clear the field now, not at the next render, so keys typed right after Escape start a new expression.
    else if (event.key === "Escape") {
      event.preventDefault();
      (event.target as HTMLInputElement).value = "";
      this.edit("");
    }
  }
}
