import {
  ChangeDetectionStrategy,
  Component,
  computed,
  signal,
} from "@angular/core";
import { NbInputModule } from "@nebular/theme";
import { ToolPageComponent } from "../../shared/tool-page.component";
import { bmi } from "./services/bmi";

type Field = "weight" | "height";
@Component({
  selector: "app-bmi-page",
  imports: [ToolPageComponent, NbInputModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-tool-page title="BMI">
    @for (f of fields; track f.id) {
      <label [for]="'bmi-' + f.id">{{ f.label }}</label>
      <div class="unit">
        <input
          #box
          nbInput
          inputmode="decimal"
          autocomplete="off"
          [id]="'bmi-' + f.id"
          [value]="values()[f.id]"
          (input)="set(f.id, box.value)"
          (blur)="touch(f.id)"
          [attr.aria-invalid]="!!error(f.id)"
          [attr.aria-describedby]="'bmi-' + f.id + '-error'"
        /><span aria-hidden="true">{{ f.unit }}</span>
      </div>
      @if (error(f.id)) {
        <p [id]="'bmi-' + f.id + '-error'" role="alert">{{ error(f.id) }}</p>
      }
    }
    <p role="status" data-bmi-result>
      @if (result().value) {
        Chỉ số BMI: <strong>{{ result().value }}</strong>
      }
    </p>
  </app-tool-page>`,
  styles: [
    `
      [nbInput] {
        --input-medium-max-width: 100%;
      }
      label {
        display: block;
        margin-block-start: var(--pt-space-3);
      }
      .unit {
        display: flex;
        align-items: center;
        gap: var(--pt-space-2);
      }
      input {
        max-width: 12rem;
        min-width: 0;
      }
      [data-bmi-result] {
        font-size: 1.25rem;
        margin-block-start: var(--pt-space-4);
      }
    `,
  ],
})
export class BmiPageComponent {
  readonly fields: readonly { id: Field; label: string; unit: string }[] = [
    { id: "weight", label: "Cân nặng (kg)", unit: "kg" },
    { id: "height", label: "Chiều cao (cm)", unit: "cm" },
  ];
  readonly values = signal<Record<Field, string>>({ weight: "", height: "" });
  private readonly touched = signal<ReadonlySet<Field>>(new Set());
  readonly result = computed(() =>
    bmi(this.values().weight, this.values().height),
  );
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
