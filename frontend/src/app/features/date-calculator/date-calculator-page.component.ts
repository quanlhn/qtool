import {
  ChangeDetectionStrategy,
  Component,
  computed,
  signal,
} from "@angular/core";
import {
  NbCheckboxModule,
  NbInputModule,
  NbRadioModule,
} from "@nebular/theme";
import { DmyDatepickerModule } from "../../shared/dmy-datepicker.module";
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
  imports: [
    ToolPageComponent,
    NbInputModule,
    NbCheckboxModule,
    NbRadioModule,
    DmyDatepickerModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-tool-page title="Tính ngày">
    <div class="pt-form">
      <fieldset class="pt-field">
        <legend>Chế độ</legend>
        <nb-radio-group
          class="pt-radio-row"
          name="date-mode"
          [value]="mode()"
          (valueChange)="mode.set($event)"
        >
          <nb-radio value="difference">Khoảng cách</nb-radio>
          <nb-radio value="shift">Cộng/trừ ngày</nb-radio>
        </nb-radio-group>
      </fieldset>
      <div class="pt-field-row">
        @for (f of fields(); track f.id) {
          <div class="pt-field">
            <label [for]="'date-' + f.id">{{ f.label }}</label>
            @if (f.id === "offset") {
              <input
                #box
                nbInput
                fullWidth
                autocomplete="off"
                [id]="'date-' + f.id"
                [value]="values()[f.id]"
                (input)="set(f.id, box.value)"
                [attr.aria-invalid]="!!errors()[f.id]"
                [attr.aria-describedby]="'date-' + f.id + '-error'"
              />
            } @else {
              <!-- Typing DD/MM/YYYY still works; the calendar only fills the same text. -->
              <input
                #box
                nbInput
                fullWidth
                autocomplete="off"
                placeholder="DD/MM/YYYY"
                [id]="'date-' + f.id"
                [nbDatepicker]="picker"
                [value]="values()[f.id]"
                (input)="set(f.id, box.value)"
                [attr.aria-invalid]="!!errors()[f.id]"
                [attr.aria-describedby]="'date-' + f.id + '-error'"
              />
              <nb-datepicker
                #picker
                format="dd/MM/yyyy"
                (dateChange)="pick(f.id, $event)"
              />
            }
            @if (errors()[f.id]) {
              <p [id]="'date-' + f.id + '-error'" role="alert">
                {{ errors()[f.id] }}
              </p>
            }
          </div>
        }
      </div>
      @if (mode() === "difference") {
        <nb-checkbox
          [checked]="inclusive()"
          (checkedChange)="inclusive.set($event)"
          >Tính cả hai ngày</nb-checkbox
        >
      }
    </div>
    <p role="status" data-date-result>{{ result() }}</p>
  </app-tool-page>`,
  styles: [
    `
      [data-date-result] {
        max-width: 44rem;
        font-size: 1.25rem;
        font-weight: 600;
        margin-block-start: var(--pt-space-4);
      }
      [data-date-result]:not(:empty) {
        padding: var(--pt-space-4);
        background: var(--pt-accent-soft);
        color: var(--pt-accent-hover);
        border-radius: var(--pt-radius-lg);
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
          { id: "start", label: "Ngày bắt đầu" },
          { id: "end", label: "Ngày kết thúc" },
        ]
      : [
          { id: "base", label: "Ngày gốc" },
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
  /** Calendar choice → the same DD/MM/YYYY text the user could have typed. */
  pick(id: Field, date: Date): void {
    this.set(
      id,
      formatDmy({
        year: date.getFullYear(),
        month: date.getMonth() + 1,
        day: date.getDate(),
      }),
    );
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
