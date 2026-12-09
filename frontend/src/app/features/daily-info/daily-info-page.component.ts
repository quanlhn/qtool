import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { RouterLink } from "@angular/router";
import {
  NbButtonModule,
  NbInputModule,
  NbTimepickerModule,
} from "@nebular/theme";
import { fromHm, toHm } from "../../shared/dmy-date.service";
import { ToolPageComponent } from "../../shared/tool-page.component";
import { ErrorMessageComponent } from "../../shared/error-message.component";
import { formatDateTime } from "../../shared/format-date-time";
import { timeZones } from "../reminders/reminders.management";
import {
  CHANNEL_LABEL,
  STATUS_LABEL,
} from "../notification-settings/notification-settings.service";
import { DailyInfoManagement } from "./daily-info.management";
import {
  CITY_LABEL,
  City,
  NewsTopic,
  TOPIC_LABEL,
  WEEKDAY_LABEL,
} from "./daily-info.service";

/** /tools/daily-info — FR-17 (catalog item 17). */
@Component({
  selector: "app-daily-info-page",
  imports: [
    ToolPageComponent,
    ErrorMessageComponent,
    NbButtonModule,
    NbInputModule,
    NbTimepickerModule,
    FormsModule,
    RouterLink,
  ],
  providers: [DailyInfoManagement],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-tool-page title="Thông tin hàng ngày">
    <a
      pageActions
      nbButton
      ghost
      size="small"
      routerLink="/settings/notifications"
      >Cài đặt thông báo</a
    >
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
        @let f = state.form()!;
        @let errors = state.fieldErrors();
        <p class="hint">
          Bản tin gửi qua Telegram và/hoặc push theo lịch bạn chọn. Liên kết
          kênh ở <a routerLink="/settings/notifications">Cài đặt thông báo</a>.
        </p>
        <form novalidate (submit)="$event.preventDefault(); state.save()">
          <label class="switch"
            ><input
              #en
              type="checkbox"
              [checked]="f.enabled"
              (change)="state.patch({ enabled: en.checked })"
            />
            Bật bản tin hằng ngày</label
          >
          <fieldset
            [attr.aria-describedby]="errors.sections ? 'sections-error' : null"
          >
            <legend>Nội dung</legend>
            <label
              ><input
                #c
                type="checkbox"
                [checked]="f.includeCalendar"
                (change)="state.patch({ includeCalendar: c.checked })"
              />
              Lịch dương, âm, giờ hoàng đạo, ngũ hành, ngày kỵ</label
            >
            <label
              ><input
                #w
                type="checkbox"
                [checked]="f.includeWeather"
                (change)="state.patch({ includeWeather: w.checked })"
              />
              Thời tiết</label
            >
            <label
              ><input
                #n
                type="checkbox"
                [checked]="f.includeNews"
                (change)="state.patch({ includeNews: n.checked })"
              />
              Tin tức (một bài mới nhất)</label
            >
            <label
              ><input
                #t
                type="checkbox"
                [checked]="f.includeToday"
                (change)="state.patch({ includeToday: t.checked })"
              />
              Nhắc nhở và ghi chú hôm nay (chỉ tiêu đề)</label
            >
            @if (errors.sections) {
              <p id="sections-error" role="alert">{{ errors.sections }}</p>
            }
          </fieldset>
          @if (f.includeWeather) {
            <label for="daily-city">Thành phố</label>
            <select
              #city
              id="daily-city"
              class="native-select"
              (change)="state.patch({ city: $any(city.value) })"
              [attr.aria-invalid]="errors.city ? 'true' : null"
              [attr.aria-describedby]="errors.city ? 'city-error' : null"
            >
              @for (c of cities; track c) {
                <option [value]="c" [selected]="c === f.city">
                  {{ cityLabel[c] }}
                </option>
              }
            </select>
            @if (errors.city) {
              <p id="city-error" role="alert">{{ errors.city }}</p>
            }
          }
          @if (f.includeNews) {
            <label for="daily-language">Ngôn ngữ tin tức</label>
            <select
              #lang
              id="daily-language"
              class="native-select"
              (change)="state.patch({ newsLanguage: $any(lang.value) })"
            >
              <option value="vi" [selected]="f.newsLanguage === 'vi'">
                Tiếng Việt (VnExpress)
              </option>
              <option value="en" [selected]="f.newsLanguage === 'en'">
                Tiếng Anh (BBC News)
              </option>
            </select>
            <fieldset
              [attr.aria-describedby]="
                errors.newsTopics ? 'topics-error' : null
              "
            >
              <legend>Chủ đề quan tâm (1–3)</legend>
              <div class="grid">
                @for (topic of topics; track topic) {
                  <label
                    ><input
                      #tp
                      type="checkbox"
                      [checked]="f.newsTopics.includes(topic)"
                      (change)="state.toggleTopic(topic, tp.checked)"
                    />
                    {{ topicLabel[topic] }}</label
                  >
                }
              </div>
              @if (errors.newsTopics) {
                <p id="topics-error" role="alert">{{ errors.newsTopics }}</p>
              }
            </fieldset>
          }
          <fieldset
            [attr.aria-describedby]="errors.daysOfWeek ? 'days-error' : null"
          >
            <legend>Lặp lại</legend>
            <label
              ><input
                type="radio"
                name="repeat"
                [checked]="state.everyDay()"
                (change)="state.setEveryDay(true)"
              />
              Hằng ngày</label
            >
            <label
              ><input
                type="radio"
                name="repeat"
                [checked]="!state.everyDay()"
                (change)="state.setEveryDay(false)"
              />
              Chọn thứ trong tuần</label
            >
            @if (!state.everyDay()) {
              <div class="grid">
                @for (label of weekdays; track $index) {
                  <label
                    ><input
                      #d
                      type="checkbox"
                      [checked]="f.daysOfWeek.includes($index + 1)"
                      (change)="state.toggleDay($index + 1, d.checked)"
                    />
                    {{ label }}</label
                  >
                }
              </div>
            }
            @if (errors.daysOfWeek) {
              <p id="days-error" role="alert">{{ errors.daysOfWeek }}</p>
            }
          </fieldset>
          <div class="row">
            <div>
              <label for="daily-time">Giờ nhận</label>
              <input
                id="daily-time"
                nbInput
                fullWidth
                autocomplete="off"
                [nbTimepicker]="timePicker"
                [ngModel]="sendTimeDate()"
                [ngModelOptions]="{ standalone: true }"
                (ngModelChange)="
                  $event && state.patch({ sendTime: toHm($event) })
                "
                [attr.aria-invalid]="errors.sendTime ? 'true' : null"
                [attr.aria-describedby]="errors.sendTime ? 'time-error' : null"
              />
              <nb-timepicker #timePicker [twelveHoursFormat]="false" />
              @if (errors.sendTime) {
                <p id="time-error" role="alert">{{ errors.sendTime }}</p>
              }
            </div>
            <div>
              <label for="daily-zone">Múi giờ</label>
              <select
                #z
                id="daily-zone"
                class="native-select"
                (change)="state.patch({ timeZone: z.value })"
                [attr.aria-invalid]="errors.timeZone ? 'true' : null"
                [attr.aria-describedby]="errors.timeZone ? 'zone-error' : null"
              >
                @for (zone of zones; track zone) {
                  <option [value]="zone" [selected]="zone === f.timeZone">
                    {{ zone }}
                  </option>
                }
              </select>
              @if (errors.timeZone) {
                <p id="zone-error" role="alert">{{ errors.timeZone }}</p>
              }
            </div>
          </div>
          <fieldset>
            <legend>Kênh nhận</legend>
            <label
              ><input
                #tg
                type="checkbox"
                [checked]="f.viaTelegram"
                (change)="state.patch({ viaTelegram: tg.checked })"
                [attr.aria-invalid]="errors.viaTelegram ? 'true' : null"
                [attr.aria-describedby]="
                  errors.viaTelegram ? 'via-telegram-error' : null
                "
              />
              Telegram</label
            >
            @if (errors.viaTelegram) {
              <p id="via-telegram-error" role="alert">
                {{ errors.viaTelegram }}
              </p>
            }
            <label
              ><input
                #ps
                type="checkbox"
                [checked]="f.viaPush"
                (change)="state.patch({ viaPush: ps.checked })"
                [attr.aria-invalid]="errors.viaPush ? 'true' : null"
                [attr.aria-describedby]="
                  errors.viaPush ? 'via-push-error' : null
                "
              />
              Push</label
            >
            @if (errors.viaPush) {
              <p id="via-push-error" role="alert">{{ errors.viaPush }}</p>
            }
          </fieldset>
          <div class="actions">
            <button
              nbButton
              status="primary"
              type="submit"
              [disabled]="state.busy()"
            >
              {{ state.busy() ? "Đang xử lý…" : "Lưu cài đặt" }}
            </button>
            <button
              nbButton
              type="button"
              [disabled]="state.busy()"
              (click)="state.sendNow()"
            >
              Gửi thử ngay
            </button>
          </div>
        </form>
        @if (state.saved(); as s) {
          <p data-next-run>
            @if (s.enabled && s.nextRunAt) {
              Lần gửi kế tiếp: {{ time(s.nextRunAt, s.timeZone) }} ({{
                s.timeZone
              }}).
            } @else {
              Bản tin đang tắt.
            }
            @if (s.lastSentAt) {
              Lần gửi gần nhất: {{ time(s.lastSentAt, s.timeZone) }}.
            }
          </p>
        }
        @if (state.needsChannel()) {
          <p role="alert" data-needs-channel>
            Bản tin đang bật nhưng kênh đã chọn chưa liên kết nên sẽ không được
            gửi. Liên kết kênh ở
            <a routerLink="/settings/notifications">Cài đặt thông báo</a> hoặc
            chọn kênh khác.
          </p>
        }
        @if (state.notice()) {
          <p role="status">{{ state.notice() }}</p>
        }
        @if (state.actionError()) {
          <app-error-message [message]="state.actionError()" />
        }
        @if (state.preview(); as p) {
          <section aria-labelledby="preview-title">
            <h2 id="preview-title">Bản tin vừa tạo</h2>
            <ul aria-label="Kết quả gửi">
              @for (r of p.results; track r.channel) {
                <li>{{ channel[r.channel] }}: {{ result[r.status] }}</li>
              } @empty {
                <li>Chưa chọn kênh nào, bản tin chỉ hiển thị ở đây.</li>
              }
            </ul>
            <pre tabindex="0">{{ p.text }}</pre>
          </section>
        }
      }
    }
  </app-tool-page>`,
  styles: [
    `
      form {
        display: grid;
        gap: var(--pt-space-3);
        margin-bottom: var(--pt-space-4);
      }
      fieldset {
        border: 1px solid var(--pt-border);
        border-radius: var(--pt-radius);
        margin: 0;
        padding: var(--pt-space-3);
        display: grid;
        gap: var(--pt-space-2);
        min-width: 0;
      }
      label {
        display: flex;
        gap: var(--pt-space-2);
        align-items: center;
      }
      .grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(9rem, 100%), 1fr));
        gap: var(--pt-space-2);
      }
      .row {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(14rem, 100%), 1fr));
        gap: var(--pt-space-3);
      }
      .row > div {
        min-width: 0;
        display: grid;
        gap: var(--pt-space-1);
      }
      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: var(--pt-space-2);
      }
      pre {
        white-space: pre-wrap;
        overflow-wrap: anywhere;
        max-width: 100%;
        padding: var(--pt-space-3);
        background: var(--pt-surface-muted);
      }
    `,
  ],
})
export class DailyInfoPageComponent {
  readonly state = inject(DailyInfoManagement);
  readonly zones = timeZones();
  readonly cities = Object.keys(CITY_LABEL) as City[];
  readonly cityLabel = CITY_LABEL;
  readonly topics = Object.keys(TOPIC_LABEL) as NewsTopic[];
  readonly topicLabel = TOPIC_LABEL;
  readonly weekdays = WEEKDAY_LABEL;
  readonly channel = CHANNEL_LABEL;
  readonly result = STATUS_LABEL;
  readonly time = formatDateTime;
  readonly toHm = toHm;
  /** Memoized so ngModel only rewrites the picker input when the stored HH:mm really changes. */
  readonly sendTimeDate = computed(() =>
    fromHm(this.state.form()?.sendTime ?? ""),
  );

  constructor() {
    void this.state.load();
  }
}
