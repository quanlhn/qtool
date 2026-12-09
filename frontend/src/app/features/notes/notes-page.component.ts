import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  inject,
} from "@angular/core";
import { RouterLink } from "@angular/router";
import { NbButtonModule, NbInputModule } from "@nebular/theme";
import { ToolPageComponent } from "../../shared/tool-page.component";
import { ErrorMessageComponent } from "../../shared/error-message.component";
import { formatDateTime } from "../../shared/format-date-time";
import { NotesListManagement } from "./notes.management";

@Component({
  selector: "app-notes-page",
  imports: [
    ToolPageComponent,
    ErrorMessageComponent,
    NbButtonModule,
    NbInputModule,
    RouterLink,
  ],
  providers: [NotesListManagement],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-tool-page title="Ghi chú">
    <a pageActions nbButton status="primary" routerLink="/tools/notes/new"
      >Ghi chú mới</a
    >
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
          <ul class="note-list">
            @for (note of state.items(); track note.id) {
              <li>
                <a [routerLink]="['/tools/notes', note.id]">{{ note.title }}</a
                ><small>Sửa lần cuối {{ time(note.updatedAt) }}</small>
              </li>
            }
          </ul>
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
      .note-list {
        list-style: none;
        padding: 0;
        margin: 0;
        display: grid;
        gap: var(--pt-space-2);
      }
      .note-list li {
        display: grid;
        gap: var(--pt-space-1);
        padding: var(--pt-space-3);
        border: 1px solid var(--pt-border);
        border-radius: var(--pt-radius);
      }
      .note-list a {
        font-weight: 600;
        overflow-wrap: anywhere;
      }
    `,
  ],
})
export class NotesPageComponent implements OnDestroy {
  readonly state = inject(NotesListManagement);
  readonly time = formatDateTime;
  constructor() {
    void this.state.load();
  }
  ngOnDestroy(): void {
    this.state.destroy();
  }
}
