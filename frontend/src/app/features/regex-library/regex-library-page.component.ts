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
          <h2>{{ preset.purpose }}</h2>
          <p>{{ preset.limitation }}</p>
          <p>Flags: {{ preset.flags || "(không có)" }}</p>
          <p>
            Ví dụ khớp: <code>{{ preset.matchingExample }}</code>
          </p>
          <p>Ví dụ không khớp:</p>
          <ul>
            @for (example of preset.nonMatchingExamples; track $index) {
              <li>
                <code>{{ example || "(chuỗi rỗng)" }}</code>
              </li>
            }
          </ul>
          <app-copy-code label="Pattern" [value]="preset.pattern" /><button
            nbButton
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
        grid-template-columns: repeat(auto-fit, minmax(min(100%, 350px), 1fr));
        gap: var(--pt-space-4);
      }
      article {
        border: 1px solid var(--pt-border);
        padding: var(--pt-space-4);
        min-width: 0;
      }
      code {
        overflow-wrap: anywhere;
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
