import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { NbButtonModule, NbInputModule } from "@nebular/theme";
import { CopyButtonComponent } from "../../shared/copy-button.component";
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
  readonly kind?: "operator" | "edit";
}[] = [
  { value: "(", label: "(", kind: "operator" },
  { value: ")", label: ")", kind: "operator" },
  { value: "back", label: "⌫", name: "Xóa ký tự", kind: "edit" },
  { value: "clear", label: "C", name: "Xóa toàn bộ", kind: "edit" },
  { value: "7", label: "7" },
  { value: "8", label: "8" },
  { value: "9", label: "9" },
  { value: "/", label: "÷", name: "Chia", kind: "operator" },
  { value: "4", label: "4" },
  { value: "5", label: "5" },
  { value: "6", label: "6" },
  { value: "*", label: "×", name: "Nhân", kind: "operator" },
  { value: "1", label: "1" },
  { value: "2", label: "2" },
  { value: "3", label: "3" },
  { value: "-", label: "−", name: "Trừ", kind: "operator" },
  { value: "0", label: "0" },
  { value: ".", label: ".", name: "Dấu chấm thập phân" },
  { value: "=", label: "=", name: "Tính" },
  { value: "+", label: "+", name: "Cộng", kind: "operator" },
];
const MAX_TAPE = 20;

@Component({
  selector: "app-calculator-page",
  imports: [
    ToolPageComponent,
    CopyButtonComponent,
    NbButtonModule,
    NbInputModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-tool-page title="Máy tính">
    <div class="desk">
      <div class="pt-form calc">
        <div class="pt-field">
          <label for="calc-expression">Biểu thức</label>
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
            aria-describedby="calc-output calc-hint"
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
              @if (result() !== null) {
                <app-copy-button label="kết quả" [value]="result()!" />
              }
            }
          </div>
        </div>
        <div class="keys">
          @for (k of keys; track k.value) {
            <button
              nbButton
              type="button"
              [status]="k.value === '=' ? 'primary' : 'basic'"
              [attr.data-kind]="k.kind ?? null"
              [attr.aria-label]="k.name ?? null"
              (click)="press(k.value); field.focus()"
            >
              {{ k.label }}
            </button>
          }
        </div>
        <p id="calc-hint" class="hint">
          Enter hoặc = để tính, Esc để xóa hết. Số lẻ dùng dấu chấm: 1.5
        </p>
      </div>
      <section class="tape" aria-labelledby="calc-tape">
        <h2 id="calc-tape">Đã tính</h2>
        @if (tape().length) {
          <ol>
            @for (line of tape(); track line.id) {
              <li>
                <button
                  type="button"
                  [title]="'Lấy lại ' + line.text"
                  (click)="edit(line.text); field.focus()"
                >
                  <span>{{ line.text }}</span> <b>= {{ line.result }}</b>
                </button>
              </li>
            }
          </ol>
        } @else {
          <p class="hint">
            Các phép tính trong lần mở trang này sẽ nằm ở đây. Bấm một dòng để
            sửa tiếp.
          </p>
        }
      </section>
    </div>
  </app-tool-page>`,
  styles: [
    `
      .desk {
        display: grid;
        grid-template-columns: minmax(0, 24rem) minmax(0, 24rem);
        gap: var(--pt-space-6);
        align-items: start;
      }
      @media (max-width: 900px) {
        .desk {
          grid-template-columns: minmax(0, 1fr);
        }
      }
      .calc input {
        height: 3rem;
        font: 1.5rem var(--pt-font-mono);
        text-align: end;
      }
      #calc-output {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: var(--pt-space-1);
        min-height: 2.5rem;
        text-align: end;
      }
      p {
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
        color: var(--pt-text);
        font-size: 1.125rem;
      }
      .keys button[status="primary"],
      .keys button.status-primary {
        color: var(--pt-surface);
      }
      .keys button[data-kind="operator"] {
        color: var(--pt-accent-hover);
        background: var(--pt-accent-soft);
      }
      .keys button[data-kind="edit"] {
        background: var(--pt-surface);
        border-color: var(--pt-border-strong);
      }
      .tape h2 {
        margin: 0 0 var(--pt-space-2);
        font-size: 1rem;
      }
      ol {
        max-height: 25rem;
        margin: 0;
        padding: 0;
        overflow: auto;
        list-style: none;
      }
      li {
        border-block-end: 1px solid var(--pt-border);
      }
      li button {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        gap: 0 var(--pt-space-3);
        width: 100%;
        height: auto;
        min-height: 40px;
        padding: var(--pt-space-2);
        color: var(--pt-text);
        background: none;
        border: 0;
        font-family: var(--pt-font-mono);
        text-align: start;
        overflow-wrap: anywhere;
        cursor: pointer;
      }
      li button:hover {
        background: var(--pt-accent-soft);
      }
      li span,
      li b {
        min-width: 0;
      }
    `,
  ],
})
export class CalculatorPageComponent {
  readonly keys = KEYS;
  readonly text = signal("");
  readonly result = signal<string | null>(null);
  readonly error = signal<CalcError | null>(null);
  /** Newest first, only while the page is open (FR-15-K06). */
  readonly tape = signal<
    readonly {
      readonly id: number;
      readonly text: string;
      readonly result: string;
    }[]
  >([]);
  private lines = 0;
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
    const text = this.text().trim(),
      outcome = evaluate(text);
    if (!("result" in outcome)) {
      this.error.set(outcome.error);
      return;
    }
    this.error.set(null);
    this.result.set(outcome.result);
    if (this.tape()[0]?.text !== text)
      this.tape.update((tape) =>
        [{ id: ++this.lines, text, result: outcome.result }, ...tape].slice(
          0,
          MAX_TAPE,
        ),
      );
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
