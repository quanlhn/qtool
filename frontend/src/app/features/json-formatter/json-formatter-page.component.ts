import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import {
  NbButtonModule,
  NbCheckboxModule,
  NbInputModule,
  NbRadioModule,
} from "@nebular/theme";
import { CopyCodeComponent } from "../../shared/copy-code.component";
import { ToolPageComponent } from "../../shared/tool-page.component";
import { JsonFormatterManagement } from "./json-formatter.management";

/** /tools/json-formatter — FR-18. */
@Component({
  selector: "app-json-formatter-page",
  imports: [
    ToolPageComponent,
    CopyCodeComponent,
    NbButtonModule,
    NbCheckboxModule,
    NbInputModule,
    NbRadioModule,
  ],
  providers: [JsonFormatterManagement],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-tool-page title="JSON">
    <div class="pt-split">
      <div class="pt-form pt-form--wide">
        <div class="pt-field">
          <label for="json-input">Nội dung JSON</label>
          <textarea
            #box
            id="json-input"
            class="pt-editor"
            nbInput
            fullWidth
            rows="14"
            spellcheck="false"
            autocomplete="off"
            [value]="state.input()"
            (input)="state.edit(box.value)"
            (keydown.control.enter)="state.run('format')"
            [attr.aria-invalid]="!!state.message()"
            aria-describedby="json-input-error json-input-hint"
          ></textarea>
          <p id="json-input-hint" class="hint">
            Ctrl+Enter để định dạng. Xử lý trên trình duyệt, không gửi đi.
          </p>
          @if (state.message()) {
            <div id="json-input-error" role="alert" class="problem">
              <p>{{ state.message() }}</p>
              @if (state.error(); as e) {
                <pre>{{ e.excerpt }}</pre>
                <button
                  nbButton
                  size="small"
                  type="button"
                  (click)="goTo(box, e.offset)"
                >
                  Tới vị trí lỗi
                </button>
              }
            </div>
          }
        </div>
        <fieldset class="pt-field">
          <legend>Thụt lề</legend>
          <nb-radio-group
            class="pt-radio-row"
            name="json-indent"
            [value]="state.indent()"
            (valueChange)="state.setIndent($event)"
          >
            <nb-radio value="2">2 dấu cách</nb-radio>
            <nb-radio value="4">4 dấu cách</nb-radio>
            <nb-radio value="tab">Tab</nb-radio>
          </nb-radio-group>
        </fieldset>
        <nb-checkbox
          [checked]="state.sortKeys()"
          (checkedChange)="state.setSortKeys($event)"
          >Sắp xếp khóa A→Z ở mọi cấp</nb-checkbox
        >
        <div class="pt-actions">
          <button
            nbButton
            status="primary"
            type="button"
            (click)="state.run('format')"
          >
            Định dạng
          </button>
          <button nbButton type="button" (click)="state.run('minify')">
            Thu gọn
          </button>
          <button nbButton type="button" (click)="state.run('check')">
            Kiểm tra
          </button>
        </div>
      </div>
      <div class="pt-stack" aria-live="polite">
        @if (state.outcome(); as r) {
          <p role="status" data-json-summary>{{ r.summary }}</p>
          @if (r.duplicates.length) {
            <div class="warning">
              <p>
                Có khóa bị lặp trong cùng một đối tượng, nhiều thư viện chỉ giữ
                giá trị cuối:
              </p>
              <ul>
                @for (d of r.duplicates; track $index) {
                  <li>{{ d }}</li>
                }
              </ul>
            </div>
          }
          @if (r.action !== "check") {
            <app-copy-code
              label="Kết quả"
              fileName="ket-qua.json"
              [rows]="18"
              [value]="r.text"
            />
          }
        } @else {
          <p class="hint">Kết quả hiển thị ở đây sau khi chọn một thao tác.</p>
        }
      </div>
    </div>
  </app-tool-page>`,
  styles: [
    `
      .problem {
        padding: var(--pt-space-3);
        background: var(--pt-danger-soft);
        border-radius: var(--pt-radius);
      }
      .problem p {
        margin: 0 0 var(--pt-space-2);
      }
      pre {
        margin: 0 0 var(--pt-space-2);
        overflow-x: auto;
      }
      .warning {
        padding: var(--pt-space-3);
        background: var(--pt-warning-soft);
        border-radius: var(--pt-radius);
      }
      ul {
        margin: var(--pt-space-2) 0 0;
        padding-inline-start: var(--pt-space-5);
        overflow-wrap: anywhere;
      }
    `,
  ],
})
export class JsonFormatterPageComponent {
  readonly state = inject(JsonFormatterManagement);
  goTo(box: HTMLTextAreaElement, offset: number): void {
    box.focus();
    box.setSelectionRange(offset, Math.min(offset + 1, box.value.length));
  }
}
