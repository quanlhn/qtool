import { Injectable, inject } from "@angular/core";
import { ApiClient } from "../../core/api/api-client.service";

export interface NoteSummary {
  readonly id: string;
  readonly title: string;
  readonly updatedAt: string;
}
/** List row: the first 500 characters of the content (FR-03-G02). */
export interface NoteListItem extends NoteSummary {
  readonly preview: string;
}
export interface Note extends NoteSummary {
  readonly content: string;
  readonly version: number;
}
export interface NoteDraft {
  readonly title: string;
  readonly content: string;
}

/** FR-03 API calls (docs/openapi.yaml tag notes). */
@Injectable({ providedIn: "root" })
export class NotesService {
  private readonly api = inject(ApiClient);
  list(q: string): Promise<NoteListItem[]> {
    return this.api.get("/api/notes", q ? { q } : undefined);
  }
  get(id: string): Promise<Note> {
    return this.api.get(`/api/notes/${encodeURIComponent(id)}`);
  }
  create(draft: NoteDraft): Promise<Note> {
    return this.api.post("/api/notes", draft);
  }
  update(id: string, draft: NoteDraft, version: number): Promise<Note> {
    return this.api.put(`/api/notes/${encodeURIComponent(id)}`, {
      ...draft,
      version,
    });
  }
  delete(id: string): Promise<void> {
    return this.api.delete(`/api/notes/${encodeURIComponent(id)}`);
  }
}
