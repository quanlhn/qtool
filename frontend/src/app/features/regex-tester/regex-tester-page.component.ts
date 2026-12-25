import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  computed,
  inject,
  signal,
} from "@angular/core";
import { NbButtonModule, NbInputModule } from "@nebular/theme";
import { ToolPageComponent } from "../../shared/tool-page.component";
import { CopyCodeComponent } from "../../shared/copy-code.component";
import { RegexDraftStore } from "../regex-shared/regex-draft.store";
import { RegexRunnerService } from "./services/regex-runner.service";
import {
  MAX_HIGHLIGHTED,
  explainSyntaxError,
  highlight,
  syntaxReason,
} from "./services/regex-text";
import { REGEX_PRESETS } from "../regex-shared/data/regex-presets";
import { ConfirmationService } from "../../shared/confirmation-dialog.component";

const FLAGS = [
  { id: "g", label: "mọi kết quả" },
  { id: "i", label: "bỏ qua hoa thường" },
  { id: "m", label: "^ $ theo từng dòng" },
  { id: "s", label: ". khớp cả xuống dòng" },
  { id: "u", label: "Unicode" },
  { id: "v", label: "Unicode mở rộng" },
  { id: "y", label: "khớp liền từ đầu" },
] as const;
const PAGE = 100;

@Component({
  selector: "app-regex-tester-page",
  imports: [
    ToolPageComponent,
    CopyCodeComponent,
    NbButtonModule,
    NbInputModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-tool-page title="Regex tester">
    <form
      class="pt-form pt-form--wide"
      novalidate
      (submit)="$event.preventDefault(); run()"
    >
      <div class="pt-field">
        <label for="regex-pattern">Pattern (không cần dấu / bao ngoài)</label>
        <input
          id="regex-pattern"
          class="mono"
          #pattern
          nbInput
          fullWidth
          autocomplete="off"
          spellcheck="false"
          [value]="draft.pattern()"
          (input)="edit('pattern', pattern.value)"
          [attr.aria-invalid]="runner.status() === 'syntax-error'"
          aria-describedby="regex-pattern-error"
        />
        @if (runner.status() === "syntax-error") {
          <p id="regex-pattern-error" role="alert">
            {{ explanation() || runner.message() }}
            <span class="hint">Trình duyệt báo: {{ reason() }}</span>
          </p>
        }
      </div>
      <fieldset class="pt-field">
        <legend>Cờ</legend>
        <div class="flags">
          @for (flag of flags; track flag.id) {
            <label
              ><input
                type="checkbox"
                #box
                [attr.data-flag]="flag.id"
                [checked]="draft.flags().includes(flag.id)"
                (change)="setFlag(flag.id, box.checked)"
              />
              <code>{{ flag.id }}</code> {{ flag.label }}</label
            >
          }
        </div>
        @if (runner.status() === "flags-error") {
          <p id="regex-flags-error" role="alert">{{ runner.message() }}</p>
        }
      </fieldset>
      <div class="pt-split">
        <div class="pt-stack">
          <div class="pt-field">
            <label for="regex-text">Văn bản thử</label>
            <textarea
              id="regex-text"
              class="pt-editor"
              #text
              nbInput
              fullWidth
              rows="8"
              spellcheck="false"
              [value]="draft.text()"
              (input)="edit('text', text.value)"
            ></textarea>
          </div>
          <div class="pt-field">
            <label class="toggle"
              ><input
                type="checkbox"
                #replacing
                id="regex-replacing"
                [checked]="draft.replacing()"
                (change)="setReplacing(replacing.checked)"
              />
              Thay thế chỗ khớp</label
            >
            @if (draft.replacing()) {
              <input
                id="regex-replacement"
                class="mono"
                #replacement
                nbInput
                fullWidth
                autocomplete="off"
                spellcheck="false"
                aria-label="Thay bằng"
                aria-describedby="regex-replacement-hint"
                [value]="draft.replacement()"
                (input)="edit('replacement', replacement.value)"
              />
              <span class="hint" id="regex-replacement-hint"
                >Để trống là xóa. $1 là nhóm 1, $&lt;ten&gt; là nhóm có tên,
                $&amp; là cả đoạn khớp.</span
              >
            }
          </div>
          <div class="pt-actions">
            <button nbButton status="primary" type="submit">Chạy</button
            ><button
              nbButton
              type="button"
              [disabled]="runner.status() !== 'running'"
              (click)="runner.stop()"
            >
              Dừng
            </button>
          </div>
        </div>
        <section class="pt-stack" aria-label="Kết quả">
          <p
            class="status"
            role="status"
            data-regex-status
            [attr.data-status]="runner.status()"
          >
            @if (finished()) {
              <strong data-match-count
                >{{ runner.matches().length }} kết quả</strong
              >
            } @else {
              {{ runner.message() }}
            }
          </p>
          @if (finished()) {
            <div>
              <p class="pt-field-label">Chỗ khớp trong văn bản</p>
              <pre
                class="highlight"
                tabindex="0"
                aria-label="Văn bản có tô sáng"
              ><span>@for (s of segments(); track $index) {@if (s.match === undefined) {<span>{{ s.text }}</span>} @else {<mark [class.odd]="s.match % 2" [class.empty]="!s.text">{{ s.text }}</mark>}}</span></pre>
              @if (draft.text().length > maxHighlighted) {
                <p class="hint">
                  Chỉ tô sáng {{ maxHighlighted.toLocaleString("vi-VN") }} ký tự
                  đầu; danh sách bên dưới có đủ.
                </p>
              }
            </div>
          }
          @if (runner.replaced() !== undefined) {
            <app-copy-code
              label="Văn bản sau khi thay"
              [rows]="4"
              [value]="runner.replaced()!"
            />
          }
          @if (runner.status() === "succeeded") {
            <div
              class="matches"
              role="region"
              aria-label="Danh sách kết quả"
              tabindex="0"
            >
              @for (match of visibleMatches(); track $index) {
                <article>
                  <p>
                    <span class="hint"
                      >{{ page() * 100 + $index + 1 }}. [{{ match.start }},{{
                        match.end
                      }})</span
                    >
                    <code>{{ match.value || "(chuỗi rỗng)" }}</code>
                  </p>
                  @if (match.captures.length) {
                    <dl>
                      @for (group of match.captures; track group.index) {
                        <dt>
                          Nhóm {{ group.index
                          }}{{ group.name ? " (" + group.name + ")" : "" }}
                        </dt>
                        <dd>
                          @if (group.matched) {
                            <code>{{ group.value || "(chuỗi rỗng)" }}</code>
                          } @else {
                            Không khớp
                          }
                        </dd>
                      }
                    </dl>
                  }
                </article>
              }
            </div>
            @if (runner.matches().length > 100) {
              <div class="pt-actions">
                <button
                  nbButton
                  type="button"
                  [disabled]="page() === 0"
                  (click)="page.set(page() - 1)"
                >
                  Trang trước</button
                ><span>Trang {{ page() + 1 }} / {{ pageCount() }}</span
                ><button
                  nbButton
                  type="button"
                  [disabled]="page() + 1 >= pageCount()"
                  (click)="page.set(page() + 1)"
                >
                  Trang sau
                </button>
              </div>
            }
          }
          <p class="hint">
            Cú pháp JavaScript. Vị trí đếm từ 0, không gồm điểm cuối. Mỗi lần
            chạy tối đa 1 giây.
          </p>
        </section>
      </div>
    </form>
  </app-tool-page>`,
  styles: [
    `
      .mono {
        font-family: var(--pt-font-mono);
      }
      .flags {
        display: flex;
        flex-wrap: wrap;
        gap: var(--pt-space-1) var(--pt-space-5);
      }
      .flags label,
      .toggle {
        display: inline-flex;
        align-items: center;
        gap: var(--pt-space-2);
        min-height: 32px;
      }
      .flags code {
        color: var(--pt-accent-hover);
        font-weight: 600;
      }
      p {
        margin: 0;
      }
      [role="alert"] .hint {
        display: block;
      }
      .pt-field-label {
        margin-block-end: var(--pt-space-2);
      }
      .highlight {
        max-height: 14rem;
        margin: 0;
        padding: var(--pt-space-3);
        overflow: auto;
        background: var(--pt-surface-muted);
        border: 1px solid var(--pt-border);
        border-radius: var(--pt-radius);
        font-size: var(--pt-text-sm);
        white-space: pre-wrap;
        overflow-wrap: anywhere;
      }
      /* Two tints and an underline: neighbours stay apart, also without colour. */
      mark {
        color: var(--pt-text);
        background: var(--pt-accent-tint);
        border-block-end: 2px solid var(--pt-accent);
      }
      mark.odd {
        background: var(--pt-warning-soft);
        border-color: var(--pt-warning);
      }
      mark.empty {
        border: 0;
        border-inline-start: 2px solid var(--pt-accent);
      }
      .matches {
        max-height: 24rem;
        overflow: auto;
        border: 1px solid var(--pt-border);
        border-radius: var(--pt-radius);
      }
      article {
        padding: var(--pt-space-2) var(--pt-space-3);
      }
      article p {
        display: flex;
        gap: var(--pt-space-3);
      }
      article + article {
        border-block-start: 1px solid var(--pt-border);
      }
      code {
        white-space: pre-wrap;
        overflow-wrap: anywhere;
      }
      dl {
        display: grid;
        grid-template-columns: max-content minmax(0, 1fr);
        gap: 0 var(--pt-space-3);
        margin: var(--pt-space-1) 0 0 var(--pt-space-5);
        font-size: var(--pt-text-sm);
      }
      dt {
        color: var(--pt-text-muted);
      }
      dd {
        margin: 0;
      }
    `,
  ],
})
export class RegexTesterPageComponent implements OnDestroy {
  readonly flags = FLAGS;
  readonly maxHighlighted = MAX_HIGHLIGHTED;
  readonly draft = inject(RegexDraftStore);
  readonly runner = new RegexRunnerService();
  readonly page = signal(0);
  readonly explanation = computed(() =>
    explainSyntaxError(this.runner.detail()),
  );
  readonly reason = computed(() => syntaxReason(this.runner.detail()));
  readonly finished = computed(() =>
    ["succeeded", "no-match"].includes(this.runner.status()),
  );
  readonly segments = computed(() =>
    this.finished() ? highlight(this.draft.text(), this.runner.matches()) : [],
  );
  private confirm = inject(ConfirmationService);
  private disposed = false;
  constructor() {
    void this.acceptPreset();
  }
  private async acceptPreset(): Promise<void> {
    const id = this.draft.pendingPresetId(),
      attempt = this.draft.pendingAttemptId(),
      preset = REGEX_PRESETS.find((p) => p.id === id);
    if (!preset || !attempt) return;
    const replace =
      !this.draft.hasUserDraft() ||
      (await this.confirm.ask(
        "Thay bản nháp regex?",
        "Tester có nội dung bạn đã nhập. Giữ bản nháp hoặc thay cả ba trường bằng mẫu?",
        "Thay bằng mẫu",
        "Giữ bản nháp",
      ));
    if (this.disposed) {
      this.draft.consume(attempt);
      return;
    }
    if (this.draft.pendingAttemptId() === attempt && replace) {
      this.runner.invalidate();
      this.draft.apply(preset);
      this.run();
    } else this.draft.consume(attempt);
  }
  readonly pageCount = computed(() =>
    Math.max(1, Math.ceil(this.runner.matches().length / PAGE)),
  );
  readonly visibleMatches = computed(() =>
    this.runner.matches().slice(this.page() * PAGE, (this.page() + 1) * PAGE),
  );
  edit(
    field: "pattern" | "flags" | "text" | "replacement",
    value: string,
  ): void {
    this.reset();
    this.draft.edit(field, value);
  }
  setFlag(flag: string, on: boolean): void {
    const flags = this.draft.flags().replaceAll(flag, "");
    this.edit("flags", on ? flags + flag : flags);
  }
  setReplacing(on: boolean): void {
    this.reset();
    this.draft.replacing.set(on);
  }
  private reset(): void {
    this.runner.invalidate();
    this.page.set(0);
  }
  run(): void {
    this.page.set(0);
    this.runner.run(
      this.draft.pattern(),
      this.draft.flags(),
      this.draft.text(),
      this.draft.inputVersion(),
      this.draft.replacing() ? this.draft.replacement() : undefined,
    );
  }
  ngOnDestroy(): void {
    this.disposed = true;
    this.runner.destroy();
  }
}
