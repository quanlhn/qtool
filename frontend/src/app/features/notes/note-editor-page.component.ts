import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
} from "@angular/core";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { NbButtonModule } from "@nebular/theme";
import { ToolPageComponent } from "../../shared/tool-page.component";
import { ErrorMessageComponent } from "../../shared/error-message.component";
import { ConfirmationService } from "../../shared/confirmation-dialog.component";
import { NoteEditorManagement } from "./notes.management";
import { NoteEditorFormComponent } from "./note-editor-form.component";
import { Note } from "./notes.service";

/** Direct-link editor (/tools/notes/new, /tools/notes/:id); the list page edits in a dialog instead. */
@Component({
  selector: "app-note-editor-page",
  imports: [
    ToolPageComponent,
    ErrorMessageComponent,
    NoteEditorFormComponent,
    NbButtonModule,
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
        <app-note-editor-form
          (saved)="saved($event)"
          (removed)="router.navigateByUrl('/tools/notes')"
        />
      }
    }
  </app-tool-page>`,
})
export class NoteEditorPageComponent {
  readonly state = inject(NoteEditorManagement);
  readonly router = inject(Router);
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

  saved(event: { note: Note; created: boolean }): void {
    if (event.created)
      void this.router.navigate(["/tools/notes", event.note.id], {
        replaceUrl: true,
        state: { saved: true },
      });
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
