import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  computed,
  effect,
  inject,
} from "@angular/core";
import { NbButtonModule } from "@nebular/theme";
import { TimeFieldComponent, isTime } from "../../shared/time-field.component";
import { ToolPageComponent } from "../../shared/tool-page.component";
import { ConfirmationService } from "../../shared/confirmation-dialog.component";
import { AlarmSound } from "./services/alarm-sound";
import { StopwatchAlarmManagement } from "./stopwatch-alarm.management";

@Component({
  selector: "app-stopwatch-alarm-page",
  imports: [ToolPageComponent, NbButtonModule, TimeFieldComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: StopwatchAlarmManagement,
      useFactory: () => new StopwatchAlarmManagement(new AlarmSound()),
    },
  ],
  template: `<app-tool-page title="Bấm giờ và báo thức">
    <div class="panels">
      <section class="pt-panel" aria-labelledby="stopwatch-title">
        <h2 id="stopwatch-title">Bấm giờ</h2>
        <p
          class="display"
          data-stopwatch-status
          [attr.data-status]="state.stopwatch().status"
        >
          {{ state.elapsed() }}
        </p>
        <div class="actions">
          @switch (state.stopwatch().status) {
            @case ("idle") {
              <button
                nbButton
                status="primary"
                type="button"
                (click)="state.start()"
              >
                Bắt đầu
              </button>
            }
            @case ("running") {
              <button
                nbButton
                status="primary"
                type="button"
                (click)="state.pause()"
              >
                Tạm dừng
              </button>
            }
            @case ("paused") {
              <button
                nbButton
                status="primary"
                type="button"
                (click)="state.start()"
              >
                Tiếp tục
              </button>
            }
          }
          <button
            nbButton
            type="button"
            [disabled]="state.stopwatch().status === 'idle'"
            (click)="state.reset()"
          >
            Đặt lại
          </button>
        </div>
      </section>
      <section class="pt-panel" aria-labelledby="alarm-title">
        <h2 id="alarm-title">Báo thức</h2>
        <p class="note">
          Báo thức chỉ hoạt động khi trang này còn mở trên thiết bị. Trang không
          reo khi đã đóng hoặc khi máy ngủ.
        </p>
        @switch (state.alarm().status) {
          @case ("off") {
            <label for="alarm-time">Giờ báo thức (giờ địa phương)</label>
            <div class="actions">
              <app-time-field
                fieldId="alarm-time"
                [value]="state.alarmTime()"
                (changed)="state.alarmTime.set($event)"
                [invalid]="badTime()"
                describedBy="alarm-preview"
              />
              <button
                nbButton
                status="primary"
                type="button"
                [disabled]="!state.preview()"
                (click)="state.arm()"
              >
                Bật báo thức
              </button>
            </div>
            <p id="alarm-preview" role="status">
              @if (state.preview()) {
                Sẽ reo lúc {{ state.preview() }}
              } @else if (badTime()) {
                Nhập giờ theo dạng HH:mm, ví dụ 06:30.
              }
            </p>
          }
          @case ("armed") {
            <p role="status" data-alarm-status="armed">
              Đang bật: sẽ reo lúc {{ state.scheduled() }}
            </p>
            <button nbButton type="button" (click)="state.disarm()">
              Tắt báo thức
            </button>
          }
          @case ("ringing") {
            <div class="signal" role="alert" data-alarm-status="ringing">
              <p>
                <strong>Báo thức đang reo — {{ state.label() }}</strong>
              </p>
              <button
                nbButton
                status="danger"
                type="button"
                (click)="state.disarm()"
              >
                Dừng chuông
              </button>
            </div>
          }
          @case ("missed") {
            <div class="signal" role="alert" data-alarm-status="missed">
              <p>
                <strong>Đã bỏ lỡ báo thức {{ state.label() }}</strong> (dự kiến
                {{ state.scheduled() }}). Trang không hoạt động vào lúc đó.
              </p>
              <div class="actions">
                <button nbButton type="button" (click)="state.disarm()">
                  Đóng</button
                ><button
                  nbButton
                  type="button"
                  (click)="state.alarmTime.set(state.label()); state.arm()"
                >
                  Đặt lại báo thức
                </button>
              </div>
            </div>
          }
        }
        <div class="actions">
          <button nbButton type="button" (click)="state.testSound()">
            Thử âm thanh
          </button>
        </div>
        @if (state.audio() === "blocked") {
          <p role="alert" data-audio-blocked>
            Trình duyệt đang chặn âm thanh. Báo thức vẫn hiển thị tín hiệu trên
            trang; hãy bấm "Thử âm thanh" hoặc cho phép âm thanh cho trang này.
          </p>
        }
      </section>
    </div>
  </app-tool-page>`,
  styles: [
    `
      section {
        /* The clock below takes its size from this width, so it fits beside the open menu on phones. */
        container-type: inline-size;
      }
      .panels {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(100%, 24rem), 1fr));
        gap: var(--pt-space-4);
        align-items: start;
      }
      h2 {
        margin-block-start: 0;
      }
      .display {
        font: 600 clamp(1rem, 14cqi, 2.5rem) / 1.2 var(--pt-font-mono);
        margin-block: var(--pt-space-2);
      }
      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: var(--pt-space-3);
        align-items: center;
        margin-block: var(--pt-space-3);
      }
      .signal {
        padding: var(--pt-space-4);
        border: 3px solid var(--color-danger-default);
        border-radius: var(--pt-radius);
      }
      app-time-field {
        width: 8rem;
      }
    `,
  ],
})
export class StopwatchAlarmPageComponent implements OnDestroy {
  readonly state = inject(StopwatchAlarmManagement);
  private readonly confirm = inject(ConfirmationService);
  /** Typed something that is not a time yet: say so instead of keeping the previous alarm time (FR-04-W02). */
  readonly badTime = computed(
    () => !!this.state.alarmTime().trim() && !isTime(this.state.alarmTime()),
  );
  constructor() {
    this.state.init();
    effect((onCleanup) => {
      if (!this.state.active()) return;
      const handler = (event: BeforeUnloadEvent) => {
        event.preventDefault();
        event.returnValue = "";
      };
      window.addEventListener("beforeunload", handler);
      onCleanup(() => window.removeEventListener("beforeunload", handler));
    });
  }
  async canLeave(): Promise<boolean> {
    return (
      !this.state.active() ||
      this.confirm.ask(
        "Rời bấm giờ/báo thức?",
        "Đồng hồ đang chạy hoặc báo thức đang bật. Rời trang sẽ mất trạng thái này.",
        "Rời trang",
        "Ở lại",
      )
    );
  }
  ngOnDestroy(): void {
    this.state.destroy();
  }
}
