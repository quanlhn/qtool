import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  inject,
} from "@angular/core";
import { A11yModule } from "@angular/cdk/a11y";
import { NbCardModule, NbDialogRef } from "@nebular/theme";
import { ErrorMessageComponent } from "../../shared/error-message.component";
import { ConfirmationService } from "../../shared/confirmation-dialog.component";
import { ICONS } from "../../shared/icons";
import { ToolSymbolPipe } from "../../shared/tool-symbol.pipe";
import { NoteEditorManagement } from "./notes.management";
import { NoteEditorFormComponent } from "./note-editor-form.component";

/** New/edit note in an NbDialog from the list (FR-03-G01, G05). Closes with true when the list must reload. */
@Component({
  selector: "app-note-dialog",
  imports: [
    A11yModule,
    NbCardModule,
    ErrorMessageComponent,
    NoteEditorFormComponent,
    ToolSymbolPipe,
  ],
  providers: [NoteEditorManagement],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<nb-card
    role="dialog"
    aria-modal="true"
    aria-labelledby="note-dialog-title"
    cdkTrapFocus
    [cdkTrapFocusAutoCapture]="true"
    (keydown.escape)="$event.stopPropagation(); close()"
  >
    <nb-card-header>
      <h2 id="note-dialog-title">
        {{ noteId ? "Sửa ghi chú" : "Ghi chú mới" }}
      </h2>
      <button
        class="pt-icon-button"
        type="button"
        aria-label="Đóng"
        title="Đóng"
        (click)="close()"
        [innerHTML]="icons.close | toolSymbol"
      ></button>
    </nb-card-header>
    <nb-card-body>
      @switch (state.loadStatus()) {
        @case ("loading") {
          <p role="status">Đang mở ghi chú…</p>
        }
        @case ("error") {
          <app-error-message
            [message]="state.loadError()"
            [retryable]="true"
            (retry)="state.open(noteId!)"
          />
        }
        @default {
          <app-note-editor-form
            [rows]="12"
            (saved)="ref.close(true)"
            (removed)="ref.close(true)"
          />
        }
      }
    </nb-card-body>
  </nb-card>`,
  styles: [
    `
      nb-card {
        width: min(48rem, calc(100vw - 2rem));
        max-height: calc(100vh - 2rem);
        margin: 0;
      }
      nb-card-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--pt-space-2);
      }
      h2 {
        margin: 0;
        font-size: var(--pt-text-lg);
      }
      nb-card-body {
        overflow: auto;
      }
    `,
  ],
})
export class NoteDialogComponent implements OnInit {
  readonly ref = inject(NbDialogRef<NoteDialogComponent>);
  readonly state = inject(NoteEditorManagement);
  readonly icons = ICONS;
  private readonly confirm = inject(ConfirmationService);
  /** Set through NbDialog context; absent for a new note. */
  noteId?: string;

  ngOnInit(): void {
    if (this.noteId) void this.state.open(this.noteId);
  }

  /** FR-03-G05: closing with unsaved changes asks first. */
  async close(): Promise<void> {
    if (
      this.state.dirty() &&
      !(await this.confirm.ask(
        "Đóng ghi chú?",
        "Có thay đổi chưa lưu. Đóng sẽ mất các thay đổi này.",
        "Đóng",
        "Ở lại",
      ))
    )
      return;
    this.ref.close(false);
  }
}
