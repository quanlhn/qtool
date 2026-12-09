import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
} from "@angular/core";
import { Router, RouterLink } from "@angular/router";
import { NbButtonModule } from "@nebular/theme";
import { AuthManagement } from "../core/auth/auth.management";
import { PRIVATE_PREFIXES } from "../core/auth/auth.guard";
import { NotificationBellComponent } from "../features/notifications/notification-bell.component";

/** Header account area (FR-01-A06–A08): guest links, username + logout + inbox, or a connection error with retry. */
@Component({
  selector: "app-header-account",
  imports: [RouterLink, NbButtonModule, NotificationBellComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `@switch (auth.state().status) {
      @case ("unknown") {
        <span role="status" class="muted">Đang kiểm tra phiên…</span>
      }
      @case ("error") {
        <span role="alert" class="muted">Mất kết nối tài khoản</span
        ><button nbButton size="small" type="button" (click)="auth.retry()">
          Thử lại
        </button>
      }
      @case ("guest") {
        <a
          nbButton
          ghost
          size="small"
          routerLink="/login"
          [queryParams]="{ returnUrl: router.url }"
          >Đăng nhập</a
        >
        <a
          nbButton
          ghost
          size="small"
          routerLink="/register"
          [queryParams]="{ returnUrl: router.url }"
          >Đăng ký</a
        >
      }
      @case ("authenticated") {
        <app-notification-bell />
        <a nbButton ghost size="small" routerLink="/settings/notifications"
          >Cài đặt thông báo</a
        >
        <span class="username" data-username>{{ auth.user()?.username }}</span>
        <button
          nbButton
          size="small"
          type="button"
          [disabled]="busy()"
          (click)="logout()"
        >
          Đăng xuất
        </button>
      }
    }
    @if (error()) {
      <span role="alert" class="muted">{{ error() }}</span>
    }`,
  styles: [
    `
      :host {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.25rem 0.5rem;
        min-width: 0;
      }
      .username {
        font-weight: 600;
        overflow-wrap: anywhere;
        max-width: 12rem;
      }
      .muted {
        color: var(--pt-text-muted);
        font-size: var(--pt-text-sm);
      }
    `,
  ],
})
export class HeaderAccountComponent {
  readonly auth = inject(AuthManagement);
  readonly router = inject(Router);
  readonly busy = signal(false);
  readonly error = signal("");

  /** Leaves private pages first (their unsaved-change guard can cancel), then ends the session on the server. */
  async logout(): Promise<void> {
    this.error.set("");
    if (
      PRIVATE_PREFIXES.some((prefix) => this.router.url.startsWith(prefix)) &&
      !(await this.router.navigateByUrl("/"))
    )
      return;
    this.busy.set(true);
    try {
      await this.auth.logout();
    } catch {
      this.error.set("Không đăng xuất được, hãy thử lại.");
    } finally {
      this.busy.set(false);
    }
  }
}
