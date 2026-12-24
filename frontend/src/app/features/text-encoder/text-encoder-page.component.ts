import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import {
  NbButtonModule,
  NbCheckboxModule,
  NbInputModule,
  NbRadioModule,
} from "@nebular/theme";
import { CopyCodeComponent } from "../../shared/copy-code.component";
import { ToolPageComponent } from "../../shared/tool-page.component";
import { TextEncoderManagement } from "./text-encoder.management";

/** /tools/text-encoder — FR-20. */
@Component({
  selector: "app-text-encoder-page",
  imports: [
    ToolPageComponent,
    CopyCodeComponent,
    NbButtonModule,
    NbCheckboxModule,
    NbInputModule,
    NbRadioModule,
  ],
  providers: [TextEncoderManagement],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-tool-page title="Mã hóa văn bản">
    <div class="pt-form">
      <fieldset class="pt-field">
        <legend>Công cụ</legend>
        <nb-radio-group
          class="pt-radio-row"
          name="encoder-tool"
          [value]="state.tool()"
          (valueChange)="state.select($event)"
        >
          <nb-radio value="base64">Base64</nb-radio>
          <nb-radio value="url">URL</nb-radio>
          <nb-radio value="hash">Hash SHA</nb-radio>
          <nb-radio value="uuid">UUID</nb-radio>
        </nb-radio-group>
      </fieldset>
      @if (state.tool() === "uuid") {
        <fieldset class="pt-field">
          <legend>Phiên bản</legend>
          <nb-radio-group
            class="pt-radio-row"
            name="uuid-version"
            [value]="state.uuidVersion()"
            (valueChange)="state.uuidVersion.set($event)"
          >
            <nb-radio value="v4">v4 (ngẫu nhiên)</nb-radio>
            <nb-radio value="v7">v7 (sắp xếp được theo thời gian)</nb-radio>
          </nb-radio-group>
        </fieldset>
        <div class="pt-field">
          <label for="uuid-count">Số lượng (1–100)</label>
          <div class="pt-inline-control">
            <input
              #count
              id="uuid-count"
              nbInput
              inputmode="numeric"
              autocomplete="off"
              [value]="state.uuidCount()"
              (input)="state.uuidCount.set(count.value)"
              (keydown.enter)="state.generate()"
              [attr.aria-invalid]="!!state.uuidError()"
              aria-describedby="uuid-count-error"
            />
            <button
              nbButton
              status="primary"
              type="button"
              (click)="state.generate()"
            >
              Sinh UUID
            </button>
          </div>
          @if (state.uuidError()) {
            <p id="uuid-count-error" role="alert">{{ state.uuidError() }}</p>
          }
        </div>
        @if (state.uuids().length) {
          <app-copy-code
            label="Danh sách UUID"
            [rows]="8"
            [value]="state.uuids().join('\\n')"
          />
        }
      } @else {
        @if (state.tool() !== "hash") {
          <fieldset class="pt-field">
            <legend>Chiều</legend>
            <nb-radio-group
              class="pt-radio-row"
              name="encoder-direction"
              [value]="state.direction()"
              (valueChange)="state.direction.set($event)"
            >
              <nb-radio value="encode">Mã hóa</nb-radio>
              <nb-radio value="decode">Giải mã</nb-radio>
            </nb-radio-group>
          </fieldset>
        }
        <div class="pt-field">
          <label for="encoder-text">Đầu vào</label>
          <textarea
            #box
            id="encoder-text"
            class="pt-editor"
            nbInput
            fullWidth
            rows="6"
            spellcheck="false"
            autocomplete="off"
            [value]="state.text()"
            (input)="state.edit(box.value)"
            [attr.aria-invalid]="!!state.error()"
            aria-describedby="encoder-text-error"
          ></textarea>
          @if (state.error()) {
            <p id="encoder-text-error" role="alert">{{ state.error() }}</p>
          }
        </div>
        @if (state.tool() === "base64" && state.direction() === "encode") {
          <nb-checkbox
            [checked]="state.urlSafe()"
            (checkedChange)="state.urlSafe.set($event)"
            >Dạng an toàn cho URL (- _ thay + /, bỏ dấu =)</nb-checkbox
          >
        }
        @if (state.tool() === "url" && state.direction() === "encode") {
          <fieldset class="pt-field">
            <legend>Phạm vi</legend>
            <nb-radio-group
              class="pt-radio-row"
              name="url-scope"
              [value]="state.urlScope()"
              (valueChange)="state.urlScope.set($event)"
            >
              <nb-radio value="component">Một giá trị tham số</nb-radio>
              <nb-radio value="address">Cả địa chỉ (giữ : / ? & =)</nb-radio>
            </nb-radio-group>
          </fieldset>
        }
        @if (state.tool() === "url" && state.direction() === "decode") {
          <nb-checkbox
            [checked]="state.plusIsSpace()"
            (checkedChange)="state.plusIsSpace.set($event)"
            >Coi dấu + là khoảng trắng (dữ liệu biểu mẫu)</nb-checkbox
          >
        }
        @if (state.tool() === "hash") {
          <p class="hint">
            Hash tính trên byte UTF-8, xuống dòng là \\n. SHA-1 chỉ nên dùng để
            đối chiếu dữ liệu cũ, không dùng cho bảo mật.
          </p>
          @if (state.hashError()) {
            <p role="alert">{{ state.hashError() }}</p>
          }
          @for (h of state.hashes(); track h.algorithm) {
            <app-copy-code [label]="h.algorithm" [rows]="1" [value]="h.hex" />
          }
        } @else if (state.output()) {
          <app-copy-code label="Kết quả" [rows]="6" [value]="state.output()" />
          <div class="pt-actions">
            <button nbButton type="button" (click)="state.swap()">
              Đưa kết quả lên đầu vào và đổi chiều
            </button>
          </div>
        }
      }
    </div>
    <p class="hint note">
      Mọi phép chuyển đổi chạy trên trình duyệt. Base64 và mã hóa URL chỉ đổi
      cách viết, không giữ bí mật nội dung.
    </p>
  </app-tool-page>`,
  styles: [
    `
      .note {
        max-width: 44rem;
        margin-block-start: var(--pt-space-3);
      }
    `,
  ],
})
export class TextEncoderPageComponent {
  readonly state = inject(TextEncoderManagement);
}
