import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  inject,
  signal,
  viewChild,
} from "@angular/core";
import { RouterLink } from "@angular/router";
import { NbButtonModule } from "@nebular/theme";
import { formatDateTime } from "../../shared/format-date-time";
import {
  NotificationItem,
  NotificationsManagement,
} from "./notifications.management";

/** Header inbox: unread count as text, newest 50, open → reminder, mark read (FR-02-R07). */
@Component({
  selector: "app-notification-bell",
  imports: [RouterLink, NbButtonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<button
      #toggle
      nbButton
      ghost
      size="small"
      type="button"
      aria-controls="notification-panel"
      [attr.aria-expanded]="open()"
      (click)="open.set(!open())"
    >
      Thông báo<span class="count" data-unread>{{
        state.inbox().unreadCount
          ? ": " + state.inbox().unreadCount + " chưa đọc"
          : ""
      }}</span>
    </button>
    <span class="visually-hidden" role="status"
      >{{ state.inbox().unreadCount }} thông báo chưa đọc</span
    >
    @if (open()) {
      <section
        id="notification-panel"
        class="panel"
        aria-label="Thông báo"
        (keydown.escape)="close()"
      >
        <div class="panel-head">
          <h2>Thông báo</h2>
          <button
            nbButton
            size="tiny"
            type="button"
            [disabled]="!state.inbox().unreadCount"
            (click)="state.markAllRead()"
          >
            Đánh dấu tất cả đã đọc
          </button>
        </div>
        @if (state.error()) {
          <p role="alert">{{ state.error() }}</p>
        }
        <ul>
          @for (n of state.inbox().items; track n.id) {
            <li [class.unread]="!n.read">
              <a
                [routerLink]="['/tools/reminders', n.reminderId]"
                (click)="openItem(n)"
                >{{ n.reminderTitle }}</a
              >
              <small
                >{{ n.read ? "Đã đọc" : "Chưa đọc" }} · Đến hạn
                {{ time(n.dueAt, n.timeZone) }} ({{ n.timeZone }})</small
              >
              @if (!n.read) {
                <button
                  nbButton
                  size="tiny"
                  ghost
                  type="button"
                  (click)="state.markRead(n)"
                >
                  Đánh dấu đã đọc
                </button>
              }
            </li>
          } @empty {
            <li>Chưa có thông báo.</li>
          }
        </ul>
      </section>
    }`,
  styles: [
    `
      :host {
        position: relative;
        display: inline-block;
      }
      .panel {
        position: absolute;
        inset-inline-end: 0;
        top: 100%;
        width: min(24rem, calc(100vw - 1rem));
        max-height: 70vh;
        overflow: auto;
        z-index: 1100;
        background: var(--background-basic-color-1);
        border: 1px solid var(--border-basic-color-3);
        box-shadow: 0 8px 16px #0002;
        padding: 0.75rem;
      }
      .panel-head {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        align-items: center;
        gap: 0.5rem;
      }
      .panel h2 {
        font-size: 1rem;
        margin: 0;
      }
      ul {
        list-style: none;
        padding: 0;
        margin: 0.5rem 0 0;
      }
      li {
        display: grid;
        gap: 0.25rem;
        padding: 0.5rem 0;
        border-top: 1px solid var(--border-basic-color-3);
      }
      li.unread a {
        font-weight: 700;
      }
      a {
        overflow-wrap: anywhere;
      }
    `,
  ],
})
export class NotificationBellComponent {
  readonly state = inject(NotificationsManagement);
  readonly open = signal(false);
  readonly time = formatDateTime;
  private readonly toggle =
    viewChild.required<ElementRef<HTMLButtonElement>>("toggle");
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  openItem(n: NotificationItem): void {
    void this.state.markRead(n);
    this.open.set(false);
  }

  close(): void {
    this.open.set(false);
    this.toggle().nativeElement.focus();
  }

  @HostListener("document:click", ["$event"]) outside(event: MouseEvent): void {
    if (this.open() && !this.host.nativeElement.contains(event.target as Node))
      this.open.set(false);
  }
}
