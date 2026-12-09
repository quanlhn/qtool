import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  OnDestroy,
  afterNextRender,
  inject,
  input,
  signal,
} from "@angular/core";
import { NbButtonModule, NbDialogService, NbInputModule } from "@nebular/theme";
import { ToolPageComponent } from "../../shared/tool-page.component";
import { ErrorMessageComponent } from "../../shared/error-message.component";
import { formatDateTime } from "../../shared/format-date-time";
import { NotesListManagement } from "./notes.management";
import { NoteDialogComponent } from "./note-dialog.component";
import { NoteListItem } from "./notes.service";

/** Tracks whether a line-clamped element hides text, so "Xem thêm" shows only when needed. */
@Directive({ selector: "[appClamped]", exportAs: "clamped" })
export class ClampedDirective implements OnDestroy {
  /** True when the server already cut the text (preview limit). */
  readonly appClamped = input(false);
  readonly clamped = signal(false);
  private readonly element =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private observer?: ResizeObserver;
  constructor() {
    afterNextRender(() => {
      const check = () =>
        this.clamped.set(
          this.appClamped() ||
            this.element.scrollHeight > this.element.clientHeight + 1,
        );
      check();
      if (typeof ResizeObserver !== "undefined") {
        this.observer = new ResizeObserver(check);
        this.observer.observe(this.element);
      }
    });
  }
  ngOnDestroy(): void {
    this.observer?.disconnect();
  }
}

/** FR-03-G02/G03: notes as cards (title + time, 6 preview lines); new/edit opens a dialog. */
@Component({
  selector: "app-notes-page",
  imports: [
    ToolPageComponent,
    ErrorMessageComponent,
    ClampedDirective,
    NbButtonModule,
    NbInputModule,
  ],
  providers: [NotesListManagement],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-tool-page title="Ghi chú">
    <button
      pageActions
      nbButton
      status="primary"
      type="button"
      (click)="open()"
    >
      Ghi chú mới
    </button>
    <div class="filter" role="search">
      <label for="note-search">Tìm theo tiêu đề và nội dung</label>
      <input
        #q
        id="note-search"
        nbInput
        type="search"
        [value]="state.query()"
        (input)="state.search(q.value)"
      />
      <button nbButton type="button" (click)="state.search('', 0); q.focus()">
        Xóa bộ lọc
      </button>
    </div>
    @switch (state.status()) {
      @case ("loading") {
        <p role="status">Đang tải ghi chú…</p>
      }
      @case ("error") {
        <app-error-message
          [message]="state.error()"
          [retryable]="true"
          (retry)="state.load()"
        />
      }
      @default {
        <p role="status" class="visually-hidden">
          {{ state.items().length }} ghi chú
        </p>
        @if (state.items().length) {
          <div class="note-grid-wrap">
            <ul class="note-grid">
              @for (note of state.items(); track note.id) {
                <li class="note-card" (click)="open(note)">
                  <div class="note-head">
                    <button
                      class="note-title"
                      type="button"
                      [title]="note.title"
                    >
                      {{ note.title }}
                    </button>
                    <time [attr.datetime]="note.updatedAt">{{
                      time(note.updatedAt)
                    }}</time>
                  </div>
                  @if (note.preview) {
                    <p
                      class="note-preview"
                      [appClamped]="note.preview.length >= previewLimit"
                      #clamp="clamped"
                    >
                      {{ note.preview }}
                    </p>
                    @if (clamp.clamped()) {
                      <button
                        class="more"
                        type="button"
                        [attr.aria-label]="'Xem thêm ' + note.title"
                      >
                        Xem thêm
                      </button>
                    }
                  } @else {
                    <p class="note-preview empty">Không có nội dung</p>
                  }
                </li>
              }
            </ul>
          </div>
        } @else if (state.query().trim()) {
          <p data-filter-empty>
            Không có ghi chú khớp "{{ state.query().trim() }}".
          </p>
          <button
            nbButton
            type="button"
            (click)="state.search('', 0); q.focus()"
          >
            Xóa bộ lọc
          </button>
        } @else {
          <p data-empty>Chưa có ghi chú nào. Chọn "Ghi chú mới" để bắt đầu.</p>
        }
      }
    }
  </app-tool-page>`,
  styles: [
    `
      .filter {
        display: flex;
        flex-wrap: wrap;
        align-items: end;
        gap: var(--pt-space-2);
        margin-bottom: var(--pt-space-4);
      }
      .filter label {
        flex-basis: 100%;
      }
      .filter [nbInput] {
        --input-medium-max-width: 100%;
        flex: 1 1 12rem;
      }
      .note-grid-wrap {
        container-type: inline-size;
      }
      .note-grid {
        list-style: none;
        padding: 0;
        margin: 0;
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        gap: var(--pt-space-4);
      }
      @container (min-width: 36rem) {
        .note-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
      @container (min-width: 54rem) {
        .note-grid {
          grid-template-columns: repeat(3, minmax(0, 1fr));
        }
      }
      @container (min-width: 70rem) {
        .note-grid {
          grid-template-columns: repeat(4, minmax(0, 1fr));
        }
      }
      .note-card {
        display: flex;
        flex-direction: column;
        gap: var(--pt-space-2);
        min-width: 0;
        padding: var(--pt-space-4);
        background: var(--pt-surface);
        border: 1px solid var(--pt-border);
        border-top: 3px solid var(--pt-accent);
        border-radius: var(--pt-radius-lg);
        cursor: pointer;
        transition:
          box-shadow var(--pt-transition),
          border-color var(--pt-transition);
      }
      .note-card:hover,
      .note-card:focus-within {
        border-color: var(--pt-accent);
        box-shadow: 0 6px 18px rgb(31 35 40 / 0.08);
      }
      .note-head {
        display: grid;
        gap: 2px;
        min-width: 0;
      }
      .note-title {
        min-width: 0;
        padding: 0;
        border: 0;
        background: none;
        font: inherit;
        font-weight: 600;
        text-align: start;
        color: var(--pt-text);
        cursor: pointer;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .note-card:hover .note-title {
        color: var(--pt-accent-hover);
      }
      time {
        font-size: var(--pt-text-sm);
        color: var(--pt-text-muted);
      }
      .note-preview {
        margin: 0;
        white-space: pre-wrap;
        overflow-wrap: anywhere;
        color: var(--pt-text);
        font-size: var(--pt-text-sm);
        line-height: var(--pt-leading);
        display: -webkit-box;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 6;
        line-clamp: 6;
        overflow: hidden;
      }
      .note-preview.empty {
        color: var(--pt-text-muted);
        font-style: italic;
      }
      .more {
        align-self: flex-start;
        margin-top: auto;
        padding: 0;
        border: 0;
        background: none;
        font: inherit;
        font-size: var(--pt-text-sm);
        font-weight: 600;
        color: var(--pt-accent-hover);
        cursor: pointer;
      }
      .more:hover {
        text-decoration: underline;
      }
    `,
  ],
})
export class NotesPageComponent implements OnDestroy {
  readonly state = inject(NotesListManagement);
  readonly time = formatDateTime;
  readonly previewLimit = 500;
  private readonly dialogs = inject(NbDialogService);
  constructor() {
    void this.state.load();
  }
  /** Opens the editor dialog; any click inside a card (title, "Xem thêm", body) lands here. */
  open(note?: NoteListItem): void {
    this.dialogs
      .open(NoteDialogComponent, {
        context: { noteId: note?.id },
        closeOnEsc: false,
        closeOnBackdropClick: false,
        autoFocus: true,
      })
      .onClose.subscribe((changed) => {
        if (changed) void this.state.load();
      });
  }
  ngOnDestroy(): void {
    this.state.destroy();
  }
}
