import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { ToolPageComponent } from "../../shared/tool-page.component";
import { CopyCodeComponent } from "../../shared/copy-code.component";
import { ErrorMessageComponent } from "../../shared/error-message.component";
import { FileDropZoneComponent } from "../../shared/file-drop-zone.component";
import { DecimalPipe } from "@angular/common";
import { ImageBase64Management } from "./image-base64.management";

@Component({
  selector: "app-image-base64-page",
  imports: [
    ToolPageComponent,
    CopyCodeComponent,
    ErrorMessageComponent,
    FileDropZoneComponent,
    DecimalPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: ImageBase64Management,
      useFactory: () => new ImageBase64Management(),
    },
  ],
  template: `<app-tool-page title="Ảnh sang Base64">
    <app-file-drop-zone
      accept="image/png,image/jpeg,image/webp"
      buttonLabel="Chọn ảnh"
      [busy]="state.status() === 'reading'"
      (filesSelected)="state.select($event)"
    >
      <p>Kéo thả một ảnh vào đây hoặc chọn ảnh từ thiết bị.</p>
      <p>
        Định dạng: PNG, JPEG, WebP. Tối đa 5 MB, một tệp mỗi lần. Ảnh được xử lý
        ngay trên trình duyệt, không gửi lên mạng.
      </p>
    </app-file-drop-zone>
    @if (state.status() === "reading") {
      <p role="status">Đang đọc ảnh…</p>
    }
    @if (state.status() === "rejected") {
      <app-error-message
        [message]="
          'Không nhận tệp: ' +
          state.rejection() +
          (state.result() ? ' Kết quả trước vẫn được giữ.' : '')
        "
      />
    }
    @if (state.result(); as r) {
      <section class="result" data-image-result>
        <div class="summary">
          <img [src]="r.dataUrl" [alt]="'Xem trước ' + r.fileName" />
          <dl>
            <dt>Tệp</dt>
            <dd>{{ r.fileName }}</dd>
            <dt>MIME</dt>
            <dd data-image-mime>{{ r.mime }}</dd>
            <dt>Dung lượng</dt>
            <dd>{{ r.size | number }} byte</dd>
          </dl>
        </div>
        <div class="codes">
          <app-copy-code label="Base64" [rows]="8" [value]="r.base64" />
          <app-copy-code label="Data URL" [rows]="8" [value]="r.dataUrl" />
        </div>
      </section>
    }
  </app-tool-page>`,
  styles: [
    `
      .result {
        display: grid;
        gap: var(--pt-space-4);
        margin-block: var(--pt-space-4);
        min-width: 0;
      }
      .summary {
        display: grid;
        grid-template-columns: minmax(0, 16rem) minmax(0, 1fr);
        gap: var(--pt-space-5);
        align-items: start;
        padding: var(--pt-space-4);
        background: var(--pt-surface);
        border: 1px solid var(--pt-border);
        border-radius: var(--pt-radius-lg);
      }
      img {
        display: block;
        width: 100%;
        max-height: 14rem;
        object-fit: contain;
        border: 1px solid var(--pt-border);
        border-radius: var(--pt-radius);
        background: repeating-conic-gradient(
            var(--pt-surface-muted) 0% 25%,
            var(--pt-surface) 0% 50%
          )
          0 0 / 16px 16px;
      }
      dl {
        display: grid;
        grid-template-columns: max-content minmax(0, 1fr);
        gap: var(--pt-space-2) var(--pt-space-4);
        margin: 0;
      }
      dt {
        color: var(--pt-text-muted);
        font-size: var(--pt-text-sm);
      }
      dd {
        margin: 0;
        overflow-wrap: anywhere;
      }
      .codes {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: var(--pt-space-4);
      }
      @media (max-width: 640px) {
        .summary,
        .codes {
          grid-template-columns: minmax(0, 1fr);
        }
      }
    `,
  ],
})
export class ImageBase64PageComponent {
  readonly state = inject(ImageBase64Management);
}
