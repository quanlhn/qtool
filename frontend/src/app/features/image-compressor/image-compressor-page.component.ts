import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { NbButtonModule, NbInputModule, NbRadioModule } from "@nebular/theme";
import { downloadBlob } from "../../shared/download";
import { ErrorMessageComponent } from "../../shared/error-message.component";
import { FileDropZoneComponent } from "../../shared/file-drop-zone.component";
import { ICONS } from "../../shared/icons";
import { ToolPageComponent } from "../../shared/tool-page.component";
import { ToolSymbolPipe } from "../../shared/tool-symbol.pipe";
import { ImageCompressorManagement } from "./image-compressor.management";

/** /tools/image-compressor — FR-25. */
@Component({
  selector: "app-image-compressor-page",
  imports: [
    ToolPageComponent,
    ErrorMessageComponent,
    FileDropZoneComponent,
    ToolSymbolPipe,
    NbButtonModule,
    NbInputModule,
    NbRadioModule,
  ],
  providers: [ImageCompressorManagement],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-tool-page title="Nén và đổi cỡ ảnh">
    <div class="pt-stack">
      <div class="pt-form pt-form--wide">
        <fieldset class="pt-field">
          <legend>Định dạng kết quả</legend>
          <nb-radio-group
            class="pt-radio-row"
            name="image-format"
            [value]="state.format()"
            (valueChange)="setFormat($event)"
          >
            <nb-radio value="keep">Giữ nguyên</nb-radio>
            <nb-radio value="image/webp">WebP</nb-radio>
            <nb-radio value="image/jpeg">JPEG</nb-radio>
            <nb-radio value="image/png">PNG</nb-radio>
          </nb-radio-group>
        </fieldset>
        <div class="pt-field-row">
          @for (f of fields; track f.id) {
            <div class="pt-field">
              <label [for]="'image-' + f.id">{{ f.label }}</label>
              <input
                #box
                nbInput
                inputmode="numeric"
                autocomplete="off"
                [id]="'image-' + f.id"
                [value]="state[f.id]()"
                (input)="setField(f.id, box.value)"
                (keydown.enter)="state.restart()"
                [attr.aria-invalid]="!!state.errors()[f.id]"
                [attr.aria-describedby]="'image-' + f.id + '-error'"
              />
              @if (state.errors()[f.id]; as e) {
                <p [id]="'image-' + f.id + '-error'" role="alert">{{ e }}</p>
              }
            </div>
          }
        </div>
        <p class="hint">
          Ảnh chỉ thu nhỏ, giữ tỷ lệ. PNG nén không mất chi tiết nên không dùng
          chất lượng, ảnh chụp nên chọn WebP hoặc JPEG. Khi đổi sang JPEG, phần
          trong suốt thành nền trắng. Kết quả không còn thông tin kèm ảnh như vị
          trí GPS; ảnh động chỉ còn khung đầu.
        </p>
      </div>
      <app-file-drop-zone
        accept="image/png,image/jpeg,image/webp"
        buttonLabel="Chọn ảnh"
        [multiple]="true"
        (filesSelected)="state.add($event)"
      >
        <p>Kéo thả ảnh vào đây hoặc chọn từ thiết bị.</p>
        <p>
          PNG, JPEG, WebP; tối đa 30 ảnh, mỗi ảnh 25 MB. Ảnh được xử lý trên
          trình duyệt, không gửi lên mạng.
        </p>
      </app-file-drop-zone>
      @if (state.notice()) {
        <app-error-message [message]="state.notice()" />
      }
      @if (state.rows().length) {
        <div class="pt-actions">
          <button
            nbButton
            [status]="state.stale() ? 'primary' : 'basic'"
            type="button"
            [disabled]="state.busy() || !state.valid()"
            (click)="state.restart()"
          >
            Nén lại
          </button>
          <button
            nbButton
            [status]="state.stale() ? 'basic' : 'primary'"
            type="button"
            [disabled]="state.busy() || !state.total()"
            (click)="downloadAll()"
          >
            Tải tất cả (ZIP)
          </button>
          <button nbButton type="button" (click)="state.clear()">
            Xóa danh sách
          </button>
        </div>
        <p role="status" data-image-total>
          @if (state.busy()) {
            Đang xử lý…
          } @else {
            {{ state.total() }}
          }
          @if (state.stale()) {
            Cài đặt đã đổi, chọn Nén lại để áp dụng.
          }
        </p>
        <ul class="list">
          @for (r of state.rows(); track r.id) {
            <li>
              <div class="thumb">
                @if (r.previewUrl) {
                  <img [src]="r.previewUrl" [alt]="'Xem trước ' + r.name" />
                }
              </div>
              <div class="info">
                <strong>{{ r.outputName || r.name }}</strong>
                @switch (r.status) {
                  @case ("done") {
                    <span
                      >{{ r.before }} → {{ r.after }}
                      <span class="change" [class.larger]="r.larger">{{
                        r.change
                      }}</span></span
                    >
                    <span class="hint">{{ r.dimensions }}</span>
                    @if (r.larger) {
                      <span class="hint"
                        >Lớn hơn bản gốc: nên giữ tệp cũ hoặc đổi cài đặt.</span
                      >
                    }
                  }
                  @case ("error") {
                    <span class="problem" role="alert">{{ r.error }}</span>
                  }
                  @default {
                    <span class="hint">Đang chờ xử lý…</span>
                  }
                }
              </div>
              <div class="buttons">
                @if (r.status === "done") {
                  <button
                    class="pt-icon-button"
                    type="button"
                    [attr.aria-label]="'Tải ' + r.outputName"
                    [title]="'Tải ' + r.outputName"
                    (click)="download(r.id)"
                    [innerHTML]="icons.download | toolSymbol"
                  ></button>
                }
                <button
                  class="pt-icon-button danger"
                  type="button"
                  [attr.aria-label]="'Bỏ ' + r.name"
                  [title]="'Bỏ ' + r.name"
                  (click)="state.remove(r.id)"
                  [innerHTML]="icons.close | toolSymbol"
                ></button>
              </div>
            </li>
          }
        </ul>
      }
    </div>
  </app-tool-page>`,
  styles: [
    `
      .list {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(min(100%, 24rem), 1fr));
        gap: var(--pt-space-3);
        margin: 0;
        padding: 0;
        list-style: none;
      }
      li {
        display: grid;
        grid-template-columns: 72px minmax(0, 1fr) auto;
        gap: var(--pt-space-3);
        align-items: center;
        padding: var(--pt-space-3);
        background: var(--pt-surface);
        border: 1px solid var(--pt-border);
        border-radius: var(--pt-radius);
      }
      .thumb {
        height: 72px;
        background: var(--pt-surface-muted);
        border-radius: var(--pt-radius);
        overflow: hidden;
      }
      img {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: contain;
      }
      .info {
        display: grid;
        overflow-wrap: anywhere;
      }
      .change {
        font-weight: 600;
        color: var(--pt-success);
      }
      .change.larger,
      .problem {
        color: var(--pt-danger);
      }
      .buttons {
        display: flex;
      }
      @media (max-width: 600px) {
        li {
          grid-template-columns: 48px minmax(0, 1fr);
        }
        .thumb {
          height: 48px;
        }
        .buttons {
          grid-column: 1 / -1;
          justify-content: end;
        }
      }
    `,
  ],
})
export class ImageCompressorPageComponent {
  readonly state = inject(ImageCompressorManagement);
  readonly icons = ICONS;
  readonly fields = [
    { id: "quality", label: "Chất lượng JPEG/WebP (1–100)" },
    { id: "maxWidth", label: "Rộng tối đa (px, để trống = giữ)" },
    { id: "maxHeight", label: "Cao tối đa (px, để trống = giữ)" },
  ] as const;
  setFormat(value: ReturnType<typeof this.state.format>): void {
    this.state.change(() => this.state.format.set(value));
  }
  setField(id: (typeof this.fields)[number]["id"], value: string): void {
    this.state.change(() => this.state[id].set(value));
  }
  download(id: number): void {
    const file = this.state.file(id);
    if (file) downloadBlob(file.blob, file.name);
  }
  async downloadAll(): Promise<void> {
    downloadBlob(await this.state.zip(), "anh-da-nen.zip");
  }
}
