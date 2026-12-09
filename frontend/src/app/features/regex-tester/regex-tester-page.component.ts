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
import { RegexDraftStore } from "../regex-shared/regex-draft.store";
import { RegexRunnerService } from "./services/regex-runner.service";
import { REGEX_PRESETS } from "../regex-shared/data/regex-presets";
import { ConfirmationService } from "../../shared/confirmation-dialog.component";
@Component({
  selector: "app-regex-tester-page",
  imports: [ToolPageComponent, NbButtonModule, NbInputModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-tool-page title="Regex tester"
    ><p>
      Cú pháp JavaScript. Vị trí từ 0, điểm cuối không bao gồm; thời gian tối đa
      1 giây.
    </p>
    <div class="fields">
      <label for="regex-pattern">Pattern (không cần dấu / bao ngoài)</label
      ><input
        id="regex-pattern"
        #pattern
        nbInput
        [value]="draft.pattern()"
        (input)="edit('pattern', pattern.value)"
        [attr.aria-invalid]="runner.status() === 'syntax-error'"
        aria-describedby="regex-pattern-error"
      />
      @if (runner.status() === "syntax-error") {
        <p id="regex-pattern-error" role="alert">{{ runner.message() }}</p>
      }
      <label for="regex-flags">Flags</label
      ><input
        id="regex-flags"
        #flags
        nbInput
        [value]="draft.flags()"
        (input)="edit('flags', flags.value)"
        [attr.aria-invalid]="runner.status() === 'flags-error'"
        aria-describedby="regex-flags-error"
      />
      @if (runner.status() === "flags-error") {
        <p id="regex-flags-error" role="alert">{{ runner.message() }}</p>
      }
      <label for="regex-text">Văn bản thử</label
      ><textarea
        id="regex-text"
        #text
        nbInput
        rows="8"
        [value]="draft.text()"
        (input)="edit('text', text.value)"
      ></textarea>
    </div>
    <div class="actions">
      <button nbButton status="primary" type="button" (click)="run()">
        Chạy</button
      ><button
        nbButton
        type="button"
        [disabled]="runner.status() !== 'running'"
        (click)="runner.stop()"
      >
        Dừng
      </button>
    </div>
    <p role="status" data-regex-status [attr.data-status]="runner.status()">
      {{ runner.message() }}
    </p>
    @if (runner.status() === "succeeded" || runner.status() === "no-match") {
      <p data-match-count>{{ runner.matches().length }} kết quả</p>
      <div
        class="scroll-region"
        role="region"
        aria-label="Kết quả regex"
        tabindex="0"
      >
        @for (match of visibleMatches(); track $index) {
          <article>
            <p>
              [{{ match.start }},{{ match.end }}) <code>{{ match.value }}</code>
            </p>
            @for (group of match.captures; track group.index) {
              <p>
                Nhóm {{ group.index }}:
                @if (group.matched) {
                  <code>{{
                    group.value === "" ? "(chuỗi rỗng)" : group.value
                  }}</code>
                } @else {
                  Không khớp
                }
              </p>
            }
            @for (group of match.namedCaptures; track group.name) {
              <p>
                Nhóm {{ group.name }}:
                {{
                  group.matched
                    ? group.value === ""
                      ? "(chuỗi rỗng)"
                      : group.value
                    : "Không khớp"
                }}
              </p>
            }
          </article>
        }
      </div>
      @if (runner.matches().length > 100) {
        <div class="actions">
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
  </app-tool-page>`,
  styles: [
    `
      .fields {
        display: grid;
        gap: var(--pt-space-3);
      }
      input,
      textarea {
        width: 100%;
        max-width: 100%;
        min-width: 0;
      }
      .actions {
        display: flex;
        gap: var(--pt-space-3);
        flex-wrap: wrap;
        margin-block: var(--pt-space-4);
      }
      article {
        border-block-end: 1px solid var(--pt-border);
        padding: var(--pt-space-2);
      }
      code {
        white-space: pre-wrap;
        overflow-wrap: anywhere;
      }
    `,
  ],
})
export class RegexTesterPageComponent implements OnDestroy {
  readonly draft = inject(RegexDraftStore);
  readonly runner = new RegexRunnerService();
  readonly page = signal(0);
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
    } else this.draft.consume(attempt);
  }
  readonly pageCount = computed(() =>
    Math.max(1, Math.ceil(this.runner.matches().length / 100)),
  );
  readonly visibleMatches = computed(() =>
    this.runner.matches().slice(this.page() * 100, (this.page() + 1) * 100),
  );
  edit(field: "pattern" | "flags" | "text", value: string): void {
    this.runner.invalidate();
    this.page.set(0);
    this.draft.edit(field, value);
  }
  run(): void {
    this.page.set(0);
    this.runner.run(
      this.draft.pattern(),
      this.draft.flags(),
      this.draft.text(),
      this.draft.inputVersion(),
    );
  }
  ngOnDestroy(): void {
    this.disposed = true;
    this.runner.destroy();
  }
}
