import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { NbButtonModule, NbInputModule, NbRadioModule } from "@nebular/theme";
import { ToolPageComponent } from "../../shared/tool-page.component";
import { CopyCodeComponent } from "../../shared/copy-code.component";
import { AddressKind, generateAddresses } from "./services/address-generator";

@Component({
  selector: "app-address-generator-page",
  imports: [
    ToolPageComponent,
    CopyCodeComponent,
    NbButtonModule,
    NbInputModule,
    NbRadioModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-tool-page title="Sinh địa chỉ mẫu">
    <div class="pt-form">
      <fieldset class="pt-field">
        <legend>Loại địa chỉ</legend>
        <nb-radio-group
          class="pt-radio-row"
          name="address-kind"
          [value]="kind()"
          (valueChange)="kind.set($event)"
        >
          <nb-radio value="mac">MAC (unicast, quản trị cục bộ)</nb-radio>
          <nb-radio value="ipv6">IPv6 (dải tài liệu 2001:db8::/32)</nb-radio>
        </nb-radio-group>
      </fieldset>
      <div class="pt-field">
        <label for="address-count">Số lượng (1–100)</label>
        <div class="pt-inline-control">
          <input
            #count
            id="address-count"
            nbInput
            inputmode="numeric"
            autocomplete="off"
            [value]="countText()"
            (input)="countText.set(count.value)"
            [attr.aria-invalid]="!!error()"
            aria-describedby="address-count-error"
            (keydown.enter)="generate()"
          />
          <button nbButton status="primary" type="button" (click)="generate()">
            Sinh địa chỉ
          </button>
        </div>
        @if (error()) {
          <p id="address-count-error" role="alert">{{ error() }}</p>
        }
      </div>
      @if (addresses().length) {
        <div class="pt-field">
          <p role="status" data-address-count class="count">
            {{ addresses().length }} địa chỉ
            {{ lastKind() === "mac" ? "MAC" : "IPv6" }}
          </p>
          <app-copy-code
            label="Danh sách địa chỉ"
            [rows]="8"
            [value]="addresses().join('\\n')"
          />
        </div>
      }
    </div>
  </app-tool-page>`,
  styles: [
    `
      .count {
        margin: 0;
        color: var(--pt-text-muted);
        font-size: var(--pt-text-sm);
      }
    `,
  ],
})
export class AddressGeneratorPageComponent {
  readonly kind = signal<AddressKind>("mac");
  readonly countText = signal("10");
  readonly addresses = signal<readonly string[]>([]);
  readonly lastKind = signal<AddressKind>("mac");
  readonly error = signal("");
  /** A bad count shows the error and clears the previous batch, so an old list never stands beside it (FR-14-G05). */
  generate(): void {
    const r = generateAddresses(this.kind(), this.countText());
    this.error.set(r.error ?? "");
    this.addresses.set(r.addresses ?? []);
    this.lastKind.set(this.kind());
  }
}
