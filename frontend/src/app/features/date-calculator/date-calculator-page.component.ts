import {
  ChangeDetectionStrategy,
  Component,
  computed,
  signal,
} from "@angular/core";
import { NbCheckboxModule, NbInputModule } from "@nebular/theme";
import { ToolPageComponent } from "../../shared/tool-page.component";
import {
  daysBetween,
  formatDmy,
  parseDmy,
  shiftDays,
} from "./services/civil-date";

type Field = "start" | "end" | "base" | "offset";
@Component({
  selector: "app-date-calculator-page",
  imports: [ToolPageComponent, NbInputModule, NbCheckboxModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-tool-page title="Tính ngày">
    <fieldset class="modes">
      <legend>Chế độ</legend>
      <label
        ><input
          type="radio"
          name="date-mode"
          value="difference"
          [checked]="mode() === 'difference'"
          (change)="mode.set('difference')"
        />
        Khoảng cách</label
      >
      <label
        ><input
          type="radio"
          name="date-mode"
          value="shift"
          [checked]="mode() === 'shift'"
          (change)="mode.set('shift')"
        />
        Cộng/trừ ngày</label
      >
    </fieldset>
    @for (f of fields(); track f.id) {
      <label [for]="'date-' + f.id">{{ f.label }}</label>
      <input
        #box
        nbInput
        autocomplete="off"
        [id]="'date-' + f.id"
        [value]="values()[f.id]"
        (input)="set(f.id, box.value)"
        [attr.aria-invalid]="!!errors()[f.id]"
        [attr.aria-describedby]="'date-' + f.id + '-error'"
      />
      @if (errors()[f.id]) {
        <p [id]="'date-' + f.id + '-error'" role="alert">
          {{ errors()[f.id] }}
        </p>
      }
    }
    @if (mode() === "difference") {
      <nb-checkbox
        [checked]="inclusive()"
        (checkedChange)="inclusive.set($event)"
        >Tính cả hai ngày</nb-checkbox
      >
    }
    <p role="status" data-date-result>{{ result() }}</p>
  </app-tool-page>`,
  styles: [
    `
      [nbInput] {
        --input-medium-max-width: 100%;
      }
      .modes {
        border: 0;
        padding: 0;
        display: flex;
        flex-wrap: wrap;
        gap: var(--pt-space-4);
        margin-block-end: var(--pt-space-4);
      }
      legend {
        padding: 0;
        margin-block-end: var(--pt-space-2);
      }
      label {
        display: block;
        margin-block-start: var(--pt-space-3);
      }
      input[nbInput] {
        display: block;
        max-width: 100%;
      }
      .modes label {
        display: inline;
        margin: 0;
      }
      nb-checkbox {
        display: block;
        margin-block-start: var(--pt-space-3);
      }
      [data-date-result] {
        font-size: 1.25rem;
        font-weight: 600;
        margin-block-start: var(--pt-space-4);
      }
    `,
  ],
})
export class DateCalculatorPageComponent {
  readonly mode = signal<"difference" | "shift">("difference");
  readonly inclusive = signal(false);
  readonly fields = computed((): readonly { id: Field; label: string }[] =>
    this.mode() === "difference"
      ? [
          { id: "start", label: "Ngày bắt đầu (DD/MM/YYYY)" },
          { id: "end", label: "Ngày kết thúc (DD/MM/YYYY)" },
        ]
      : [
          { id: "base", label: "Ngày gốc (DD/MM/YYYY)" },
          { id: "offset", label: "Số ngày (âm để trừ, ví dụ -1 hoặc +365)" },
        ],
  );
  readonly values = signal<Record<Field, string>>({
    start: "",
    end: "",
    base: "",
    offset: "",
  });
  set(id: Field, value: string): void {
    this.values.update((v) => ({ ...v, [id]: value }));
  }
  /** Only filled fields are validated; errors stay on the field that caused them (FR-16-D04). */
  private readonly outcome = computed(() => {
    const v = this.values(),
      errors: Partial<Record<Field, string>> = {},
      parse = (id: "start" | "end" | "base") => {
        if (!v[id].trim()) return null;
        const r = parseDmy(v[id]);
        if (!r.ok) {
          errors[id] = r.error;
          return null;
        }
        return r.value;
      };
    if (this.mode() === "difference") {
      const start = parse("start"),
        end = parse("end");
      return {
        errors,
        text:
          start && end
            ? `${daysBetween(start, end, this.inclusive())} ngày`
            : "",
      };
    }
    const base = parse("base");
    if (!base || !v.offset.trim()) return { errors, text: "" };
    const r = shiftDays(base, v.offset);
    if (!r.ok) {
      errors.offset = r.error;
      return { errors, text: "" };
    }
    return { errors, text: `Kết quả: ${formatDmy(r.value)}` };
  });
  readonly errors = computed(() => this.outcome().errors);
  readonly result = computed(() => this.outcome().text);
}
