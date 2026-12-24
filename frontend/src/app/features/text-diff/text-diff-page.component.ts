import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import {
  NbButtonModule,
  NbCheckboxModule,
  NbInputModule,
} from "@nebular/theme";
import { CopyCodeComponent } from "../../shared/copy-code.component";
import { ErrorMessageComponent } from "../../shared/error-message.component";
import { ToolPageComponent } from "../../shared/tool-page.component";
import { TextDiffManagement } from "./text-diff.management";

/** /tools/text-diff — FR-21. */
@Component({
  selector: "app-text-diff-page",
  imports: [
    ToolPageComponent,
    CopyCodeComponent,
    ErrorMessageComponent,
    NbButtonModule,
    NbCheckboxModule,
    NbInputModule,
  ],
  providers: [TextDiffManagement],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-tool-page title="So sánh văn bản">
    <div class="pt-form pt-form--wide">
      <div class="pt-split">
        <div class="pt-field">
          <label for="diff-left">Bản gốc</label>
          <textarea
            #left
            id="diff-left"
            class="pt-editor"
            nbInput
            fullWidth
            rows="10"
            spellcheck="false"
            autocomplete="off"
            [value]="state.left()"
            (input)="state.edit('left', left.value)"
            (keydown.control.enter)="state.compare()"
          ></textarea>
        </div>
        <div class="pt-field">
          <label for="diff-right">Bản mới</label>
          <textarea
            #right
            id="diff-right"
            class="pt-editor"
            nbInput
            fullWidth
            rows="10"
            spellcheck="false"
            autocomplete="off"
            [value]="state.right()"
            (input)="state.edit('right', right.value)"
            (keydown.control.enter)="state.compare()"
          ></textarea>
        </div>
      </div>
      <div class="pt-radio-row">
        <nb-checkbox
          [checked]="state.options().ignoreSpace"
          (checkedChange)="state.setOption('ignoreSpace', $event)"
          >Bỏ qua khác biệt khoảng trắng</nb-checkbox
        >
        <nb-checkbox
          [checked]="state.options().ignoreCase"
          (checkedChange)="state.setOption('ignoreCase', $event)"
          >Bỏ qua chữ hoa/thường</nb-checkbox
        >
        <nb-checkbox
          [checked]="state.onlyChanges()"
          (checkedChange)="state.onlyChanges.set($event)"
          >Thu gọn phần giống nhau</nb-checkbox
        >
      </div>
      <div class="pt-actions">
        <button
          nbButton
          status="primary"
          type="button"
          (click)="state.compare()"
        >
          So sánh
        </button>
        <button nbButton type="button" (click)="state.swap()">
          Đổi hai bên
        </button>
        <span class="hint">Ctrl+Enter để so sánh. Xử lý trên trình duyệt.</span>
      </div>
    </div>
    @if (state.error()) {
      <app-error-message [message]="state.error()" />
    }
    @if (state.diff()) {
      <p role="status" class="summary" data-diff-summary>
        {{ state.summary() }}
      </p>
      @if (!state.identical()) {
        <div
          class="scroll-region"
          role="region"
          aria-label="Kết quả so sánh"
          tabindex="0"
        >
          <table>
            <thead class="visually-hidden">
              <tr>
                <th scope="col">Dòng ở bản gốc</th>
                <th scope="col">Dòng ở bản mới</th>
                <th scope="col">Thay đổi</th>
                <th scope="col">Nội dung</th>
              </tr>
            </thead>
            <tbody>
              @for (row of state.rows(); track $index) {
                @if (row.kind === "gap") {
                  <tr class="gap">
                    <td colspan="4">… {{ row.hidden }} dòng giống nhau …</td>
                  </tr>
                } @else {
                  <tr [class]="row.kind">
                    <td class="number">{{ row.left }}</td>
                    <td class="number">{{ row.right }}</td>
                    <td class="sign">
                      @if (row.kind === "add") {
                        <span aria-hidden="true">+</span
                        ><span class="visually-hidden">thêm</span>
                      } @else if (row.kind === "remove") {
                        <span aria-hidden="true">−</span
                        ><span class="visually-hidden">xóa</span>
                      }
                    </td>
                    <td class="text">{{ row.text }}</td>
                  </tr>
                }
              }
            </tbody>
          </table>
        </div>
        @if (state.hiddenRows()) {
          <p class="hint">
            Bảng chỉ hiển thị 3.000 dòng đầu, còn {{ state.hiddenRows() }} dòng.
            Phần sao chép bên dưới có đủ.
          </p>
        }
        <app-copy-code
          class="copy"
          label="Kết quả dạng văn bản"
          [rows]="5"
          [value]="state.text()"
        />
      }
    }
  </app-tool-page>`,
  styles: [
    `
      .summary {
        margin-block: var(--pt-space-4) var(--pt-space-3);
        font-weight: 600;
      }
      .scroll-region {
        max-height: 70vh;
        overflow: auto;
        background: var(--pt-surface);
        border: 1px solid var(--pt-border);
        border-radius: var(--pt-radius);
      }
      table {
        min-width: 100%;
        border-collapse: collapse;
        font-family: var(--pt-font-mono);
        font-size: var(--pt-text-sm);
      }
      td {
        padding: 1px var(--pt-space-2);
        vertical-align: top;
      }
      .number {
        width: 1%;
        color: var(--pt-text-muted);
        text-align: end;
        user-select: none;
      }
      .sign {
        width: 1%;
        font-weight: 600;
      }
      .text {
        white-space: pre;
        tab-size: 4;
      }
      .add {
        background: var(--pt-success-soft);
      }
      .remove {
        background: var(--pt-danger-soft);
      }
      .gap td {
        padding-block: var(--pt-space-1);
        color: var(--pt-text-muted);
        background: var(--pt-surface-muted);
      }
      .copy {
        margin-block-start: var(--pt-space-4);
      }
    `,
  ],
})
export class TextDiffPageComponent {
  readonly state = inject(TextDiffManagement);
}
