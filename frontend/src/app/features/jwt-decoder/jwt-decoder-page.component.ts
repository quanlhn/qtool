import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from "@angular/core";
import { NbButtonModule, NbInputModule } from "@nebular/theme";
import { CopyCodeComponent } from "../../shared/copy-code.component";
import { ToolPageComponent } from "../../shared/tool-page.component";
import { decodeJwt } from "./services/jwt";

/** /tools/jwt-decoder — FR-19. The token stays in this component's memory: no storage, URL, log or request. */
@Component({
  selector: "app-jwt-decoder-page",
  imports: [
    ToolPageComponent,
    CopyCodeComponent,
    NbButtonModule,
    NbInputModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-tool-page title="Giải mã JWT">
    <p class="notice">
      <strong>Chữ ký không được kiểm tra.</strong> Trang này chỉ đọc nội dung
      token, không chứng minh token là thật hay còn được máy chủ chấp nhận.
    </p>
    <div class="pt-split">
      <div class="pt-form pt-form--wide">
        <div class="pt-field">
          <label for="jwt-input">Token</label>
          <textarea
            #box
            id="jwt-input"
            class="pt-editor"
            nbInput
            fullWidth
            rows="10"
            spellcheck="false"
            autocomplete="off"
            [value]="token()"
            (input)="edit(box.value)"
            [attr.aria-invalid]="!!error()"
            aria-describedby="jwt-input-error jwt-input-hint"
          ></textarea>
          <p id="jwt-input-hint" class="hint">
            Dán được cả dạng “Bearer …”. Token được đọc trên trình duyệt, không
            gửi đi và không lưu lại.
          </p>
          @if (error()) {
            <p id="jwt-input-error" role="alert">{{ error() }}</p>
          }
        </div>
        <div class="pt-actions">
          <button
            nbButton
            type="button"
            [disabled]="!token()"
            (click)="edit(''); box.focus()"
          >
            Xóa token
          </button>
        </div>
      </div>
      <div class="pt-stack">
        @if (decoded(); as jwt) {
          <dl data-jwt-times>
            <div>
              <dt>Thuật toán ghi trong header</dt>
              <dd>
                {{ jwt.algorithm }}
                @if (jwt.algorithm === "none") {
                  — token không có chữ ký
                }
              </dd>
            </div>
            @for (t of jwt.times; track t.claim) {
              <div [class.warn]="t.state === 'warning'">
                <dt>{{ t.label }}</dt>
                <dd>
                  <strong>{{ t.note }}</strong>
                  <span>{{ t.local }} ({{ timeZone }})</span>
                  <code>{{ t.iso }}</code>
                </dd>
              </div>
            }
            @if (!jwt.hasExpiry) {
              <div class="warn">
                <dt>Hết hạn (exp)</dt>
                <dd>Token không ghi thời điểm hết hạn.</dd>
              </div>
            }
          </dl>
          <app-copy-code label="Header" [rows]="5" [value]="jwt.header" />
          <app-copy-code label="Payload" [rows]="12" [value]="jwt.payload" />
          <app-copy-code
            label="Chữ ký (chưa kiểm tra)"
            [rows]="2"
            [value]="jwt.signature"
          />
        } @else if (!error()) {
          <p class="hint">Dán token để xem header, payload và hạn dùng.</p>
        }
      </div>
    </div>
  </app-tool-page>`,
  styles: [
    `
      .notice {
        padding: var(--pt-space-3) var(--pt-space-4);
        background: var(--pt-warning-soft);
        border-inline-start: 3px solid var(--pt-warning);
        border-radius: 0 var(--pt-radius) var(--pt-radius) 0;
      }
      dl {
        display: grid;
        gap: var(--pt-space-2);
        margin: 0;
      }
      dl > div {
        padding: var(--pt-space-3);
        background: var(--pt-surface);
        border: 1px solid var(--pt-border);
        border-radius: var(--pt-radius);
      }
      dl > .warn {
        border-inline-start: 3px solid var(--pt-warning);
      }
      dt {
        color: var(--pt-text-muted);
        font-size: var(--pt-text-sm);
      }
      dd {
        display: grid;
        margin: 0;
        overflow-wrap: anywhere;
      }
    `,
  ],
})
export class JwtDecoderPageComponent {
  readonly token = signal("");
  readonly timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  private readonly now = signal(Date.now());
  private readonly result = computed(() =>
    this.token().trim()
      ? decodeJwt(this.token(), this.now(), this.timeZone)
      : null,
  );
  readonly decoded = computed(() => {
    const r = this.result();
    return r?.ok ? r.value : null;
  });
  readonly error = computed(() => {
    const r = this.result();
    return r && !r.ok ? r.error : "";
  });
  constructor() {
    // Keeps "còn hạn" honest while the page stays open.
    const timer = setInterval(() => this.now.set(Date.now()), 10_000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }
  edit(value: string): void {
    this.now.set(Date.now());
    this.token.set(value);
  }
}
