import {
  ChangeDetectionStrategy,
  Component,
  computed,
  signal,
} from "@angular/core";
import { NbButtonModule, NbInputModule } from "@nebular/theme";
import { ToolPageComponent } from "../../shared/tool-page.component";
import { explainCron, nextRuns, parseCron } from "./services/cron";

const RUNS = 10;
/** /tools/cron-explainer — FR-22. */
@Component({
  selector: "app-cron-explainer-page",
  imports: [ToolPageComponent, NbButtonModule, NbInputModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-tool-page title="Giải thích cron">
    <div class="pt-form">
      <div class="pt-field">
        <label for="cron-text">Biểu thức cron (phút giờ ngày tháng thứ)</label>
        <input
          #box
          id="cron-text"
          class="expression"
          nbInput
          fullWidth
          autocomplete="off"
          spellcheck="false"
          [value]="text()"
          (input)="edit(box.value)"
          [attr.aria-invalid]="!!error()"
          aria-describedby="cron-text-error cron-text-hint"
        />
        @if (error()) {
          <p id="cron-text-error" role="alert">{{ error() }}</p>
        }
        <p id="cron-text-hint" class="hint">
          Dùng được * , - / và tên JAN–DEC, SUN–SAT, &#64;daily, &#64;hourly… Chủ
          Nhật là 0 hoặc 7. Khi cả “ngày” và “thứ” đều được đặt, lệnh chạy nếu
          khớp một trong hai.
        </p>
      </div>
      <div class="pt-field" role="group" aria-label="Ví dụ">
        <span class="pt-field-label">Ví dụ</span>
        <div class="pt-actions">
          @for (e of examples; track e.text) {
            <button nbButton size="small" type="button" (click)="edit(e.text)">
              {{ e.label }}
            </button>
          }
        </div>
      </div>
    </div>
    @if (explanation()) {
      <p role="status" class="explanation" data-cron-text>
        {{ explanation() }}
      </p>
      <h2>Các lần chạy kế tiếp</h2>
      @if (runs().length) {
        <ol>
          @for (run of runs(); track run) {
            <li>{{ run }}</li>
          }
        </ol>
        <p class="hint">
          Theo múi giờ của thiết bị này: {{ timeZone }}. Máy chủ có thể dùng múi
          giờ khác.
        </p>
      } @else {
        <p>Không có lần chạy nào trong 12 năm tới. Kiểm tra lại ngày và tháng.</p>
      }
    }
  </app-tool-page>`,
  styles: [
    `
      .expression {
        font-family: var(--pt-font-mono);
      }
      .explanation {
        max-width: 44rem;
        margin-block: var(--pt-space-4);
        padding: var(--pt-space-4);
        color: var(--pt-accent-hover);
        background: var(--pt-accent-soft);
        border-radius: var(--pt-radius-lg);
        font-size: var(--pt-text-lg);
        font-weight: 600;
      }
      ol {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr));
        gap: var(--pt-space-2) var(--pt-space-5);
        max-width: 44rem;
        padding-inline-start: var(--pt-space-5);
      }
    `,
  ],
})
export class CronExplainerPageComponent {
  readonly examples = [
    { text: "*/15 * * * *", label: "Mỗi 15 phút" },
    { text: "30 8 * * 1-5", label: "8:30 các ngày trong tuần" },
    { text: "0 0 1 * *", label: "Đầu mỗi tháng" },
    { text: "0 */6 * * *", label: "Mỗi 6 giờ" },
    { text: "0 22 * * 0", label: "22:00 Chủ Nhật" },
  ] as const;
  readonly timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  readonly text = signal("30 8 * * 1-5");
  private readonly now = signal(new Date());
  private readonly format = new Intl.DateTimeFormat("vi-VN", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  private readonly parsed = computed(() => parseCron(this.text()));
  readonly error = computed(() => {
    const p = this.parsed();
    return p.ok ? "" : p.error;
  });
  readonly explanation = computed(() => {
    const p = this.parsed();
    return p.ok ? explainCron(p.schedule) : "";
  });
  readonly runs = computed(() => {
    const p = this.parsed();
    return p.ok
      ? nextRuns(p.schedule, this.now(), RUNS).map((d) => this.format.format(d))
      : [];
  });
  edit(text: string): void {
    this.now.set(new Date());
    this.text.set(text);
  }
}
