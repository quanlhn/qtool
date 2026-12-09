import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
} from "@angular/core";
import { NbButtonModule } from "@nebular/theme";
import { ToolPageComponent } from "../../shared/tool-page.component";
import { ErrorMessageComponent } from "../../shared/error-message.component";
import { formatDateTime } from "../../shared/format-date-time";
import { NotificationSettingsManagement } from "./notification-settings.management";
import { CHANNEL_LABEL, STATUS_LABEL } from "./notification-settings.service";

/** /settings/notifications — FR-COM-12/13/15, FR-02-R08. Not a catalog tool (sidebar keeps 17 items). */
@Component({
  selector: "app-notification-settings-page",
  imports: [ToolPageComponent, ErrorMessageComponent, NbButtonModule],
  providers: [NotificationSettingsManagement],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-tool-page title="Cài đặt thông báo">
    @switch (state.status()) {
      @case ("loading") {
        <p role="status">Đang tải cài đặt…</p>
      }
      @case ("error") {
        <app-error-message
          [message]="state.error()"
          [retryable]="true"
          (retry)="state.load()"
        />
      }
      @default {
        @let s = state.settings()!;
        <p class="hint">
          Thông báo trong web luôn bật. Telegram và push giúp nhận tin khi đã
          đóng website.
        </p>
        <section aria-labelledby="tg-title">
          <h2 id="tg-title">Telegram</h2>
          @if (!s.telegram.configured) {
            <p data-telegram-state>Máy chủ chưa cấu hình Telegram.</p>
          } @else if (s.telegram.linked) {
            <p data-telegram-state>
              Trạng thái: <strong>Đã liên kết</strong> với bot @{{
                s.telegram.botUsername
              }}
            </p>
            <button
              nbButton
              type="button"
              [disabled]="state.busy()"
              (click)="state.unlink()"
            >
              Hủy liên kết Telegram
            </button>
          } @else {
            <p data-telegram-state>
              Trạng thái: <strong>Chưa liên kết</strong>
            </p>
            <button
              nbButton
              status="primary"
              type="button"
              [disabled]="state.busy()"
              (click)="state.createLink()"
            >
              Tạo liên kết Telegram
            </button>
            @if (state.link(); as link) {
              <p>
                <a [href]="link.url" target="_blank" rel="noopener"
                  >Mở bot Telegram để liên kết</a
                >
                (mã dùng một lần, hết hạn lúc {{ time(link.expiresAt) }}). Bấm
                Start trong Telegram rồi quay lại trang này.
              </p>
              <button nbButton type="button" (click)="state.refreshStatus()">
                Kiểm tra lại
              </button>
            }
          }
        </section>
        <section aria-labelledby="push-title">
          <h2 id="push-title">Push trên trình duyệt</h2>
          @if (!s.push.configured) {
            <p data-push-state>Máy chủ chưa cấu hình push.</p>
          } @else {
            <p data-push-state>
              Trình duyệt này:
              <strong>{{ pushLabel[state.pushState()] }}</strong> · Số trình
              duyệt đã bật: {{ s.push.deviceCount }}
            </p>
            @switch (state.pushState()) {
              @case ("on") {
                <button
                  nbButton
                  type="button"
                  [disabled]="state.busy()"
                  (click)="state.disablePush()"
                >
                  Tắt push trên trình duyệt này
                </button>
              }
              @case ("off") {
                <button
                  nbButton
                  status="primary"
                  type="button"
                  [disabled]="state.busy()"
                  (click)="state.enablePush()"
                >
                  Bật push trên trình duyệt này
                </button>
              }
              @case ("denied") {
                <p>
                  Quyền thông báo đang bị chặn. Mở cài đặt trang của trình duyệt
                  để cho phép, rồi tải lại trang.
                </p>
              }
              @default {
                <p>
                  Trình duyệt này không hỗ trợ push. Các chức năng khác vẫn dùng
                  bình thường.
                </p>
              }
            }
          }
        </section>
        <form novalidate (submit)="$event.preventDefault(); state.save()">
          <fieldset>
            <legend>Kênh cho Nhắc nhở khi đến hạn</legend>
            <label
              ><input
                #p
                type="checkbox"
                [checked]="state.form().reminderPush"
                (change)="state.patch({ reminderPush: p.checked })"
                [attr.aria-invalid]="
                  state.fieldErrors().reminderPush ? 'true' : null
                "
                [attr.aria-describedby]="
                  state.fieldErrors().reminderPush
                    ? 'reminder-push-error'
                    : null
                "
              />
              Push</label
            >
            @if (state.fieldErrors().reminderPush) {
              <p id="reminder-push-error" role="alert">
                {{ state.fieldErrors().reminderPush }}
              </p>
            }
            <label
              ><input
                #t
                type="checkbox"
                [checked]="state.form().reminderTelegram"
                (change)="state.patch({ reminderTelegram: t.checked })"
                [attr.aria-invalid]="
                  state.fieldErrors().reminderTelegram ? 'true' : null
                "
                [attr.aria-describedby]="
                  state.fieldErrors().reminderTelegram
                    ? 'reminder-telegram-error'
                    : null
                "
              />
              Telegram</label
            >
            @if (state.fieldErrors().reminderTelegram) {
              <p id="reminder-telegram-error" role="alert">
                {{ state.fieldErrors().reminderTelegram }}
              </p>
            }
            <p class="hint">Bỏ chọn cả hai: chỉ thông báo trong web.</p>
          </fieldset>
          <button
            nbButton
            status="primary"
            type="submit"
            [disabled]="state.busy()"
          >
            Lưu kênh nhắc nhở
          </button>
        </form>
        <section aria-labelledby="test-title">
          <h2 id="test-title">Kiểm tra kết nối</h2>
          <button
            nbButton
            type="button"
            [disabled]="state.busy()"
            (click)="state.test()"
          >
            Gửi tin thử
          </button>
          @if (state.results().length) {
            <ul aria-label="Kết quả gửi thử">
              @for (r of state.results(); track r.channel) {
                <li>{{ channel[r.channel] }}: {{ result[r.status] }}</li>
              }
            </ul>
          }
        </section>
        @if (state.notice()) {
          <p role="status">{{ state.notice() }}</p>
        }
        @if (state.actionError()) {
          <app-error-message [message]="state.actionError()" />
        }
      }
    }
  </app-tool-page>`,
  styles: [
    `
      section,
      form {
        margin-bottom: 1.5rem;
      }
      fieldset {
        border: 1px solid var(--border-basic-color-3);
        border-radius: 0.25rem;
        margin: 0 0 0.75rem;
        padding: 0.75rem;
        display: grid;
        gap: 0.5rem;
      }
      label {
        display: flex;
        gap: 0.5rem;
        align-items: center;
      }
      .hint {
        color: var(--text-hint-color);
      }
      p,
      a {
        overflow-wrap: anywhere;
      }
    `,
  ],
})
export class NotificationSettingsPageComponent {
  readonly state = inject(NotificationSettingsManagement);
  readonly channel = CHANNEL_LABEL;
  readonly result = STATUS_LABEL;
  readonly pushLabel = {
    on: "Đã bật",
    off: "Chưa bật",
    denied: "Đã từ chối quyền",
    unsupported: "Không hỗ trợ",
  } as const;
  readonly time = (iso: string) => formatDateTime(iso);

  constructor() {
    void this.state.load();
    // After pressing Start in Telegram the user comes back to this tab (clarify 2026-12-08).
    const visible = () => {
      if (
        document.visibilityState === "visible" &&
        this.state.status() === "ready"
      )
        void this.state.refreshStatus();
    };
    document.addEventListener("visibilitychange", visible);
    inject(DestroyRef).onDestroy(() =>
      document.removeEventListener("visibilitychange", visible),
    );
  }
}
