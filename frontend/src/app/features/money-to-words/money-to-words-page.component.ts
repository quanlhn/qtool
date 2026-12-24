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
import { CopyCodeComponent } from "../../shared/copy-code.component";
import { ToolPageComponent } from "../../shared/tool-page.component";
import {
  DEFAULT_STYLE,
  MoneyOptions,
  groupDigits,
  moneyToWords,
  parseAmount,
} from "./services/vietnamese-number";

/** /tools/money-to-words — FR-27. */
@Component({
  selector: "app-money-to-words-page",
  imports: [
    ToolPageComponent,
    CopyCodeComponent,
    NbCheckboxModule,
    NbInputModule,
    NbRadioModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-tool-page title="Đọc số tiền thành chữ">
    <div class="pt-form">
      <div class="pt-field-row">
        <div class="pt-field">
          <label for="money-amount">Số tiền</label>
          <input
            #amount
            id="money-amount"
            nbInput
            inputmode="numeric"
            autocomplete="off"
            placeholder="1.250.000"
            [value]="text()"
            (input)="text.set(amount.value)"
            [attr.aria-invalid]="!!error()"
            aria-describedby="money-amount-error"
          />
          @if (error()) {
            <p id="money-amount-error" role="alert">{{ error() }}</p>
          }
        </div>
        <div class="pt-field">
          <label for="money-unit">Đơn vị (có thể để trống)</label>
          <input
            #unit
            id="money-unit"
            nbInput
            autocomplete="off"
            maxlength="40"
            [value]="options().unit"
            (input)="set({ unit: unit.value })"
          />
        </div>
      </div>
      <nb-checkbox
        [checked]="options().even"
        (checkedChange)="set({ even: $event })"
        >Thêm chữ “chẵn” ở cuối</nb-checkbox
      >
      <div class="pt-field-row">
        @for (c of choices; track c.key) {
          <fieldset class="pt-field">
            <legend>{{ c.label }}</legend>
            <nb-radio-group
              class="pt-radio-row"
              [name]="'money-' + c.key"
              [value]="options()[c.key]"
              (valueChange)="setStyle(c.key, $event)"
            >
              @for (v of c.values; track v) {
                <nb-radio [value]="v">{{ v }}</nb-radio>
              }
            </nb-radio-group>
          </fieldset>
        }
      </div>
    </div>
    @if (words()) {
      <p role="status" class="words" data-money-words>{{ words() }}</p>
      <div class="copies">
        <app-copy-code
          label="Viết hoa chữ đầu"
          [rows]="2"
          [value]="words()"
        />
        <app-copy-code label="IN HOA" [rows]="2" [value]="upper()" />
        <app-copy-code label="Số đã phân nhóm" [rows]="1" [value]="grouped()" />
      </div>
    }
  </app-tool-page>`,
  styles: [
    `
      .words {
        max-width: 44rem;
        margin-block: var(--pt-space-4);
        padding: var(--pt-space-4);
        color: var(--pt-accent-hover);
        background: var(--pt-accent-soft);
        border-radius: var(--pt-radius-lg);
        font-size: var(--pt-text-lg);
        font-weight: 600;
      }
      .copies {
        display: grid;
        gap: var(--pt-space-3);
        max-width: 44rem;
      }
    `,
  ],
})
export class MoneyToWordsPageComponent {
  readonly choices = [
    { key: "zeroTen", label: "105 đọc là", values: ["linh", "lẻ"] },
    { key: "thousand", label: "1.000 đọc là", values: ["nghìn", "ngàn"] },
    { key: "four", label: "24 đọc là", values: ["tư", "bốn"] },
  ] as const;
  readonly text = signal("");
  readonly options = signal<MoneyOptions>({
    ...DEFAULT_STYLE,
    unit: "đồng",
    even: false,
  });
  private readonly amount = computed(() =>
    this.text().trim() ? parseAmount(this.text()) : null,
  );
  readonly error = computed(() => {
    const a = this.amount();
    return a && !a.ok ? a.error : "";
  });
  readonly words = computed(() => {
    const a = this.amount();
    return a?.ok ? moneyToWords(a, this.options()) : "";
  });
  readonly upper = computed(() => this.words().toLocaleUpperCase("vi"));
  readonly grouped = computed(() => {
    const a = this.amount();
    return a?.ok ? (a.negative ? "-" : "") + groupDigits(a.digits) : "";
  });
  set(change: Partial<MoneyOptions>): void {
    this.options.update((o) => ({ ...o, ...change }));
  }
  setStyle(key: keyof typeof DEFAULT_STYLE, value: string): void {
    this.set({ [key]: value });
  }
}
