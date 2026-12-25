import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  inject,
} from "@angular/core";
import { NbButtonModule, NbInputModule } from "@nebular/theme";
import { CopyButtonComponent } from "../../shared/copy-button.component";
import { ICONS } from "../../shared/icons";
import { ToolPageComponent } from "../../shared/tool-page.component";
import { ToolSymbolPipe } from "../../shared/tool-symbol.pipe";
import { LunarCalendarManagement } from "./lunar-calendar.management";

const STEPS: Readonly<Record<string, number>> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -7,
  ArrowDown: 7,
};
/** /tools/lunar-calendar — FR-31. */
@Component({
  selector: "app-lunar-calendar-page",
  imports: [
    ToolPageComponent,
    CopyButtonComponent,
    ToolSymbolPipe,
    NbButtonModule,
    NbInputModule,
  ],
  providers: [LunarCalendarManagement],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "(document:visibilitychange)": "state.refreshToday()" },
  template: `<app-tool-page title="Lịch âm dương">
    <div class="page">
      <div class="pt-form calendar">
        <div class="bar">
          <button
            nbButton
            type="button"
            size="small"
            aria-label="Tháng trước"
            (click)="state.moveMonth(-1)"
          >
            ‹
          </button>
          <h2 aria-live="polite">{{ state.title() }}</h2>
          <button
            nbButton
            type="button"
            size="small"
            aria-label="Tháng sau"
            (click)="state.moveMonth(1)"
          >
            ›
          </button>
          <button
            nbButton
            type="button"
            size="small"
            (click)="state.select(state.today())"
          >
            Hôm nay
          </button>
        </div>
        <table (keydown)="move($event)">
          <thead>
            <tr>
              @for (w of state.weekdays; track w) {
                <th scope="col">{{ w }}</th>
              }
            </tr>
          </thead>
          <tbody>
            @for (week of state.weeks(); track week[0].day) {
              <tr>
                @for (d of week; track d.day) {
                  <td>
                    <button
                      type="button"
                      class="day"
                      [class.outside]="d.outside"
                      [class.today]="d.day === state.today()"
                      [attr.data-day]="d.day"
                      [attr.aria-label]="d.label"
                      [attr.aria-pressed]="d.day === state.selected()"
                      [attr.aria-current]="
                        d.day === state.today() ? 'date' : null
                      "
                      [tabindex]="d.day === state.selected() ? 0 : -1"
                      (click)="state.select(d.day)"
                    >
                      <span>{{ d.solar }}</span>
                      <small [class.notable]="d.notable">{{ d.lunar }}</small>
                    </button>
                  </td>
                }
              </tr>
            }
          </tbody>
        </table>
        <div class="detail" role="status" data-lunar-detail>
          <p>{{ state.detail().solar }}, {{ state.detail().distance }}</p>
          <p class="lunar">
            {{ state.detail().lunar }}
            <app-copy-button
              label="ngày âm"
              [value]="state.detail().short + ' âm lịch'"
            />
          </p>
          <p class="hint">{{ state.detail().names }}</p>
        </div>
      </div>
      <div class="pt-stack">
        <form
          class="pt-form"
          novalidate
          (submit)="$event.preventDefault()"
          aria-label="Tra ngày"
        >
          <div class="pt-field">
            <label for="lunar-solar">Ngày dương</label>
            <div class="pt-inline-control">
              <input
                #solar
                id="lunar-solar"
                nbInput
                autocomplete="off"
                placeholder="DD/MM/YYYY"
                [value]="state.solarText()"
                (input)="
                  state.solarText.set(solar.value); state.solarResult.set('')
                "
                (keydown.enter)="state.findSolar()"
                [attr.aria-invalid]="!!state.solarError()"
                aria-describedby="lunar-solar-error"
              />
              <button nbButton type="button" (click)="state.findSolar()">
                Đổi sang âm
              </button>
            </div>
            @if (state.solarError()) {
              <p id="lunar-solar-error" role="alert">
                {{ state.solarError() }}
              </p>
            } @else if (state.solarResult()) {
              <p role="status">{{ state.solarResult() }}</p>
            }
          </div>
          <div class="pt-field">
            <label for="lunar-lunar">Ngày âm</label>
            <div class="pt-inline-control">
              <input
                #lunar
                id="lunar-lunar"
                nbInput
                autocomplete="off"
                placeholder="ví dụ: 15/8/2026"
                [value]="state.lunarText()"
                (input)="
                  state.lunarText.set(lunar.value); state.lunarResult.set('')
                "
                (keydown.enter)="state.findLunar()"
                [attr.aria-invalid]="!!state.lunarError()"
                aria-describedby="lunar-lunar-error"
              />
              <button nbButton type="button" (click)="state.findLunar()">
                Đổi sang dương
              </button>
            </div>
            <label class="check"
              ><input
                #leap
                type="checkbox"
                [checked]="state.leap()"
                (change)="
                  state.leap.set(leap.checked); state.lunarResult.set('')
                "
              />
              Tháng nhuận</label
            >
            @if (state.lunarError()) {
              <p id="lunar-lunar-error" role="alert">
                {{ state.lunarError() }}
              </p>
            } @else if (state.lunarResult()) {
              <p role="status">{{ state.lunarResult() }}</p>
            }
          </div>
        </form>
        <section aria-labelledby="lunar-upcoming">
          <h2 id="lunar-upcoming">Sắp tới</h2>
          <ul class="events">
            @for (e of state.upcoming(); track e.name + e.index) {
              <li>
                <button
                  type="button"
                  class="event"
                  (click)="state.select(e.day)"
                >
                  <span class="name">{{ e.name }}</span>
                  <span class="hint"
                    >{{ e.date }}{{ e.lunar ? " (" + e.lunar + ")" : "" }}</span
                  >
                  <strong>{{ e.distance }}</strong>
                </button>
                @if (e.index >= 0) {
                  <button
                    class="pt-icon-button danger"
                    type="button"
                    [attr.aria-label]="'Xóa ' + e.name"
                    [title]="'Xóa ' + e.name"
                    (click)="state.removeEvent(e.index)"
                    [innerHTML]="icons.delete | toolSymbol"
                  ></button>
                }
              </li>
            }
          </ul>
        </section>
        <form
          class="pt-form"
          novalidate
          (submit)="$event.preventDefault(); add(name, byLunar.checked)"
        >
          <div class="pt-field">
            <label for="lunar-event"
              >Nhắc lại hằng năm ngày {{ state.detail().short }} âm</label
            >
            <div class="pt-inline-control">
              <input
                #name
                id="lunar-event"
                nbInput
                autocomplete="off"
                placeholder="ví dụ: Giỗ ông"
                [attr.aria-invalid]="!!state.eventError()"
                aria-describedby="lunar-event-error lunar-event-hint"
              />
              <button nbButton status="primary" type="submit">Thêm</button>
            </div>
            <label class="check"
              ><input #byLunar type="checkbox" checked /> Tính theo âm lịch (bỏ
              chọn để theo dương lịch)</label
            >
            @if (state.eventError()) {
              <p id="lunar-event-error" role="alert">
                {{ state.eventError() }}
              </p>
            }
            @if (state.storageError()) {
              <p role="alert">{{ state.storageError() }}</p>
            }
            <p id="lunar-event-hint" class="hint">
              Chọn ngày trên lịch rồi đặt tên. Danh sách lưu trên trình duyệt
              này. Tháng nhuận tính như tháng thường; ngày 30 của tháng thiếu
              tính vào ngày 29.
            </p>
          </div>
        </form>
      </div>
    </div>
    <p class="hint source">
      Tính theo giờ Việt Nam (UTC+7), từ năm 1968 đến 2100. Vài năm Tết ở Việt
      Nam lệch một ngày so với Trung Quốc, ví dụ 2030. Giỗ Tổ, Tết và các ngày
      lễ ở đây chỉ để đếm ngày; lịch nghỉ làm theo thông báo chính thức.
    </p>
  </app-tool-page>`,
  styles: [
    `
      .page {
        display: grid;
        grid-template-columns: minmax(0, 6fr) minmax(0, 5fr);
        gap: var(--pt-space-5);
        align-items: start;
      }
      p,
      h2 {
        margin: 0;
      }
      h2 {
        font-size: 1.125rem;
      }
      .calendar {
        max-width: none;
      }
      .bar {
        display: flex;
        align-items: center;
        gap: var(--pt-space-2);
      }
      .bar h2 {
        min-width: 7.5rem;
        text-align: center;
      }
      .bar button:last-child {
        white-space: nowrap;
        margin-inline-start: auto;
      }
      table {
        width: 100%;
        table-layout: fixed;
        border-collapse: collapse;
      }
      th {
        padding: var(--pt-space-1);
        color: var(--pt-text-muted);
        font-size: var(--pt-text-sm);
        text-align: center;
      }
      td {
        padding: 1px;
      }
      .day {
        display: grid;
        justify-items: center;
        gap: 2px;
        width: 100%;
        height: auto;
        padding: var(--pt-space-2) 0;
        color: var(--pt-text);
        background: none;
        border: 1px solid transparent;
        border-radius: var(--pt-radius);
        font: 500 1.0625rem/1.2 var(--pt-font);
        cursor: pointer;
      }
      .day small {
        color: var(--pt-text-muted);
        font-size: var(--pt-text-sm);
        font-weight: 400;
      }
      .day .notable {
        color: var(--pt-danger);
        font-weight: 600;
      }
      .day:hover {
        background: var(--pt-surface-muted);
      }
      .outside {
        font-weight: 400;
      }
      .outside > span {
        color: var(--pt-text-muted);
      }
      .today {
        border-color: var(--pt-accent);
      }
      .day[aria-pressed="true"],
      .day[aria-pressed="true"] > * {
        color: var(--pt-surface);
        background: var(--pt-accent);
      }
      .detail {
        padding-block-start: var(--pt-space-4);
        border-block-start: 1px solid var(--pt-border);
      }
      .lunar {
        display: flex;
        align-items: center;
        gap: var(--pt-space-2);
        font-size: 1.25rem;
        font-weight: 600;
      }
      .check {
        display: flex;
        align-items: center;
        gap: var(--pt-space-2);
        font-weight: 400;
      }
      .pt-inline-control input {
        flex: 1;
        min-width: 0;
      }
      .pt-inline-control button {
        flex: none;
      }
      .events {
        margin: var(--pt-space-2) 0 0;
        padding: 0;
        list-style: none;
      }
      li {
        display: flex;
        align-items: center;
        border-block-end: 1px solid var(--pt-border);
      }
      .event {
        display: grid;
        flex: 1;
        grid-template-columns: minmax(0, 1fr) auto;
        gap: 0 var(--pt-space-3);
        height: auto;
        padding: var(--pt-space-2);
        color: var(--pt-text);
        background: none;
        border: 0;
        font: inherit;
        text-align: start;
        cursor: pointer;
      }
      .event:hover {
        background: var(--pt-accent-soft);
      }
      .event .hint {
        grid-row: 2;
      }
      .event strong {
        grid-area: 1 / 2 / span 2;
        align-self: center;
        font-weight: 600;
      }
      .source {
        margin-block-start: var(--pt-space-4);
      }
      @media (max-width: 600px) {
        .bar {
          gap: var(--pt-space-1);
        }
        .bar h2 {
          font-size: 1rem;
          white-space: nowrap;
        }
      }
      @media (max-width: 1000px) {
        .page {
          grid-template-columns: minmax(0, 1fr);
        }
      }
    `,
  ],
})
export class LunarCalendarPageComponent {
  readonly state = inject(LunarCalendarManagement);
  readonly icons = ICONS;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  move(event: KeyboardEvent): void {
    if (event.key === "PageUp") this.state.moveMonth(-1);
    else if (event.key === "PageDown") this.state.moveMonth(1);
    else if (STEPS[event.key])
      this.state.select(this.state.selected() + STEPS[event.key]);
    else return;
    event.preventDefault();
    afterNextRender(
      () =>
        this.host.nativeElement
          .querySelector<HTMLElement>('.day[aria-pressed="true"]')
          ?.focus(),
      { injector: this.injector },
    );
  }
  add(input: HTMLInputElement, lunar: boolean): void {
    if (this.state.addEvent(input.value, lunar)) input.value = "";
  }
}
