import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { NbButtonModule, NbInputModule } from "@nebular/theme";
import { CopyCodeComponent } from "../../shared/copy-code.component";
import { ToolPageComponent } from "../../shared/tool-page.component";
import { ColorToolsManagement } from "./color-tools.management";

/** /tools/color-tools — FR-23. Colors reach the styles only as strings built from parsed numbers. */
@Component({
  selector: "app-color-tools-page",
  imports: [
    ToolPageComponent,
    CopyCodeComponent,
    NbButtonModule,
    NbInputModule,
  ],
  providers: [ColorToolsManagement],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-tool-page title="Màu sắc">
    <div class="pt-form pt-form--wide">
      <div class="pt-field-row">
        @for (f of fields; track f.id) {
          <div class="pt-field">
            <label [for]="f.id">{{ f.label }}</label>
            <div class="pt-inline-control">
              <input
                #picker
                type="color"
                [value]="f.field.picker()"
                (input)="f.field.set(picker.value.toUpperCase())"
                [attr.aria-label]="'Chọn ' + f.label.toLowerCase()"
              />
              <input
                #box
                nbInput
                [id]="f.id"
                autocomplete="off"
                spellcheck="false"
                [value]="f.field.text()"
                (input)="f.field.set(box.value)"
                [attr.aria-invalid]="!!f.field.error()"
                [attr.aria-describedby]="f.id + '-error'"
              />
            </div>
            @if (f.field.error()) {
              <p [id]="f.id + '-error'" role="alert">{{ f.field.error() }}</p>
            }
            @if (f.field.clipped()) {
              <p class="hint">
                Màu này nằm ngoài sRGB, độ rực đã được giảm để hiển thị được.
              </p>
            }
          </div>
        }
      </div>
      <div class="pt-actions">
        <button nbButton type="button" (click)="state.swap()">
          Đổi chữ và nền
        </button>
        <span class="hint"
          >Nhận HEX, rgb(), hsl(), oklch(), có độ trong suốt.</span
        >
      </div>
    </div>

    <h2>Mã màu chính</h2>
    <div class="formats">
      @for (f of state.formats(); track f.label) {
        <app-copy-code [label]="f.label" [rows]="1" [value]="f.value" />
      }
    </div>

    <h2>Độ tương phản chữ trên nền</h2>
    <div class="pt-split">
      <div
        class="sample"
        [style.color]="state.mainCss()"
        [style.background-color]="state.backgroundCss()"
      >
        <p class="large">Chữ lớn 24px</p>
        <p>Chữ thường 15px: Trăm năm trong cõi người ta.</p>
      </div>
      <div class="pt-stack">
        <p role="status" data-contrast>
          Tỷ lệ <strong class="ratio">{{ state.contrast().text }}:1</strong>
        </p>
        <ul class="checks">
          @for (c of state.contrast().checks; track c.label) {
            <li>
              <span>{{ c.label }}</span>
              <strong [class.fail]="!c.pass">{{
                c.pass ? "Đạt" : "Không đạt"
              }}</strong>
            </li>
          }
        </ul>
        <p class="hint">
          Theo WCAG 2. Chữ lớn là từ 24px, hoặc từ 18,66px in đậm.
        </p>
      </div>
    </div>

    <h2>Dải sắc độ</h2>
    <ol class="shades">
      @for (s of state.shades(); track s.step) {
        <li [style.background-color]="s.hex" [style.color]="s.ink">
          <span>{{ s.step }}</span>
          <span>{{ s.hex }}</span>
          @if (s.isBase) {
            <span>Màu chính</span>
          }
        </li>
      }
    </ol>
    <app-copy-code label="Biến CSS" [rows]="6" [value]="state.shadesCss()" />
  </app-tool-page>`,
  styles: [
    `
      input[type="color"] {
        flex: none;
        width: 3rem;
        height: var(--pt-control-height);
        padding: 2px;
        background: var(--pt-surface);
        border: 1px solid var(--pt-border-strong);
        border-radius: var(--pt-radius);
        cursor: pointer;
      }
      .formats {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr));
        gap: var(--pt-space-3) var(--pt-space-4);
      }
      .sample {
        padding: var(--pt-space-5);
        border: 1px solid var(--pt-border);
        border-radius: var(--pt-radius);
      }
      .sample p {
        margin: 0;
        color: inherit;
      }
      .sample .large {
        margin-block-end: var(--pt-space-2);
        font-size: var(--pt-text-xl);
      }
      .ratio {
        font-size: var(--pt-text-xl);
      }
      .checks,
      .shades {
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .checks li {
        display: flex;
        justify-content: space-between;
        gap: var(--pt-space-3);
        padding-block: var(--pt-space-1);
        border-block-end: 1px solid var(--pt-border);
      }
      .checks strong {
        flex: none;
        color: var(--pt-success);
      }
      .checks .fail {
        color: var(--pt-danger);
      }
      .shades {
        display: grid;
        grid-template-columns: repeat(11, minmax(0, 1fr));
        margin-block-end: var(--pt-space-4);
        border: 1px solid var(--pt-border);
        border-radius: var(--pt-radius);
        overflow: hidden;
      }
      .shades li {
        display: grid;
        align-content: end;
        min-height: 5.5rem;
        padding: var(--pt-space-2);
        font-size: var(--pt-text-sm);
      }
      @media (max-width: 900px) {
        .shades {
          grid-template-columns: minmax(0, 1fr);
        }
        .shades li {
          display: flex;
          justify-content: space-between;
          min-height: 0;
        }
      }
    `,
  ],
})
export class ColorToolsPageComponent {
  readonly state = inject(ColorToolsManagement);
  readonly fields = [
    { id: "color-main", label: "Màu chính (màu chữ)", field: this.state.main },
    { id: "color-background", label: "Màu nền", field: this.state.background },
  ];
}
