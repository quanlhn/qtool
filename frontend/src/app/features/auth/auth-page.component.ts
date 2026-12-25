import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  signal,
} from "@angular/core";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { NbButtonModule, NbInputModule } from "@nebular/theme";
import { ToolPageComponent } from "../../shared/tool-page.component";
import { ErrorMessageComponent } from "../../shared/error-message.component";
import { AuthManagement } from "../../core/auth/auth.management";
import { safeReturnUrl } from "../../core/auth/return-url";
import { ApiError } from "../../core/api/api-client.service";

/** /login and /register (FR-01-A01–A04, A08). Mode comes from route data. */
@Component({
  selector: "app-auth-page",
  imports: [
    ToolPageComponent,
    ErrorMessageComponent,
    NbButtonModule,
    NbInputModule,
    RouterLink,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-tool-page [title]="register ? 'Đăng ký' : 'Đăng nhập'">
    @if (auth.state().status === "error") {
      <app-error-message
        [message]="auth.state().error ?? ''"
        [retryable]="true"
        (retry)="auth.retry()"
      />
    }
    <form
      class="auth-form"
      novalidate
      (submit)="$event.preventDefault(); submit()"
    >
      <label for="auth-username">Tên đăng nhập</label>
      <input
        #u
        id="auth-username"
        nbInput
        fullWidth
        autocomplete="username"
        [value]="username()"
        (input)="username.set(u.value)"
        [attr.aria-invalid]="usernameError() ? 'true' : null"
        [attr.aria-describedby]="
          usernameError()
            ? 'auth-username-error'
            : register
              ? 'auth-username-hint'
              : null
        "
      />
      @if (register) {
        <p id="auth-username-hint" class="hint">
          3–32 ký tự: chữ thường a–z, số, dấu chấm, gạch dưới, gạch ngang.
        </p>
      }
      @if (usernameError()) {
        <p id="auth-username-error" role="alert">{{ usernameError() }}</p>
      }
      <label for="auth-password">Mật khẩu</label>
      <input
        #p
        id="auth-password"
        nbInput
        fullWidth
        type="password"
        [attr.autocomplete]="register ? 'new-password' : 'current-password'"
        [value]="password()"
        (input)="password.set(p.value)"
        [attr.aria-invalid]="passwordError() ? 'true' : null"
        [attr.aria-describedby]="
          passwordError()
            ? 'auth-password-error'
            : register
              ? 'auth-password-hint'
              : null
        "
      />
      @if (register) {
        <p id="auth-password-hint" class="hint">8–72 ký tự.</p>
      }
      @if (passwordError()) {
        <p id="auth-password-error" role="alert">{{ passwordError() }}</p>
      }
      @if (formError()) {
        <app-error-message [message]="formError()" />
      }
      <button nbButton status="primary" type="submit" [disabled]="busy()">
        {{ busy() ? "Đang gửi…" : register ? "Đăng ký" : "Đăng nhập" }}
      </button>
    </form>
    <p class="switch">
      @if (register) {
        Đã có tài khoản?
        <a routerLink="/login" [queryParams]="{ returnUrl }">Đăng nhập</a>
      } @else {
        Chưa có tài khoản?
        <a routerLink="/register" [queryParams]="{ returnUrl }">Đăng ký</a>
      }
    </p>
  </app-tool-page>`,
  styles: [
    `
      .auth-form {
        display: grid;
        gap: var(--pt-space-2);
        max-width: 24rem;
      }
      .auth-form [nbInput] {
        --input-medium-max-width: 100%;
      }
      .switch {
        margin-block-start: var(--pt-space-4);
      }
      .hint {
        margin: 0;
        font-size: 0.875rem;
      }
      .auth-form button {
        justify-self: start;
        margin-top: var(--pt-space-2);
      }
    `,
  ],
})
export class AuthPageComponent {
  readonly auth = inject(AuthManagement);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  readonly register = this.route.snapshot.data["mode"] === "register";
  readonly returnUrl = safeReturnUrl(
    this.route.snapshot.queryParamMap.get("returnUrl"),
  );
  readonly username = signal("");
  readonly password = signal("");
  readonly usernameError = signal("");
  readonly passwordError = signal("");
  readonly formError = signal("");
  readonly busy = signal(false);

  constructor() {
    // Already signed in (or just signed in): go to the remembered internal target.
    effect(() => {
      if (this.auth.state().status === "authenticated")
        void this.router.navigateByUrl(this.returnUrl, { replaceUrl: true });
    });
  }

  async submit(): Promise<void> {
    this.usernameError.set(this.username().trim() ? "" : "Nhập username.");
    this.passwordError.set(this.password() ? "" : "Nhập mật khẩu.");
    this.formError.set("");
    if (this.usernameError() || this.passwordError()) return;
    this.busy.set(true);
    try {
      const credentials = {
        username: this.username(),
        password: this.password(),
      };
      await (this.register
        ? this.auth.register(credentials)
        : this.auth.login(credentials));
    } catch (error) {
      const e = error as ApiError;
      this.usernameError.set(e.fieldMessage("username"));
      this.passwordError.set(e.fieldMessage("password"));
      if (!this.usernameError() && !this.passwordError())
        this.formError.set(e.message);
    } finally {
      this.busy.set(false);
    }
  }
}
