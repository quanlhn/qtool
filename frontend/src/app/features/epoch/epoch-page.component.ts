import {
  ChangeDetectionStrategy,
  Component,
  computed,
  signal,
} from "@angular/core";
import { NbInputModule } from "@nebular/theme";
import { ToolPageComponent } from "../../shared/tool-page.component";
import { EpochMode, interpretEpoch } from "./services/epoch";

@Component({
  selector: "app-epoch-page",
  imports: [ToolPageComponent, NbInputModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-tool-page title="Tra epoch">
    <label for="epoch-value">Số epoch (số nguyên, có thể âm)</label>
    <input
      #field
      id="epoch-value"
      nbInput
      autocomplete="off"
      inputmode="numeric"
      [value]="raw()"
      (input)="raw.set(field.value)"
      [attr.aria-invalid]="!!error()"
      aria-describedby="epoch-value-error"
    />
    @if (error()) {
      <p id="epoch-value-error" role="alert">{{ error() }}</p>
    }
    <fieldset>
      <legend>Đơn vị</legend>
      @for (m of modes; track m.value) {
        <label class="choice"
          ><input
            type="radio"
            name="epoch-mode"
            [value]="m.value"
            [checked]="mode() === m.value"
            (change)="mode.set(m.value)"
          />
          {{ m.label }}</label
        >
      }
    </fieldset>
    @if (result().options.length > 1) {
      <p role="status">
        Số chữ số không đủ để đoán đơn vị: hiển thị cả hai cách hiểu. Chọn Giây
        hoặc Mili giây để chỉ giữ một.
      </p>
    }
    @for (o of result().options; track o.unit) {
      <section class="result" [attr.data-epoch-unit]="o.unit">
        <h2>Hiểu là {{ o.unit === "seconds" ? "giây" : "mili giây" }}</h2>
        <dl>
          <dt>ISO 8601 (UTC)</dt>
          <dd>
            <code>{{ o.iso }}</code>
          </dd>
          <dt>Giờ địa phương</dt>
          <dd>{{ o.local }} — múi giờ {{ o.timeZone }}</dd>
        </dl>
      </section>
    }
  </app-tool-page>`,
  styles: [
    `
      [nbInput] {
        --input-medium-max-width: 100%;
      }
      fieldset {
        border: 0;
        padding: 0;
        margin-block: var(--pt-space-4);
        display: flex;
        flex-wrap: wrap;
        gap: var(--pt-space-4);
      }
      legend {
        padding: 0;
        margin-block-end: var(--pt-space-2);
      }
      .result {
        padding: var(--pt-space-4);
        border: 1px solid var(--pt-border);
        border-radius: var(--pt-radius);
        margin-block: var(--pt-space-3);
      }
      dd {
        margin: 0 0 var(--pt-space-2);
        overflow-wrap: anywhere;
      }
    `,
  ],
})
export class EpochPageComponent {
  readonly modes: readonly {
    readonly value: EpochMode;
    readonly label: string;
  }[] = [
    { value: "auto", label: "Tự động" },
    { value: "seconds", label: "Giây" },
    { value: "milliseconds", label: "Mili giây" },
  ];
  readonly raw = signal("");
  readonly mode = signal<EpochMode>("auto");
  private readonly timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  readonly result = computed(() =>
    this.raw().trim()
      ? interpretEpoch(this.raw(), this.mode(), this.timeZone)
      : { options: [] },
  );
  readonly error = computed(() => this.result().error ?? "");
}
