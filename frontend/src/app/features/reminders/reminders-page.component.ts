import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  inject,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { NbButtonModule, NbInputModule } from "@nebular/theme";
import { ToolPageComponent } from "../../shared/tool-page.component";
import { ErrorMessageComponent } from "../../shared/error-message.component";
import { ConfirmationService } from "../../shared/confirmation-dialog.component";
import { formatDateTime } from "../../shared/format-date-time";
import {
  RemindersManagement,
  STATUS_LABEL,
  timeZones,
} from "./reminders.management";
import { Reminder } from "./reminders.service";

@Component({
  selector: "app-reminders-page",
  imports: [
    ToolPageComponent,
    ErrorMessageComponent,
    NbButtonModule,
    NbInputModule,
    NgTemplateOutlet,
    RouterLink,
  ],
  providers: [RemindersManagement],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-tool-page title="Nhắc nhở">
    <a
      pageActions
      nbButton
      ghost
      size="small"
      routerLink="/settings/notifications"
      >Cài đặt thông báo</a
    >
    @if (state.channels()) {
      <p class="channels" data-channels>
        Kênh báo khi đến hạn: {{ state.channels() }}
      </p>
    }
    <form
      class="reminder-form"
      novalidate
      (submit)="$event.preventDefault(); save()"
      aria-labelledby="reminder-form-title"
    >
      <h2 id="reminder-form-title">
        {{ state.editing() ? "Sửa nhắc nhở" : "Tạo nhắc nhở" }}
      </h2>
      <label for="reminder-title">Tiêu đề</label>
      <input
        #t
        id="reminder-title"
        nbInput
        fullWidth
        maxlength="400"
        [value]="state.form().title"
        (input)="state.patch({ title: t.value })"
        [attr.aria-invalid]="state.fieldErrors().title ? 'true' : null"
        [attr.aria-describedby]="
          state.fieldErrors().title ? 'reminder-title-error' : null
        "
      />
      @if (state.fieldErrors().title) {
        <p id="reminder-title-error" role="alert">
          {{ state.fieldErrors().title }}
        </p>
      }
      <label for="reminder-content">Nội dung (tùy chọn)</label>
      <textarea
        #c
        id="reminder-content"
        nbInput
        fullWidth
        rows="3"
        maxlength="2000"
        [value]="state.form().content"
        (input)="state.patch({ content: c.value })"
        [attr.aria-invalid]="state.fieldErrors().content ? 'true' : null"
        [attr.aria-describedby]="
          state.fieldErrors().content ? 'reminder-content-error' : null
        "
      ></textarea>
      @if (state.fieldErrors().content) {
        <p id="reminder-content-error" role="alert">
          {{ state.fieldErrors().content }}
        </p>
      }
      <div class="row">
        <div>
          <label for="reminder-due">Ngày giờ</label>
          <input
            #d
            id="reminder-due"
            nbInput
            fullWidth
            type="datetime-local"
            [value]="state.form().localDueAt"
            (input)="state.patch({ localDueAt: d.value })"
            [attr.aria-invalid]="state.fieldErrors().localDueAt ? 'true' : null"
            [attr.aria-describedby]="
              state.fieldErrors().localDueAt ? 'reminder-due-error' : null
            "
          />
          @if (state.fieldErrors().localDueAt) {
            <p id="reminder-due-error" role="alert">
              {{ state.fieldErrors().localDueAt }}
            </p>
          }
        </div>
        <div>
          <label for="reminder-zone">Múi giờ</label>
          <select
            #z
            id="reminder-zone"
            class="native-select"
            [value]="state.form().timeZone"
            (change)="state.patch({ timeZone: z.value })"
            [attr.aria-invalid]="state.fieldErrors().timeZone ? 'true' : null"
            [attr.aria-describedby]="
              state.fieldErrors().timeZone ? 'reminder-zone-error' : null
            "
          >
            @for (zone of zones; track zone) {
              <option
                [value]="zone"
                [selected]="zone === state.form().timeZone"
              >
                {{ zone }}
              </option>
            }
          </select>
          @if (state.fieldErrors().timeZone) {
            <p id="reminder-zone-error" role="alert">
              {{ state.fieldErrors().timeZone }}
            </p>
          }
        </div>
      </div>
      <div class="actions">
        <button
          nbButton
          status="primary"
          type="submit"
          [disabled]="state.saving()"
        >
          {{
            state.saving()
              ? "Đang lưu…"
              : state.editing()
                ? "Lưu thay đổi"
                : "Tạo nhắc nhở"
          }}
        </button>
        @if (state.editing()) {
          <button nbButton type="button" (click)="state.cancelEdit()">
            Hủy sửa
          </button>
        }
      </div>
    </form>
    @if (state.actionError()) {
      <app-error-message [message]="state.actionError()" />
    }
    @switch (state.status()) {
      @case ("loading") {
        <p role="status">Đang tải nhắc nhở…</p>
      }
      @case ("error") {
        <app-error-message
          [message]="state.error()"
          [retryable]="true"
          (retry)="state.load()"
        />
      }
      @default {
        <section aria-labelledby="upcoming-title">
          <h2 id="upcoming-title">Sắp tới và đã đến hạn</h2>
          @for (r of state.upcoming(); track r.id) {
            <ng-container *ngTemplateOutlet="item; context: { $implicit: r }" />
          } @empty {
            <p data-empty>Chưa có nhắc nhở sắp tới.</p>
          }
        </section>
        <section aria-labelledby="completed-title">
          <h2 id="completed-title">Hoàn tất</h2>
          @for (r of state.completed(); track r.id) {
            <ng-container *ngTemplateOutlet="item; context: { $implicit: r }" />
          } @empty {
            <p>Chưa có nhắc nhở hoàn tất.</p>
          }
        </section>
      }
    }
    <ng-template #item let-r>
      <article
        class="reminder"
        [id]="'reminder-' + r.id"
        tabindex="-1"
        [class.reminder--target]="r.id === targetId"
        [attr.data-status]="r.status"
      >
        <h3>{{ r.title }}</h3>
        <p>
          <span class="status">{{ statusLabel(r) }}</span> · Hạn
          {{ due(r) }} ({{ r.timeZone }})
        </p>
        @if (r.content) {
          <p class="content">{{ r.content }}</p>
        }
        <div class="actions">
          <button nbButton size="small" type="button" (click)="edit(r)">
            Sửa
          </button>
          @if (r.status !== "COMPLETED") {
            <button
              nbButton
              size="small"
              type="button"
              (click)="state.complete(r)"
            >
              Hoàn tất
            </button>
          }
          <button
            nbButton
            size="small"
            status="danger"
            type="button"
            (click)="remove(r)"
          >
            Xóa
          </button>
        </div>
      </article>
    </ng-template>
  </app-tool-page>`,
  styles: [
    `
      .reminder-form {
        display: grid;
        gap: 0.5rem;
        margin-bottom: 1.5rem;
      }
      .reminder-form [nbInput] {
        --input-medium-max-width: 100%;
        max-width: 100%;
        min-width: 0;
      }
      .row > div {
        min-width: 0;
      }
      .row {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(14rem, 100%), 1fr));
        gap: 0.75rem;
      }
      .native-select {
        width: 100%;
        min-height: 2.5rem;
        padding: 0.4rem;
        border: 1px solid var(--border-basic-color-4);
        border-radius: 0.25rem;
        background: var(--background-basic-color-2);
        font: inherit;
      }
      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
      }
      .reminder {
        padding: 0.75rem;
        border: 1px solid var(--border-basic-color-3);
        border-radius: 0.25rem;
        margin-bottom: 0.5rem;
      }
      .reminder h3 {
        margin: 0;
        overflow-wrap: anywhere;
      }
      .reminder--target {
        outline: 3px solid var(--color-primary-default);
      }
      .status {
        font-weight: 600;
      }
      .content {
        white-space: pre-wrap;
        overflow-wrap: anywhere;
      }
    `,
  ],
})
export class RemindersPageComponent {
  readonly state = inject(RemindersManagement);
  readonly label = STATUS_LABEL;
  readonly zones = timeZones();
  readonly targetId = inject(ActivatedRoute).snapshot.paramMap.get("id");
  private readonly confirm = inject(ConfirmationService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  constructor() {
    void this.state.load().then(() => {
      // Opened from a notification: bring that reminder into view (FR-02-R07).
      if (this.targetId)
        afterNextRender(
          () =>
            this.host.nativeElement
              .querySelector<HTMLElement>(
                `#reminder-${CSS.escape(this.targetId!)}`,
              )
              ?.focus(),
          { injector: this.injector },
        );
    });
  }

  due(r: Reminder): string {
    return formatDateTime(r.dueAt, r.timeZone);
  }
  statusLabel(r: Reminder): string {
    return this.label[r.status];
  }

  edit(r: Reminder): void {
    this.state.edit(r);
    this.host.nativeElement
      .querySelector<HTMLInputElement>("#reminder-title")
      ?.focus();
  }

  async save(): Promise<void> {
    await this.state.save();
  }

  async remove(r: Reminder): Promise<void> {
    if (
      await this.confirm.ask(
        "Xóa nhắc nhở?",
        `Xóa "${r.title}" cùng các thông báo của nó?`,
        "Xóa",
        "Hủy",
      )
    )
      await this.state.remove(r);
  }
}
