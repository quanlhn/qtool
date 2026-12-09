import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  inject,
  signal,
  viewChild,
} from "@angular/core";
import { Router, RouterLink } from "@angular/router";
import { NbButtonModule } from "@nebular/theme";
import { AuthManagement } from "../core/auth/auth.management";
import { PRIVATE_PREFIXES } from "../core/auth/auth.guard";
import { NotificationBellComponent } from "../features/notifications/notification-bell.component";

/** Header account area (FR-01-A06–A08): guest links, inbox + username menu with logout, or a connection error with retry. */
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
        <div class="account-menu">
          <button
            #toggle
            nbButton
            ghost
            size="small"
            type="button"
            aria-controls="account-menu"
            [attr.aria-expanded]="menuOpen()"
            (click)="menuOpen.set(!menuOpen())"
          >
            <span class="username" data-username>{{
              auth.user()?.username
            }}</span>
            <span aria-hidden="true">▾</span>
          </button>
          @if (menuOpen()) {
            <div id="account-menu" class="menu" (keydown.escape)="closeMenu()">
              <button
                nbButton
                ghost
                fullWidth
                size="small"
                type="button"
                [disabled]="busy()"
                (click)="logout()"
              >
                Đăng xuất
              </button>
            </div>
          }
        </div>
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
      .account-menu {
        position: relative;
      }
      .menu {
        position: absolute;
        inset-inline-end: 0;
        top: 100%;
        min-width: 10rem;
        z-index: 1100;
        margin-block-start: var(--pt-space-1);
        padding: var(--pt-space-1);
        background: var(--pt-surface);
        border: 1px solid var(--pt-border);
        border-radius: var(--pt-radius-lg);
        box-shadow: var(--pt-shadow-overlay);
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
  readonly menuOpen = signal(false);
  private readonly toggle = viewChild<ElementRef<HTMLButtonElement>>("toggle");
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  closeMenu(): void {
    this.menuOpen.set(false);
    this.toggle()?.nativeElement.focus();
  }

  @HostListener("document:click", ["$event"]) outside(event: MouseEvent): void {
    if (
      this.menuOpen() &&
      !this.host.nativeElement
        .querySelector(".account-menu")
        ?.contains(event.target as Node)
    )
      this.menuOpen.set(false);
  }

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
      this.menuOpen.set(false);
    } catch {
      this.error.set("Không đăng xuất được, hãy thử lại.");
    } finally {
      this.busy.set(false);
    }
  }
}
