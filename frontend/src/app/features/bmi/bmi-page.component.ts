import {
  ChangeDetectionStrategy,
  Component,
  computed,
  signal,
} from "@angular/core";
import { NbButtonModule, NbInputModule } from "@nebular/theme";
import { ToolPageComponent } from "../../shared/tool-page.component";
import { bmi, heightHint } from "./services/bmi";

type Field = "weight" | "height";
@Component({
  selector: "app-bmi-page",
  imports: [ToolPageComponent, NbButtonModule, NbInputModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-tool-page title="BMI">
    <div class="pt-form">
      <div class="pt-field-row">
        @for (f of fields; track f.id) {
          <div class="pt-field">
            <label [for]="'bmi-' + f.id">{{ f.label }}</label>
            <div class="pt-inline-control">
              <input
                #box
                nbInput
                inputmode="decimal"
                autocomplete="off"
                [id]="'bmi-' + f.id"
                [placeholder]="f.example"
                [value]="values()[f.id]"
                (input)="set(f.id, box.value)"
                (blur)="touch(f.id)"
                [attr.aria-invalid]="!!error(f.id)"
                [attr.aria-describedby]="'bmi-' + f.id + '-error'"
              /><span aria-hidden="true">{{ f.unit }}</span>
            </div>
            @if (error(f.id)) {
              <p [id]="'bmi-' + f.id + '-error'" role="alert">
                {{ error(f.id) }}
              </p>
            }
          </div>
        }
      </div>
      @if (hint(); as h) {
        <p class="note" role="status" data-bmi-hint>
          {{ h.text }}
          @if (h.centimetres) {
            <button
              nbButton
              size="small"
              type="button"
              (click)="set('height', h.centimetres)"
            >
              Đổi thành {{ h.centimetres }} cm
            </button>
          }
        </p>
      }
      <p class="pt-result" role="status" data-bmi-result>
        @if (result().value && !hint()?.centimetres) {
          Chỉ số BMI: <strong>{{ result().value }}</strong>
        }
      </p>
      <p class="hint">
        Cân nặng (kg) chia cho bình phương chiều cao (m). Số bạn nhập không rời
        trình duyệt.
      </p>
    </div>
  </app-tool-page>`,
  styles: [
    `
      p {
        margin: 0;
      }
      .note {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: var(--pt-space-2);
        padding: var(--pt-space-2) var(--pt-space-3);
        background: var(--pt-warning-soft);
        border-radius: var(--pt-radius);
      }
    `,
  ],
})
export class BmiPageComponent {
  readonly fields: readonly {
    id: Field;
    label: string;
    unit: string;
    example: string;
  }[] = [
    { id: "weight", label: "Cân nặng (kg)", unit: "kg", example: "65" },
    { id: "height", label: "Chiều cao (cm)", unit: "cm", example: "170" },
  ];
  readonly values = signal<Record<Field, string>>({ weight: "", height: "" });
  private readonly touched = signal<ReadonlySet<Field>>(new Set());
  readonly result = computed(() =>
    bmi(this.values().weight, this.values().height),
  );
  readonly hint = computed(() => heightHint(this.values().height));
  set(id: Field, value: string): void {
    this.values.update((v) => ({ ...v, [id]: value }));
  }
  touch(id: Field): void {
    this.touched.update((t) => new Set(t).add(id));
  }
  /** An empty field the user has not left yet shows no error (spec Edge Cases, BMI). */
  error(id: Field): string {
    return this.values()[id].trim() || this.touched().has(id)
      ? (this.result()[id] ?? "")
      : "";
  }
}
