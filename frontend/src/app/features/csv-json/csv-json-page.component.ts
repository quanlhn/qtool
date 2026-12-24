import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import {
  NbButtonModule,
  NbCheckboxModule,
  NbInputModule,
  NbRadioModule,
} from "@nebular/theme";
import { CopyCodeComponent } from "../../shared/copy-code.component";
import { downloadBlob } from "../../shared/download";
import { FileDropZoneComponent } from "../../shared/file-drop-zone.component";
import { ToolPageComponent } from "../../shared/tool-page.component";
import { CsvJsonManagement } from "./csv-json.management";

/** /tools/csv-json — FR-28. */
@Component({
  selector: "app-csv-json-page",
  imports: [
    ToolPageComponent,
    CopyCodeComponent,
    FileDropZoneComponent,
    NbButtonModule,
    NbCheckboxModule,
    NbInputModule,
    NbRadioModule,
  ],
  providers: [CsvJsonManagement],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-tool-page title="CSV và JSON">
    <div class="pt-stack">
      <div class="pt-form pt-form--wide">
        <fieldset class="pt-field">
          <legend>Chiều chuyển</legend>
          <nb-radio-group
            class="pt-radio-row"
            name="csv-direction"
            [value]="state.direction()"
            (valueChange)="state.setDirection($event)"
          >
            <nb-radio value="csv-json">CSV sang JSON</nb-radio>
            <nb-radio value="json-csv">JSON sang CSV</nb-radio>
          </nb-radio-group>
        </fieldset>
        <app-file-drop-zone
          accept=".csv,.tsv,.txt,.json,text/csv,application/json"
          buttonLabel="Mở tệp"
          [compact]="true"
          (filesSelected)="state.open($event)"
        >
          <span>Thả một tệp CSV/JSON vào đây (tối đa 5 MB) hoặc dán bên dưới.</span>
        </app-file-drop-zone>
        <div class="pt-field">
          <label for="csv-input">{{
            state.direction() === "csv-json" ? "Nội dung CSV" : "Nội dung JSON"
          }}</label>
          <textarea
            #box
            id="csv-input"
            class="pt-editor"
            nbInput
            fullWidth
            rows="8"
            spellcheck="false"
            autocomplete="off"
            [value]="state.input()"
            (input)="state.edit(box.value)"
            (keydown.control.enter)="state.convert()"
            [attr.aria-invalid]="!!state.error()"
            aria-describedby="csv-error csv-hint"
          ></textarea>
          @if (state.error()) {
            <p id="csv-error" role="alert">{{ state.error() }}</p>
          }
          <p id="csv-hint" class="hint">
            Ctrl+Enter để chuyển. Xử lý trên trình duyệt, không gửi đi.
          </p>
        </div>
        @if (state.direction() === "csv-json") {
          <fieldset class="pt-field">
            <legend>Dấu ngăn cách</legend>
            <nb-radio-group
              class="pt-radio-row"
              name="csv-read-delimiter"
              [value]="state.readDelimiter()"
              (valueChange)="setReadDelimiter($event)"
            >
              <nb-radio value="auto">Tự nhận</nb-radio>
              @for (d of delimiters; track d.value) {
                <nb-radio [value]="d.value">{{ d.label }}</nb-radio>
              }
            </nb-radio-group>
          </fieldset>
          <nb-checkbox
            [checked]="state.hasHeader()"
            (checkedChange)="setFlag('hasHeader', $event)"
            >Dòng đầu là tên cột</nb-checkbox
          >
          <nb-checkbox
            [checked]="state.inferTypes()"
            (checkedChange)="setFlag('inferTypes', $event)"
            >Đổi ô số, true/false, ô trống thành kiểu JSON (giữ mã có số 0 ở
            đầu)</nb-checkbox
          >
        } @else {
          <fieldset class="pt-field">
            <legend>Dấu ngăn cách</legend>
            <nb-radio-group
              class="pt-radio-row"
              name="csv-write-delimiter"
              [value]="state.writeDelimiter()"
              (valueChange)="setWriteDelimiter($event)"
            >
              @for (d of delimiters; track d.value) {
                <nb-radio [value]="d.value">{{ d.label }}</nb-radio>
              }
            </nb-radio-group>
            <p class="hint">
              Excel cài tiếng Việt tách cột bằng dấu chấm phẩy, Excel cài tiếng
              Anh bằng dấu phẩy. Nếu mọi dữ liệu dồn vào một cột, hãy chọn dấu
              còn lại.
            </p>
          </fieldset>
          <nb-checkbox
            [checked]="state.guard()"
            (checkedChange)="setFlag('guard', $event)"
            >Thêm dấu ' trước ô bắt đầu bằng = + - @ để Excel không chạy như công
            thức</nb-checkbox
          >
        }
        <div class="pt-actions">
          <button
            nbButton
            status="primary"
            type="button"
            (click)="state.convert()"
          >
            Chuyển
          </button>
        </div>
      </div>
      @if (state.outcome(); as o) {
        <p role="status" data-csv-summary>{{ o.summary }}</p>
        @for (w of o.warnings; track w) {
          <p class="warning">{{ w }}</p>
        }
        @if (state.preview(); as p) {
          <div
            class="scroll-region preview"
            tabindex="0"
            role="region"
            aria-label="Bảng xem trước"
          >
            <table class="pt-table">
              <thead>
                <tr>
                  @for (h of p.headers; track $index) {
                    <th scope="col">{{ h }}</th>
                  }
                </tr>
              </thead>
              <tbody>
                @for (r of p.rows; track $index) {
                  <tr>
                    @for (c of r; track $index) {
                      <td>{{ c }}</td>
                    }
                  </tr>
                }
              </tbody>
            </table>
          </div>
          @if (p.note) {
            <p class="hint">{{ p.note }}</p>
          }
        }
        <app-copy-code
          [label]="state.direction() === 'csv-json' ? 'JSON' : 'CSV'"
          [rows]="12"
          [value]="o.text"
        />
        <div class="pt-actions">
          <button nbButton type="button" (click)="download(o.text)">
            Tải tệp
            {{ state.direction() === "csv-json" ? "JSON" : "CSV (mở bằng Excel)" }}
          </button>
        </div>
      }
    </div>
  </app-tool-page>`,
  styles: [
    `
      .preview {
        max-height: 24rem;
        overflow: auto;
      }
      td,
      th {
        max-width: 20rem;
        overflow-wrap: anywhere;
        white-space: pre-wrap;
        min-width: 5rem;
      }
      th {
        position: sticky;
        top: 0;
      }
      .warning {
        padding: var(--pt-space-3);
        background: var(--pt-warning-soft);
        border-radius: var(--pt-radius);
      }
    `,
  ],
})
export class CsvJsonPageComponent {
  readonly state = inject(CsvJsonManagement);
  readonly delimiters = [
    { value: ",", label: "Phẩy ," },
    { value: ";", label: "Chấm phẩy ;" },
    { value: "\t", label: "Tab" },
    { value: "|", label: "Gạch đứng |" },
  ];
  setReadDelimiter(value: ReturnType<typeof this.state.readDelimiter>): void {
    this.state.option(() => this.state.readDelimiter.set(value));
  }
  setWriteDelimiter(value: ReturnType<typeof this.state.writeDelimiter>): void {
    this.state.option(() => this.state.writeDelimiter.set(value));
  }
  setFlag(name: "hasHeader" | "inferTypes" | "guard", value: boolean): void {
    this.state.option(() => this.state[name].set(value));
  }
  download(text: string): void {
    if (this.state.direction() === "csv-json")
      downloadBlob(new Blob([text], { type: "application/json" }), "du-lieu.json");
    // The BOM makes Excel read Vietnamese correctly.
    else
      downloadBlob(
        new Blob(["\uFEFF", text], { type: "text/csv;charset=utf-8" }),
        "du-lieu.csv",
      );
  }
}
