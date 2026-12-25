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
import { ICONS } from "../../shared/icons";
import { ToolSymbolPipe } from "../../shared/tool-symbol.pipe";
import { formatDateTime } from "../../shared/format-date-time";
import {
  NotificationItem,
  NotificationsManagement,
} from "./notifications.management";

/** Header inbox: bell with the unread number (the name says it in words), newest 50, open → reminder, mark read (FR-02-R07). */
@Component({
  selector: "app-notification-bell",
  imports: [RouterLink, NbButtonModule, ToolSymbolPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<button
      #toggle
      nbButton
      ghost
      size="small"
      type="button"
      class="bell"
      title="Thông báo"
      aria-controls="notification-panel"
      [attr.aria-expanded]="open()"
      (click)="open.set(!open())"
    >
      <span aria-hidden="true" [innerHTML]="icon | toolSymbol"></span>
      @if (state.inbox().unreadCount) {
        <span class="badge" aria-hidden="true">{{
          state.inbox().unreadCount > 99 ? "99+" : state.inbox().unreadCount
        }}</span>
      }
      <span class="visually-hidden" data-unread
        >Thông báo{{
          state.inbox().unreadCount
            ? ": " + state.inbox().unreadCount + " chưa đọc"
            : ""
        }}</span
      >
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
        <a
          class="settings-link"
          routerLink="/settings/notifications"
          (click)="open.set(false)"
          >Cài đặt thông báo</a
        >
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
      .bell {
        position: relative;
        width: 40px;
        height: 40px;
        padding: 0;
      }
      .badge {
        position: absolute;
        inset-block-start: 1px;
        inset-inline-end: 0;
        min-width: 18px;
        padding-inline: 4px;
        color: var(--pt-surface);
        background: var(--pt-danger);
        border-radius: 9px;
        font-size: 0.75rem;
        font-weight: 600;
        line-height: 18px;
      }
      .panel {
        position: absolute;
        inset-inline-end: 0;
        top: 100%;
        width: min(24rem, calc(100vw - 1rem));
        max-height: 70vh;
        overflow: auto;
        z-index: 1100;
        background: var(--pt-surface);
        border: 1px solid var(--pt-border);
        border-radius: var(--pt-radius-lg);
        box-shadow: var(--pt-shadow-overlay);
        padding: var(--pt-space-3);
        white-space: normal;
      }
      @media (max-width: 600px) {
        .panel {
          position: fixed;
          inset-inline: var(--pt-space-2);
          top: 3.25rem;
          width: auto;
        }
      }
      .panel-head {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        align-items: center;
        gap: var(--pt-space-2);
      }
      .panel h2 {
        font-size: 1rem;
        margin: 0;
      }
      .settings-link {
        display: inline-block;
        margin-block-start: var(--pt-space-2);
        font-size: var(--pt-text-sm);
      }
      ul {
        list-style: none;
        padding: 0;
        margin: var(--pt-space-2) 0 0;
      }
      li {
        display: grid;
        gap: var(--pt-space-1);
        padding: var(--pt-space-2) 0;
        border-top: 1px solid var(--pt-border);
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
  readonly icon = ICONS.bell;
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
