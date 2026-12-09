import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { NbButtonModule, NbInputModule } from "@nebular/theme";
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
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-tool-page title="Sinh địa chỉ mẫu">
    <fieldset>
      <legend>Loại địa chỉ</legend>
      <label
        ><input
          type="radio"
          name="address-kind"
          value="mac"
          [checked]="kind() === 'mac'"
          (change)="kind.set('mac')"
        />
        MAC (unicast, quản trị cục bộ)</label
      >
      <label
        ><input
          type="radio"
          name="address-kind"
          value="ipv6"
          [checked]="kind() === 'ipv6'"
          (change)="kind.set('ipv6')"
        />
        IPv6 (dải tài liệu 2001:db8::/32)</label
      >
    </fieldset>
    <label for="address-count">Số lượng (1–100)</label>
    <div class="actions">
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
    @if (addresses().length) {
      <p role="status" data-address-count>
        {{ addresses().length }} địa chỉ
        {{ lastKind() === "mac" ? "MAC" : "IPv6" }}
      </p>
      <app-copy-code
        label="Danh sách địa chỉ"
        [value]="addresses().join('\\n')"
      />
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
        display: flex;
        flex-wrap: wrap;
        gap: var(--pt-space-4);
        margin-block-end: var(--pt-space-4);
      }
      legend {
        padding: 0;
        margin-block-end: var(--pt-space-2);
      }
      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: var(--pt-space-3);
        margin-block: var(--pt-space-2);
      }
      input[nbInput] {
        max-width: 8rem;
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
  /** A bad count shows the error and keeps the previous batch (FR-14-G01). */
  generate(): void {
    const r = generateAddresses(this.kind(), this.countText());
    this.error.set(r.error ?? "");
    if (r.addresses) {
      this.addresses.set(r.addresses);
      this.lastKind.set(this.kind());
    }
  }
}
