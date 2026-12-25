import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
} from "@angular/core";
import { NbButtonModule, NbInputModule, NbRadioModule } from "@nebular/theme";
import { CopyCodeComponent } from "../../shared/copy-code.component";
import { downloadBlob } from "../../shared/download";
import { ToolPageComponent } from "../../shared/tool-page.component";
import { QR_KINDS, QrCodeManagement } from "./qr-code.management";
import { qrPng, qrSvg } from "./services/qr-image";

/** /tools/qr-code — FR-30. */
@Component({
  selector: "app-qr-code-page",
  imports: [
    ToolPageComponent,
    CopyCodeComponent,
    NbButtonModule,
    NbInputModule,
    NbRadioModule,
  ],
  providers: [QrCodeManagement],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-tool-page title="Mã QR">
    <div class="pt-form pt-form--wide pt-split">
      <div class="pt-stack">
        <fieldset class="pt-field">
          <legend>Loại mã</legend>
          <nb-radio-group
            class="pt-radio-row"
            name="qr-kind"
            [value]="state.kind()"
            (valueChange)="state.kind.set($event)"
          >
            @for (k of kinds; track k.id) {
              <nb-radio [value]="k.id">{{ k.label }}</nb-radio>
            }
          </nb-radio-group>
        </fieldset>
        @for (f of state.fields(); track f.id) {
          @if (f.type === "checkbox") {
            <label class="check"
              ><input
                #check
                type="checkbox"
                [id]="'qr-' + f.id"
                [checked]="!!state.values()[f.id]"
                (change)="state.set(f.id, check.checked ? '1' : '')"
              />
              {{ f.label }}</label
            >
          } @else {
            <div class="pt-field">
              <label [for]="'qr-' + f.id">{{ f.label }}</label>
              @if (f.type === "select") {
                <select
                  #choice
                  [id]="'qr-' + f.id"
                  [attr.aria-invalid]="!!state.errors()[f.id]"
                  [attr.aria-describedby]="'qr-' + f.id + '-note'"
                  (change)="state.set(f.id, choice.value)"
                >
                  @for (o of f.options; track o.value) {
                    <option
                      [value]="o.value"
                      [selected]="o.value === state.values()[f.id]"
                    >
                      {{ o.label }}
                    </option>
                  }
                </select>
              } @else if (f.type === "textarea") {
                <textarea
                  #box
                  nbInput
                  fullWidth
                  rows="5"
                  [id]="'qr-' + f.id"
                  [value]="state.values()[f.id]"
                  [attr.aria-invalid]="!!state.errors()[f.id]"
                  [attr.aria-describedby]="'qr-' + f.id + '-note'"
                  (input)="state.set(f.id, box.value)"
                ></textarea>
              } @else {
                <input
                  #box
                  nbInput
                  fullWidth
                  autocomplete="off"
                  spellcheck="false"
                  [id]="'qr-' + f.id"
                  [attr.inputmode]="f.inputMode ?? null"
                  [placeholder]="f.example ? 'ví dụ: ' + f.example : ''"
                  [value]="state.values()[f.id]"
                  [attr.aria-invalid]="!!state.errors()[f.id]"
                  [attr.aria-describedby]="'qr-' + f.id + '-note'"
                  (input)="state.set(f.id, box.value)"
                />
              }
              <div [id]="'qr-' + f.id + '-note'">
                @if (state.errors()[f.id]; as e) {
                  <p role="alert">{{ e }}</p>
                } @else if (f.hint) {
                  <p class="hint">{{ f.hint }}</p>
                }
              </div>
            </div>
          }
        }
      </div>
      <section class="pt-stack" aria-label="Mã QR">
        @if (state.image(); as image) {
          <svg
            class="code"
            role="img"
            aria-label="Mã QR xem trước"
            shape-rendering="crispEdges"
            [attr.viewBox]="'0 0 ' + image.size + ' ' + image.size"
          >
            <path [attr.d]="image.path" />
          </svg>
          @if (state.transfer()) {
            <p class="check-name">
              <strong>{{ state.transfer() }}</strong> Mã này chỉ chép lại những
              gì bạn nhập. Quét thử bằng app ngân hàng và
              <strong>đối chiếu tên người nhận</strong> trước khi chuyển tiền
              hoặc in mã.
            </p>
          }
          <div class="pt-actions">
            <button nbButton status="primary" type="button" (click)="savePng()">
              Tải PNG</button
            ><button nbButton type="button" (click)="saveSvg()">Tải SVG</button>
          </div>
          @if (message()) {
            <p role="alert">{{ message() }}</p>
          }
          @if (state.dense()) {
            <p class="hint">
              Nội dung dài nên ô vuông nhỏ. Hãy in to hoặc rút ngắn nội dung.
            </p>
          }
          <details>
            <summary>Nội dung trong mã</summary>
            <app-copy-code
              label="Nội dung mã"
              [rows]="4"
              [value]="state.content()"
            />
          </details>
        } @else {
          <p class="empty">Nhập nội dung để tạo mã.</p>
        }
        <p class="hint">
          Mã được tạo trên trình duyệt, không gửi đi đâu và không có hạn dùng.
        </p>
      </section>
    </div>
  </app-tool-page>`,
  styles: [
    `
      p {
        margin: 0;
      }
      select {
        width: 100%;
        min-width: 0;
        padding: var(--pt-space-2);
      }
      .check {
        display: flex;
        align-items: center;
        gap: var(--pt-space-2);
      }
      /* Always black on white: scanners expect it, whatever the theme. */
      .code {
        width: 100%;
        max-width: 20rem;
        background: #fff;
        border: 1px solid var(--pt-border);
      }
      .check-name {
        padding: var(--pt-space-3);
        background: var(--pt-warning-soft);
        border-radius: var(--pt-radius);
      }
      .check-name strong:first-child {
        display: block;
      }
      .empty {
        display: grid;
        place-items: center;
        max-width: 20rem;
        aspect-ratio: 1;
        color: var(--pt-text-muted);
        border: 1px dashed var(--pt-border-strong);
      }
      summary {
        cursor: pointer;
      }
      [role="alert"] {
        color: var(--pt-danger);
      }
      @media (max-width: 600px) {
        .empty {
          aspect-ratio: auto;
          padding: var(--pt-space-5);
        }
      }
    `,
  ],
})
export class QrCodePageComponent {
  readonly state = inject(QrCodeManagement);
  readonly kinds = QR_KINDS;
  readonly message = signal("");
  async savePng(): Promise<void> {
    const image = this.state.image();
    if (!image) return;
    this.message.set("");
    try {
      downloadBlob(await qrPng(image), "ma-qr.png");
    } catch {
      this.message.set("Không tạo được ảnh PNG. Hãy tải SVG.");
    }
  }
  saveSvg(): void {
    const image = this.state.image();
    if (image)
      downloadBlob(
        new Blob([qrSvg(image)], { type: "image/svg+xml" }),
        "ma-qr.svg",
      );
  }
}
