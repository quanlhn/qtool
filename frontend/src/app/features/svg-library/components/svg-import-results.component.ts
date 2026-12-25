import {
  ChangeDetectionStrategy,
  Component,
  Pipe,
  PipeTransform,
  computed,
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
        @if (failed().length) {
          <ul class="results failed" tabindex="0" aria-label="Tệp bị lỗi">
            @for (entry of failed(); track entry.id) {
              <li data-status="failed" [attr.data-error-code]="entry.errorCode">
                <strong>{{ entry.fileName }}</strong> —
                {{ entry | svgImportStatus }}
              </li>
            }
          </ul>
        }
        <details>
          <summary>Các tệp còn lại ({{ others().length }})</summary>
          <ul class="results" tabindex="0" aria-label="Các tệp còn lại">
            @for (entry of others(); track entry.id) {
              <li [attr.data-status]="entry.status">
                <span>{{ entry.fileName }}</span> —
                {{ entry | svgImportStatus }}
              </li>
            }
          </ul>
        </details>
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
        margin: 0;
        padding-inline-start: var(--pt-space-5);
      }
      .failed strong {
        color: var(--pt-danger);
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
  readonly failed = computed(
    () => this.batch()?.entries.filter((e) => e.status === "failed") ?? [],
  );
  readonly others = computed(
    () => this.batch()?.entries.filter((e) => e.status !== "failed") ?? [],
  );
}
