import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { ActivatedRoute, RouterLink } from "@angular/router";
import {
  NbButtonModule,
  NbDatepickerComponent,
  NbInputModule,
} from "@nebular/theme";
import { DmyDatepickerModule } from "../../shared/dmy-datepicker.module";
import { dmyToLocal, localToDmy } from "../../shared/dmy-date.service";
import { TimeFieldComponent } from "../../shared/time-field.component";
import { timeZoneOptions } from "../../shared/time-zones";
import { ToolPageComponent } from "../../shared/tool-page.component";
import { ErrorMessageComponent } from "../../shared/error-message.component";
import { ConfirmationService } from "../../shared/confirmation-dialog.component";
import { formatDateTime } from "../../shared/format-date-time";
import { RemindersManagement, STATUS_LABEL } from "./reminders.management";
import { Reminder } from "./reminders.service";

@Component({
  selector: "app-reminders-page",
  imports: [
    ToolPageComponent,
    ErrorMessageComponent,
    NbButtonModule,
    NbInputModule,
    DmyDatepickerModule,
    TimeFieldComponent,
    NgTemplateOutlet,
    RouterLink,
  ],
  providers: [RemindersManagement],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "(document:keydown.escape)": "closePicker()" },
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
    <div class="columns">
      <form
        class="reminder-form pt-form"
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
            <label for="reminder-date">Ngày</label>
            <input
              #d
              id="reminder-date"
              nbInput
              fullWidth
              autocomplete="off"
              placeholder="DD/MM/YYYY"
              [nbDatepicker]="datePicker"
              [value]="dateText()"
              (input)="typeDue(d.value, timeText())"
              [attr.aria-invalid]="
                state.fieldErrors().localDueAt ? 'true' : null
              "
              [attr.aria-describedby]="
                state.fieldErrors().localDueAt ? 'reminder-due-error' : null
              "
            />
            <nb-datepicker
              #datePicker
              format="dd/MM/yyyy"
              (dateChange)="pickDate($event)"
            />
          </div>
          <div>
            <label for="reminder-time">Giờ</label>
            <app-time-field
              fieldId="reminder-time"
              [value]="timeText()"
              (changed)="typeDue(dateText(), $event)"
              [invalid]="!!state.fieldErrors().localDueAt"
              [describedBy]="
                state.fieldErrors().localDueAt ? 'reminder-due-error' : ''
              "
            />
          </div>
        </div>
        @if (state.fieldErrors().localDueAt) {
          <p id="reminder-due-error" role="alert">
            {{ state.fieldErrors().localDueAt }}
          </p>
        }
        <div>
          <label for="reminder-zone">Múi giờ</label>
          <select
            #z
            id="reminder-zone"
            class="native-select"
            (change)="state.patch({ timeZone: z.value })"
            [attr.aria-invalid]="state.fieldErrors().timeZone ? 'true' : null"
            [attr.aria-describedby]="
              state.fieldErrors().timeZone ? 'reminder-zone-error' : null
            "
          >
            @for (zone of zones(); track zone.value) {
              <option
                [value]="zone.value"
                [selected]="zone.value === state.form().timeZone"
              >
                {{ zone.label }}
              </option>
            }
          </select>
          @if (state.fieldErrors().timeZone) {
            <p id="reminder-zone-error" role="alert">
              {{ state.fieldErrors().timeZone }}
            </p>
          }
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
      <div class="lists">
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
                <ng-container
                  *ngTemplateOutlet="item; context: { $implicit: r }"
                />
              } @empty {
                <p data-empty>Chưa có nhắc nhở sắp tới.</p>
              }
            </section>
            <section aria-labelledby="completed-title">
              <h2 id="completed-title">Hoàn tất</h2>
              @for (r of state.completed(); track r.id) {
                <ng-container
                  *ngTemplateOutlet="item; context: { $implicit: r }"
                />
              } @empty {
                <p>Chưa có nhắc nhở hoàn tất.</p>
              }
            </section>
          }
        }
      </div>
    </div>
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
            outline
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
      /* Form and list side by side when there is room: a new reminder shows up next to where it was typed. */
      .columns {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(100%, 24rem), 1fr));
        gap: var(--pt-space-5);
        align-items: start;
      }
      .lists {
        min-width: 0;
      }
      .reminder-form {
        gap: var(--pt-space-2);
      }
      .reminder-form label {
        font-size: var(--pt-text-sm);
        font-weight: 600;
      }
      .reminder-form > p,
      .row p {
        margin: 0;
        color: var(--pt-danger);
      }
      .reminder-form h2,
      .lists section:first-of-type h2 {
        margin-block-start: 0;
      }
      .reminder-form [nbInput] {
        --input-medium-max-width: 100%;
        max-width: 100%;
        min-width: 0;
      }
      .row > div {
        display: grid;
        gap: var(--pt-space-2);
        min-width: 0;
      }
      .row {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(9rem, 100%), 1fr));
        gap: var(--pt-space-3);
      }
      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: var(--pt-space-2);
      }
      .reminder {
        padding: var(--pt-space-3);
        border: 1px solid var(--pt-border);
        border-radius: var(--pt-radius);
        margin-bottom: var(--pt-space-2);
        background: var(--pt-surface);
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
  /** Date and time are typed apart; the form gets "YYYY-MM-DDTHH:mm" once both are complete, "" before that. */
  typeDue(date: string, time: string): void {
    this.dateText.set(date);
    this.timeText.set(time);
    this.state.patch({ localDueAt: dmyToLocal(`${date} ${time}`) ?? "" });
  }
  pickDate(date: Date): void {
    const [y, m, d] = [date.getFullYear(), date.getMonth() + 1, date.getDate()];
    this.typeDue(
      `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}/${y}`,
      this.timeText(),
    );
  }
  closePicker(): void {
    const picker = this.datePicker();
    if (!picker?.isShown) return;
    this.host.nativeElement
      .querySelector<HTMLInputElement>("#reminder-date")
      ?.focus();
    picker.hide();
  }
  private readonly datePicker =
    viewChild<NbDatepickerComponent<Date>>("datePicker");
  readonly state = inject(RemindersManagement);
  readonly label = STATUS_LABEL;
  readonly zones = computed(() =>
    timeZoneOptions(this.state.editing()?.timeZone),
  );
  readonly targetId = inject(ActivatedRoute).snapshot.paramMap.get("id");
  private readonly confirm = inject(ConfirmationService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  readonly dateText = signal("");
  readonly timeText = signal("");

  constructor() {
    // Form reset/edit from outside the fields (save, cancel, edit) rewrites the texts; typing does not.
    effect(() => {
      const local = this.state.form().localDueAt,
        shown = untracked(() => `${this.dateText()} ${this.timeText()}`);
      if ((dmyToLocal(shown) ?? "") === local) return;
      const [date = "", time = ""] = localToDmy(local).split(" ");
      this.dateText.set(date);
      this.timeText.set(time);
      // The calendar only follows typing and its own choice; without this it opens on today's month.
      const picker = untracked(this.datePicker);
      if (!picker) return;
      picker.value = local ? new Date(local) : (null as unknown as Date);
      picker.visibleDate = local ? new Date(local) : new Date();
    });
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
