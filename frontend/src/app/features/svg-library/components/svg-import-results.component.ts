import {
  ChangeDetectionStrategy,
  Component,
  Pipe,
  PipeTransform,
  input,
} from "@angular/core";
import { ImportBatch, ImportEntry } from "../models/svg-library.models";
import { ImportStatus, SVG_MESSAGES } from "../models/svg-library.enums";

@Pipe({ name: "svgImportStatus", pure: true })
export class SvgImportStatusPipe implements PipeTransform {
  transform(entry: ImportEntry): string {
    if (entry.status === ImportStatus.Failed)
      return SVG_MESSAGES[entry.errorCode];
    return {
      queued: "Đang chờ",
      validating: "Đang kiểm tra",
      thumbnailing: "Đang tạo ảnh",
      persisting: "Đang lưu",
      saved: "Đã lưu",
    }[entry.status];
  }
}
@Component({
  selector: "app-svg-import-results",
  imports: [SvgImportStatusPipe],
  template: `
    @if (batch(); as value) {
      <section aria-label="Kết quả nhập tệp">
        <p aria-live="polite" role="status" data-batch-summary>
          Đã xử lý {{ value.processed }}/{{ value.total }} tệp:
          {{ value.succeeded }} đã lưu, {{ value.failed }} lỗi.
        </p>
        <progress
          aria-label="Tiến độ nhập SVG"
          [value]="value.processed"
          [max]="value.total"
        ></progress>
        <div
          class="results"
          tabindex="0"
          role="region"
          aria-label="Kết quả từng tệp"
        >
          <ul>
            @for (entry of value.entries; track entry.id) {
              <li
                [attr.data-status]="entry.status"
                [attr.data-error-code]="
                  entry.status === 'failed' ? entry.errorCode : null
                "
              >
                <span>{{ entry.fileName }}</span> —
                {{ entry | svgImportStatus }}
              </li>
            }
          </ul>
        </div>
      </section>
    }
  `,
  styles: [
    `
      progress {
        width: 100%;
      }
      .results {
        max-height: 12rem;
        overflow: auto;
        overflow-wrap: anywhere;
      }
      ul {
        padding-inline-start: var(--pt-space-5);
      }
      li {
        padding: var(--pt-space-1) 0;
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SvgImportResultsComponent {
  readonly batch = input<ImportBatch | null>(null);
}
