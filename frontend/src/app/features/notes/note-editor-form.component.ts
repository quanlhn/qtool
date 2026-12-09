import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  output,
} from "@angular/core";
import { NbButtonModule, NbInputModule } from "@nebular/theme";
import { ErrorMessageComponent } from "../../shared/error-message.component";
import { ConfirmationService } from "../../shared/confirmation-dialog.component";
import { formatDateTime } from "../../shared/format-date-time";
import { NoteEditorManagement } from "./notes.management";
import { Note } from "./notes.service";

/** Note form + conflict panel shared by the editor page and the note dialog (FR-03-G01, G04–G06). */
@Component({
  selector: "app-note-editor-form",
  imports: [ErrorMessageComponent, NbButtonModule, NbInputModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<form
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
        [attr.aria-describedby]="state.titleError() ? 'note-title-error' : null"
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
        [rows]="rows()"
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
        <p role="status" class="status">
          @if (state.saveStatus() === "saved" && !state.dirty()) {
            Đã lưu lúc {{ time(state.base()!.updatedAt) }}.
          } @else if (state.dirty()) {
            Có thay đổi chưa lưu.
          }
        </p>
      </div>
    </form>
    @if (state.error()) {
      <app-error-message
        [message]="state.error()"
        [retryable]="true"
        (retry)="save()"
      />
    }
    @if (state.conflict(); as current) {
      <section class="conflict" role="alert" aria-labelledby="conflict-title">
        <h2 id="conflict-title">Ghi chú đã được sửa ở nơi khác</h2>
        <p>
          Bản nháp của bạn vẫn giữ nguyên ở trên. Bản hiện tại trên máy chủ (sửa
          lúc {{ time(current.updatedAt) }}):
        </p>
        <p>
          <strong>{{ current.title }}</strong>
        </p>
        <pre>{{ current.content }}</pre>
        <div class="actions">
          <button nbButton type="button" (click)="state.useServerCopy()">
            Chép bản máy chủ vào nháp
          </button>
          <button nbButton status="warning" type="button" (click)="overwrite()">
            Ghi đè bằng bản nháp
          </button>
        </div>
      </section>
    }`,
  styles: [
    `
      :host {
        display: block;
      }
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
        align-items: center;
        gap: var(--pt-space-2);
      }
      .status {
        margin: 0;
        color: var(--pt-text-muted);
        font-size: var(--pt-text-sm);
      }
      .conflict {
        margin-top: var(--pt-space-4);
        padding: var(--pt-space-4);
        border-inline-start: 4px solid var(--pt-warning);
      }
      .conflict h2 {
        font-size: var(--pt-text-lg);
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
export class NoteEditorFormComponent {
  readonly state = inject(NoteEditorManagement);
  readonly rows = input(14);
  /** A save that reached the server; `created` is true for the first save of a new note. */
  readonly saved = output<{ note: Note; created: boolean }>();
  readonly removed = output<void>();
  readonly time = formatDateTime;
  private readonly confirm = inject(ConfirmationService);

  async save(): Promise<void> {
    const created = !this.state.base();
    const note = await this.state.save();
    if (note) this.saved.emit({ note, created });
  }

  async overwrite(): Promise<void> {
    const note = await this.state.overwrite();
    if (note) this.saved.emit({ note, created: false });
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
    if (await this.state.remove()) this.removed.emit();
  }
}
