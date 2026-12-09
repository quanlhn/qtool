import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
} from "@angular/core";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { NbButtonModule, NbInputModule } from "@nebular/theme";
import { ToolPageComponent } from "../../shared/tool-page.component";
import { ErrorMessageComponent } from "../../shared/error-message.component";
import { ConfirmationService } from "../../shared/confirmation-dialog.component";
import { formatDateTime } from "../../shared/format-date-time";
import { NoteEditorManagement } from "./notes.management";

@Component({
  selector: "app-note-editor-page",
  imports: [
    ToolPageComponent,
    ErrorMessageComponent,
    NbButtonModule,
    NbInputModule,
    RouterLink,
  ],
  providers: [NoteEditorManagement],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-tool-page
    [title]="state.base() ? 'Sửa ghi chú' : 'Ghi chú mới'"
  >
    <a pageActions nbButton routerLink="/tools/notes">Danh sách ghi chú</a>
    @switch (state.loadStatus()) {
      @case ("loading") {
        <p role="status">Đang mở ghi chú…</p>
      }
      @case ("error") {
        <app-error-message
          [message]="state.loadError()"
          [retryable]="!!id"
          (retry)="state.open(id!)"
        />
      }
      @default {
        <form
          class="note-form"
          novalidate
          (submit)="$event.preventDefault(); save()"
        >
          <label for="note-title">Tiêu đề</label>
          <input
            #t
            id="note-title"
            nbInput
            fullWidth
            maxlength="400"
            [value]="state.title()"
            (input)="state.title.set(t.value)"
            [attr.aria-invalid]="state.titleError() ? 'true' : null"
            [attr.aria-describedby]="
              state.titleError() ? 'note-title-error' : null
            "
          />
          @if (state.titleError()) {
            <p id="note-title-error" role="alert">{{ state.titleError() }}</p>
          }
          <label for="note-content">Nội dung</label>
          <textarea
            #c
            id="note-content"
            nbInput
            fullWidth
            rows="14"
            [value]="state.content()"
            (input)="state.content.set(c.value)"
            [attr.aria-invalid]="state.contentError() ? 'true' : null"
            [attr.aria-describedby]="
              state.contentError() ? 'note-content-error' : null
            "
          ></textarea>
          @if (state.contentError()) {
            <p id="note-content-error" role="alert">
              {{ state.contentError() }}
            </p>
          }
          <div class="actions">
            <button
              nbButton
              status="primary"
              type="submit"
              [disabled]="state.saveStatus() === 'saving'"
            >
              {{ state.saveStatus() === "saving" ? "Đang lưu…" : "Lưu" }}
            </button>
            @if (state.base()) {
              <button
                nbButton
                status="danger"
                type="button"
                [disabled]="state.saveStatus() === 'saving'"
                (click)="remove()"
              >
                Xóa
              </button>
            }
          </div>
          <p role="status">
            @if (state.saveStatus() === "saved" && !state.dirty()) {
              Đã lưu lúc {{ time(state.base()!.updatedAt) }}.
            } @else if (state.dirty()) {
              Có thay đổi chưa lưu.
            }
          </p>
        </form>
        @if (state.error()) {
          <app-error-message
            [message]="state.error()"
            [retryable]="true"
            (retry)="save()"
          />
        }
        @if (state.conflict(); as current) {
          <section
            class="conflict"
            role="alert"
            aria-labelledby="conflict-title"
          >
            <h2 id="conflict-title">Ghi chú đã được sửa ở nơi khác</h2>
            <p>
              Bản nháp của bạn vẫn giữ nguyên ở trên. Bản hiện tại trên máy chủ
              (sửa lúc {{ time(current.updatedAt) }}):
            </p>
            <p>
              <strong>{{ current.title }}</strong>
            </p>
            <pre>{{ current.content }}</pre>
            <div class="actions">
              <button nbButton type="button" (click)="state.useServerCopy()">
                Chép bản máy chủ vào nháp
              </button>
              <button
                nbButton
                status="warning"
                type="button"
                (click)="overwrite()"
              >
                Ghi đè bằng bản nháp
              </button>
            </div>
          </section>
        }
      }
    }
  </app-tool-page>`,
  styles: [
    `
      .note-form {
        display: grid;
        gap: var(--pt-space-2);
      }
      .note-form [nbInput] {
        --input-medium-max-width: 100%;
        max-width: 100%;
      }
      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: var(--pt-space-2);
      }
      .conflict {
        margin-top: var(--pt-space-4);
        padding: var(--pt-space-4);
        border-inline-start: 4px solid var(--pt-warning);
      }
      .conflict pre {
        white-space: pre-wrap;
        overflow-wrap: anywhere;
        max-height: 20rem;
        overflow: auto;
        background: var(--pt-surface-muted);
        padding: var(--pt-space-3);
      }
    `,
  ],
})
export class NoteEditorPageComponent {
  readonly state = inject(NoteEditorManagement);
  readonly time = formatDateTime;
  private readonly router = inject(Router);
  private readonly confirm = inject(ConfirmationService);
  readonly id = inject(ActivatedRoute).snapshot.paramMap.get("id");

  constructor() {
    // A new note just saved arrives here with state.saved so the confirmation stays visible (FR-03-G02).
    const justSaved =
      this.router.getCurrentNavigation()?.extras.state?.["saved"] === true;
    if (this.id)
      void this.state.open(this.id).then(() => {
        if (justSaved && this.state.loadStatus() === "ready")
          this.state.saveStatus.set("saved");
      });
    effect((onCleanup) => {
      if (!this.state.dirty()) return;
      const handler = (event: BeforeUnloadEvent) => {
        event.preventDefault();
        event.returnValue = "";
      };
      window.addEventListener("beforeunload", handler);
      onCleanup(() => window.removeEventListener("beforeunload", handler));
    });
  }

  async save(): Promise<void> {
    const wasNew = !this.state.base();
    const saved = await this.state.save();
    if (saved && wasNew)
      void this.router.navigate(["/tools/notes", saved.id], {
        replaceUrl: true,
        state: { saved: true },
      });
  }

  async overwrite(): Promise<void> {
    await this.state.overwrite();
  }

  async remove(): Promise<void> {
    if (
      !(await this.confirm.ask(
        "Xóa ghi chú?",
        "Ghi chú sẽ bị xóa khỏi tài khoản và không khôi phục được.",
        "Xóa",
        "Hủy",
      ))
    )
      return;
    if (await this.state.remove())
      void this.router.navigateByUrl("/tools/notes");
  }

  /** FR-03-G05: leaving with unsaved changes asks first. */
  async canLeave(): Promise<boolean> {
    return (
      !this.state.dirty() ||
      this.confirm.ask(
        "Rời ghi chú?",
        "Có thay đổi chưa lưu. Rời trang sẽ mất các thay đổi này.",
        "Rời trang",
        "Ở lại",
      )
    );
  }
}
