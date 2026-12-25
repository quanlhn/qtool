import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
} from "@angular/core";
import { NbCheckboxModule, NbInputModule, NbRadioModule } from "@nebular/theme";
import { DmyDatepickerModule } from "../../shared/dmy-datepicker.module";
import { ToolPageComponent } from "../../shared/tool-page.component";
import { formatDmy } from "../date-calculator/services/civil-date";
import { Field, WorkingDaysManagement } from "./working-days.management";

/** /tools/working-days — FR-29. */
@Component({
  selector: "app-working-days-page",
  imports: [
    ToolPageComponent,
    NbCheckboxModule,
    DmyDatepickerModule,
    NbInputModule,
    NbRadioModule,
  ],
  providers: [WorkingDaysManagement],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-tool-page title="Ngày làm việc">
    <div class="pt-split">
      <div class="pt-form pt-form--wide">
        <fieldset class="pt-field">
          <legend>Chế độ</legend>
          <nb-radio-group
            class="pt-radio-row"
            name="workdays-mode"
            [value]="state.mode()"
            (valueChange)="state.mode.set($event)"
          >
            <nb-radio value="count">Đếm ngày làm việc</nb-radio>
            <nb-radio value="add">Cộng/trừ ngày làm việc</nb-radio>
          </nb-radio-group>
        </fieldset>
        <div class="pt-field-row">
          @for (f of fields(); track f.id) {
            <div class="pt-field">
              <label [for]="'workdays-' + f.id">{{ f.label }}</label>
              @if (f.id === "offset") {
                <input
                  #box
                  nbInput
                  fullWidth
                  autocomplete="off"
                  placeholder="10 hoặc -10"
                  [id]="'workdays-' + f.id"
                  [value]="state.values()[f.id]"
                  (input)="state.set(f.id, box.value)"
                />
              } @else {
                <input
                  #box
                  nbInput
                  fullWidth
                  autocomplete="off"
                  placeholder="DD/MM/YYYY"
                  [id]="'workdays-' + f.id"
                  [nbDatepicker]="picker"
                  [value]="state.values()[f.id]"
                  (input)="state.set(f.id, box.value)"
                  [attr.aria-invalid]="!!state.errors()[f.id]"
                  [attr.aria-describedby]="'workdays-' + f.id + '-error'"
                />
                <nb-datepicker
                  #picker
                  format="dd/MM/yyyy"
                  (dateChange)="pick(f.id, $event)"
                />
              }
              @if (state.errors()[f.id]; as e) {
                <p [id]="'workdays-' + f.id + '-error'" role="alert">{{ e }}</p>
              }
            </div>
          }
        </div>
        @if (state.mode() === "count") {
          <nb-checkbox
            [checked]="state.includeStart()"
            (checkedChange)="state.includeStart.set($event)"
            >Tính cả ngày bắt đầu</nb-checkbox
          >
        }
        <fieldset class="pt-field">
          <legend>Ngày nghỉ hằng tuần</legend>
          <div class="weekdays">
            @for (d of weekdays; track d.day) {
              <nb-checkbox
                [checked]="state.weeklyOff().has(d.day)"
                (checkedChange)="state.toggleWeekday(d.day, $event)"
                >{{ d.label }}</nb-checkbox
              >
            }
          </div>
        </fieldset>
        <div class="pt-field">
          <label for="workdays-holidays">Ngày lễ, ngày nghỉ riêng</label>
          <textarea
            #list
            id="workdays-holidays"
            nbInput
            fullWidth
            rows="6"
            spellcheck="false"
            autocomplete="off"
            [placeholder]="placeholder"
            [value]="state.holidayText()"
            (input)="state.setHolidays(list.value)"
            [attr.aria-invalid]="!!state.holidays().errors.length"
            aria-describedby="workdays-holidays-error workdays-holidays-hint"
          ></textarea>
          @if (state.holidays().errors.length) {
            <div id="workdays-holidays-error" role="alert" class="problems">
              @for (e of listErrors(); track e) {
                <p>{{ e }}</p>
              }
            </div>
          }
          <p id="workdays-holidays-hint" class="hint">
            Mỗi dòng một ngày DD/MM/YYYY, một khoảng “ngày - ngày”, hoặc DD/MM
            cho mọi năm; có thể ghi chú phía sau. Công cụ không có sẵn lịch nghỉ
            chính thức, hãy nhập theo thông báo áp dụng cho bạn.
            {{ state.holidayCount() }}
          </p>
        </div>
        <nb-checkbox
          [checked]="state.remember()"
          (checkedChange)="state.setRemember($event)"
          >Nhớ danh sách trên thiết bị này</nb-checkbox
        >
        @if (state.storageError()) {
          <p role="alert" class="problems">{{ state.storageError() }}</p>
        }
      </div>
      <div aria-live="polite">
        @if (state.result(); as r) {
          @if (r.error) {
            <p class="problems" role="alert">{{ r.error }}</p>
          } @else {
            <div class="result">
              <p class="main" data-workdays-result>{{ r.main }}</p>
              <p>{{ r.detail }}</p>
              @if (r.holidays?.length) {
                <ul>
                  @for (h of r.holidays; track h) {
                    <li>{{ h }}</li>
                  }
                </ul>
                @if (r.hidden) {
                  <p>và {{ r.hidden }} ngày khác.</p>
                }
              }
            </div>
          }
        } @else {
          <p class="hint">
            {{
              state.holidays().errors.length
                ? "Sửa danh sách ngày lễ để xem kết quả."
                : "Nhập đủ ngày hợp lệ để xem kết quả."
            }}
          </p>
        }
      </div>
    </div>
  </app-tool-page>`,
  styles: [
    `
      .weekdays {
        display: flex;
        flex-wrap: wrap;
        gap: var(--pt-space-2) var(--pt-space-4);
      }
      textarea {
        resize: vertical;
      }
      .problems,
      .problems p {
        margin: 0;
        color: var(--pt-danger);
      }
      .result {
        padding: var(--pt-space-4);
        background: var(--pt-accent-soft);
        border-radius: var(--pt-radius-lg);
      }
      .result p {
        margin: 0;
      }
      .result .main {
        color: var(--pt-accent-hover);
        font-size: var(--pt-text-lg);
        font-weight: 600;
      }
      ul {
        margin: var(--pt-space-2) 0 0;
        padding-inline-start: var(--pt-space-5);
      }
    `,
  ],
})
export class WorkingDaysPageComponent {
  readonly state = inject(WorkingDaysManagement);
  readonly placeholder =
    "01/01 Tết Dương lịch\n10/02/2027 - 12/02/2027 nghỉ công ty";
  readonly weekdays = [
    { day: 1, label: "T2" },
    { day: 2, label: "T3" },
    { day: 3, label: "T4" },
    { day: 4, label: "T5" },
    { day: 5, label: "T6" },
    { day: 6, label: "T7" },
    { day: 0, label: "CN" },
  ];
  private readonly modes: Record<
    "count" | "add",
    readonly { id: Field; label: string }[]
  > = {
    count: [
      { id: "start", label: "Từ ngày" },
      { id: "end", label: "Đến ngày" },
    ],
    add: [
      { id: "base", label: "Ngày gốc" },
      { id: "offset", label: "Số ngày làm việc" },
    ],
  };
  readonly fields = computed(() => this.modes[this.state.mode()]);
  readonly listErrors = computed(() =>
    this.state.holidays().errors.slice(0, 5),
  );
  pick(field: Field, date: Date): void {
    this.state.set(
      field,
      formatDmy({
        year: date.getFullYear(),
        month: date.getMonth() + 1,
        day: date.getDate(),
      }),
    );
  }
}
