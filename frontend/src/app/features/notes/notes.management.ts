import { Injectable, computed, inject, signal } from "@angular/core";
import { ApiError } from "../../core/api/api-client.service";
import { Note, NoteListItem, NotesService } from "./notes.service";

export type LoadState = "loading" | "ready" | "error";
const SESSION_LOST =
  "Phiên đăng nhập đã hết hạn. Nội dung đang soạn vẫn ở đây; sao chép phần cần giữ rồi đăng nhập lại.";
const message = (error: unknown) =>
  (error as ApiError).kind === "unauthorized"
    ? SESSION_LOST
    : (error as ApiError).message;

/** Note list with server-side accent-insensitive search (FR-03-G02/G03). */
@Injectable()
export class NotesListManagement {
  private readonly notes = inject(NotesService);
  readonly items = signal<readonly NoteListItem[]>([]);
  readonly status = signal<LoadState>("loading");
  readonly error = signal("");
  readonly query = signal("");
  private request = 0;
  private timer?: ReturnType<typeof setTimeout>;

  async load(): Promise<void> {
    const id = ++this.request;
    this.status.set("loading");
    try {
      const items = await this.notes.list(this.query().trim());
      if (id === this.request) {
        this.items.set(items);
        this.status.set("ready");
      }
    } catch (error) {
      if (id === this.request) {
        this.error.set(message(error));
        this.status.set("error");
      }
    }
  }

  search(value: string, delayMs = 300): void {
    this.query.set(value);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.load(), delayMs);
  }

  destroy(): void {
    clearTimeout(this.timer);
    this.request++;
  }
}

export type SaveStatus = "idle" | "saving" | "saved" | "error" | "conflict";

/** One note being edited: dirty tracking, version conflict, draft kept on any failure (FR-03-G01, G04–G06). */
@Injectable()
export class NoteEditorManagement {
  private readonly notes = inject(NotesService);
  readonly loadStatus = signal<LoadState>("ready");
  readonly loadError = signal("");
  readonly base = signal<Note | null>(null);
  readonly title = signal("");
  readonly content = signal("");
  readonly saveStatus = signal<SaveStatus>("idle");
  readonly error = signal("");
  readonly titleError = signal("");
  readonly contentError = signal("");
  readonly conflict = signal<Note | null>(null);
  readonly dirty = computed(() => {
    const base = this.base();
    return base
      ? this.title() !== base.title || this.content() !== base.content
      : !!(this.title() || this.content());
  });

  async open(id: string): Promise<void> {
    this.loadStatus.set("loading");
    try {
      this.reset(await this.notes.get(id));
      this.loadStatus.set("ready");
    } catch (error) {
      this.loadError.set(
        (error as ApiError).kind === "not-found"
          ? "Không tìm thấy ghi chú."
          : message(error),
      );
      this.loadStatus.set("error");
    }
  }

  /** Returns the saved note, or null when the draft stays unsaved (error, conflict, validation). */
  async save(): Promise<Note | null> {
    if (this.saveStatus() === "saving") return null;
    this.titleError.set(this.title().trim() ? "" : "Nhập tiêu đề.");
    this.contentError.set("");
    if (this.titleError()) return null;
    this.saveStatus.set("saving");
    this.error.set("");
    const draft = { title: this.title(), content: this.content() },
      base = this.base();
    try {
      const saved = base
        ? await this.notes.update(base.id, draft, base.version)
        : await this.notes.create(draft);
      this.base.set(saved);
      // Server trims the title; keep what the user typed unless that would look unsaved.
      if (saved.title === draft.title.trim()) this.title.set(saved.title);
      this.conflict.set(null);
      this.saveStatus.set("saved");
      return saved;
    } catch (raw) {
      const error = raw as ApiError;
      if (error.code === "VERSION_CONFLICT" && base) {
        this.conflict.set(
          (error.body["current"] as Note | undefined) ??
            (await this.notes.get(base.id).catch(() => null)),
        );
        this.saveStatus.set("conflict");
        return null;
      }
      this.titleError.set(error.fieldMessage("title"));
      this.contentError.set(error.fieldMessage("content"));
      this.error.set(
        this.titleError() || this.contentError() ? "" : message(error),
      );
      this.saveStatus.set("error");
      return null;
    }
  }

  /** Conflict choice 1: replace the draft with the server copy. */
  useServerCopy(): void {
    const current = this.conflict();
    if (current) {
      this.reset(current);
    }
  }

  /** Conflict choice 2: save the draft on top of the version just shown; a newer change conflicts again. */
  overwrite(): Promise<Note | null> {
    const current = this.conflict();
    if (!current) return Promise.resolve(null);
    this.base.set(current);
    this.conflict.set(null);
    return this.save();
  }

  async remove(): Promise<boolean> {
    const base = this.base();
    if (!base) return false;
    this.saveStatus.set("saving");
    try {
      await this.notes.delete(base.id);
      this.base.set(null);
      this.title.set("");
      this.content.set("");
      this.saveStatus.set("idle");
      return true;
    } catch (error) {
      this.error.set(message(error));
      this.saveStatus.set("error");
      return false;
    }
  }

  private reset(note: Note): void {
    this.base.set(note);
    this.title.set(note.title);
    this.content.set(note.content);
    this.conflict.set(null);
    this.saveStatus.set("idle");
    this.error.set("");
  }
}
