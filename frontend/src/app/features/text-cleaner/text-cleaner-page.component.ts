import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { NbButtonModule, NbInputModule } from "@nebular/theme";
import { ICONS } from "../../shared/icons";
import { ToolPageComponent } from "../../shared/tool-page.component";
import { ToolSymbolPipe } from "../../shared/tool-symbol.pipe";
import { TextCleanerManagement } from "./text-cleaner.management";

/** /tools/text-cleaner — FR-26. */
@Component({
  selector: "app-text-cleaner-page",
  imports: [ToolPageComponent, ToolSymbolPipe, NbButtonModule, NbInputModule],
  providers: [TextCleanerManagement],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-tool-page title="Xử lý văn bản">
    <div class="cleaner">
      <div class="pt-form pt-form--wide">
        <div class="pt-field">
          <div class="head">
            <label for="cleaner-text">Văn bản</label>
            <button
              class="pt-icon-button"
              type="button"
              aria-label="Sao chép văn bản"
              title="Sao chép văn bản"
              [disabled]="!state.text()"
              (click)="copy(box)"
              [innerHTML]="icons.copy | toolSymbol"
            ></button>
          </div>
          <textarea
            #box
            id="cleaner-text"
            nbInput
            fullWidth
            rows="14"
            spellcheck="false"
            autocomplete="off"
            [value]="state.text()"
            (input)="state.edit(box.value)"
            [attr.aria-invalid]="state.tooLong()"
            aria-describedby="cleaner-text-error"
          ></textarea>
          @if (state.tooLong()) {
            <p id="cleaner-text-error" role="alert">
              Văn bản vượt 1.000.000 ký tự. Hãy chia nhỏ rồi xử lý từng phần.
            </p>
          }
          <p role="status" class="hint">{{ state.message() }}</p>
        </div>
        @for (g of state.groups; track g.label) {
          <div class="pt-field" role="group" [attr.aria-label]="g.label">
            <span class="pt-field-label">{{ g.label }}</span>
            <div class="pt-actions">
              @for (o of g.operations; track o.id) {
                <button
                  nbButton
                  size="small"
                  type="button"
                  [disabled]="!state.text() || state.tooLong()"
                  (click)="state.run(o.id)"
                >
                  {{ o.label }}
                </button>
              }
            </div>
          </div>
        }
        <div class="pt-actions">
          <button
            nbButton
            status="primary"
            type="button"
            [disabled]="!state.canUndo()"
            (click)="state.undo()"
          >
            Hoàn tác
          </button>
          <span class="hint"
            >Mỗi nút sửa ngay văn bản phía trên. Xử lý trên trình duyệt.</span
          >
        </div>
      </div>
      <section aria-label="Thống kê">
        <dl>
          @for (s of state.stats(); track s.label) {
            <div>
              <dt>{{ s.label }}</dt>
              <dd [attr.data-stat]="s.label">{{ s.value }}</dd>
            </div>
          }
        </dl>
      </section>
    </div>
  </app-tool-page>`,
  styles: [
    `
      .cleaner {
        display: grid;
        grid-template-columns: minmax(0, 1fr) 16rem;
        gap: var(--pt-space-5);
        align-items: start;
      }
      .head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-size: var(--pt-text-sm);
        font-weight: 600;
      }
      textarea {
        resize: vertical;
      }
      dl {
        display: grid;
        gap: var(--pt-space-2);
        margin: 0;
      }
      dl > div {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: var(--pt-space-3);
        padding: var(--pt-space-3);
        background: var(--pt-surface);
        border: 1px solid var(--pt-border);
        border-radius: var(--pt-radius);
      }
      dt {
        color: var(--pt-text-muted);
        font-size: var(--pt-text-sm);
      }
      dd {
        margin: 0;
        font-size: var(--pt-text-lg);
        font-weight: 600;
      }
      @media (max-width: 900px) {
        .cleaner {
          grid-template-columns: minmax(0, 1fr);
        }
        /* Counts stay next to the text instead of below every button. */
        section {
          order: -1;
        }
        dl {
          grid-template-columns: repeat(auto-fit, minmax(7rem, 1fr));
        }
        dl > div {
          display: block;
          padding: var(--pt-space-2) var(--pt-space-3);
        }
      }
    `,
  ],
})
export class TextCleanerPageComponent {
  readonly state = inject(TextCleanerManagement);
  readonly icons = ICONS;
  async copy(box: HTMLTextAreaElement): Promise<void> {
    try {
      if (!navigator.clipboard) throw new Error();
      await navigator.clipboard.writeText(this.state.text());
      this.state.message.set("Đã sao chép.");
    } catch {
      box.select();
      this.state.message.set(
        "Không sao chép được. Văn bản đã được chọn, dùng Ctrl+C hoặc ⌘C.",
      );
    }
  }
}
