import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { Router } from "@angular/router";
import { NbButtonModule } from "@nebular/theme";
import { ToolPageComponent } from "../../shared/tool-page.component";
import { CopyCodeComponent } from "../../shared/copy-code.component";
import { REGEX_PRESETS } from "../regex-shared/data/regex-presets";
import { RegexDraftStore } from "../regex-shared/regex-draft.store";
@Component({
  selector: "app-regex-library-page",
  imports: [ToolPageComponent, CopyCodeComponent, NbButtonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-tool-page title="Thư viện regex"
    ><div class="presets">
      @for (preset of presets; track preset.id) {
        <article [attr.data-preset-id]="preset.id">
          <div class="preset-head">
            <h2>{{ preset.purpose }}</h2>
            <span class="flags" title="Flags">{{
              preset.flags || "không flag"
            }}</span>
          </div>
          <p class="limitation">{{ preset.limitation }}</p>
          <app-copy-code label="Pattern" [rows]="2" [value]="preset.pattern" />
          <dl class="examples">
            <dt>Khớp</dt>
            <dd>
              <code>{{ preset.matchingExample }}</code>
            </dd>
            <dt>Không khớp</dt>
            <dd>
              @for (example of preset.nonMatchingExamples; track $index) {
                <code>{{ example || "(chuỗi rỗng)" }}</code>
              }
            </dd>
          </dl>
          <button
            nbButton
            size="small"
            status="primary"
            outline
            type="button"
            (click)="tryPreset(preset.id)"
          >
            Thử ngay
          </button>
        </article>
      }
    </div></app-tool-page
  >`,
  styles: [
    `
      .presets {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(min(100%, 340px), 1fr));
        gap: var(--pt-space-3);
      }
      article {
        display: flex;
        flex-direction: column;
        gap: var(--pt-space-2);
        padding: var(--pt-space-3);
        background: var(--pt-surface);
        border: 1px solid var(--pt-border);
        border-radius: var(--pt-radius-lg);
        min-width: 0;
      }
      .preset-head {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: var(--pt-space-2);
      }
      h2 {
        margin: 0;
        font-size: var(--pt-text-base);
      }
      .flags {
        flex-shrink: 0;
        font: 600 var(--pt-text-sm) var(--pt-font-mono);
        color: var(--pt-accent-hover);
        background: var(--pt-accent-soft);
        border-radius: 999px;
        padding: 0 var(--pt-space-2);
      }
      .limitation {
        margin: 0;
        color: var(--pt-text-muted);
        font-size: var(--pt-text-sm);
      }
      .examples {
        display: grid;
        grid-template-columns: max-content minmax(0, 1fr);
        gap: var(--pt-space-1) var(--pt-space-3);
        margin: 0;
        font-size: var(--pt-text-sm);
      }
      dt {
        color: var(--pt-text-muted);
      }
      dd {
        margin: 0;
        display: flex;
        flex-wrap: wrap;
        gap: var(--pt-space-1);
      }
      code {
        overflow-wrap: anywhere;
        background: var(--pt-surface-muted);
        border-radius: 4px;
        padding: 0 var(--pt-space-1);
      }
      article > button {
        align-self: flex-start;
        margin-top: auto;
      }
    `,
  ],
})
export class RegexLibraryPageComponent {
  readonly presets = REGEX_PRESETS;
  private draft = inject(RegexDraftStore);
  private router = inject(Router);
  async tryPreset(id: string): Promise<void> {
    const attempt = this.draft.queue(id);
    try {
      if (!(await this.router.navigateByUrl("/tools/regex-tester")))
        this.draft.consume(attempt);
    } catch {
      this.draft.consume(attempt);
    }
  }
}
