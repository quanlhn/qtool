import {
  ChangeDetectionStrategy,
  Component,
  computed,
  signal,
} from "@angular/core";
import { NbInputModule, NbRadioModule } from "@nebular/theme";
import { ToolPageComponent } from "../../shared/tool-page.component";
import { EpochMode, interpretEpoch } from "./services/epoch";
import { CopyButtonComponent } from "../../shared/copy-button.component";

@Component({
  selector: "app-epoch-page",
  imports: [
    ToolPageComponent,
    CopyButtonComponent,
    NbInputModule,
    NbRadioModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-tool-page title="Tra epoch">
    <div class="pt-form">
      <div class="pt-field">
        <label for="epoch-value">Số epoch (số nguyên, có thể âm)</label>
        <input
          #field
          id="epoch-value"
          nbInput
          fullWidth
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
      </div>
      <fieldset class="pt-field">
        <legend>Đơn vị</legend>
        <nb-radio-group
          class="pt-radio-row"
          name="epoch-mode"
          [value]="mode()"
          (valueChange)="mode.set($event)"
        >
          @for (m of modes; track m.value) {
            <nb-radio [value]="m.value">{{ m.label }}</nb-radio>
          }
        </nb-radio-group>
      </fieldset>
    </div>
    @if (result().options.length > 1) {
      <p role="status" class="hint">
        Số chữ số không đủ để đoán đơn vị: hiển thị cả hai cách hiểu. Chọn Giây
        hoặc Mili giây để chỉ giữ một.
      </p>
    }
    <div class="results">
      @for (o of result().options; track o.unit) {
        <section class="result" [attr.data-epoch-unit]="o.unit">
          <h2>Hiểu là {{ o.unit === "seconds" ? "giây" : "mili giây" }}</h2>
          <dl>
            <dt>ISO 8601 (UTC)</dt>
            <dd>
              <code>{{ o.iso }}</code><app-copy-button
                label="giờ UTC"
                [value]="o.iso"
              />
            </dd>
            <dt>Giờ địa phương</dt>
            <dd>
              {{ o.local }}, múi giờ {{ o.timeZone
              }}<app-copy-button label="giờ địa phương" [value]="o.local" />
            </dd>
          </dl>
        </section>
      }
    </div>
  </app-tool-page>`,
  styles: [
    `
      .hint {
        max-width: 44rem;
        margin-block: var(--pt-space-4) 0;
        color: var(--pt-text-muted);
      }
      .results {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr));
        gap: var(--pt-space-4);
        max-width: 44rem;
        margin-block-start: var(--pt-space-4);
      }
      .result {
        padding: var(--pt-space-4);
        background: var(--pt-surface);
        border: 1px solid var(--pt-border);
        border-inline-start: 3px solid var(--pt-accent);
        border-radius: var(--pt-radius-lg);
      }
      h2 {
        margin: 0 0 var(--pt-space-3);
        font-size: var(--pt-text-base);
      }
      dl {
        display: grid;
        grid-template-columns: max-content minmax(0, 1fr);
        gap: var(--pt-space-2) var(--pt-space-4);
        margin: 0;
      }
      dt {
        color: var(--pt-text-muted);
        font-size: var(--pt-text-sm);
      }
      dd {
        margin: 0;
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
