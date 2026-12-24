import { Injectable, computed, signal } from "@angular/core";
import { TEXT_OPERATIONS, countText } from "./services/text-operations";

export const MAX_LENGTH = 1_000_000;
const MAX_UNDO = 20;

/** FR-26: every operation replaces the text in place; undo restores the text before it. */
@Injectable()
export class TextCleanerManagement {
  readonly text = signal("");
  readonly message = signal("");
  private readonly history = signal<readonly string[]>([]);
  readonly canUndo = computed(() => this.history().length > 0);
  readonly tooLong = computed(() => this.text().length > MAX_LENGTH);
  readonly stats = computed(() => {
    const s = countText(this.tooLong() ? "" : this.text());
    return [
      { label: "Từ", value: s.words },
      { label: "Ký tự", value: s.characters },
      { label: "Ký tự, không tính khoảng trắng", value: s.charactersNoSpaces },
      { label: "Dòng", value: s.lines },
      { label: "Đoạn", value: s.paragraphs },
      { label: "Byte UTF-8", value: s.bytes },
    ].map((x) => ({
      ...x,
      value: this.tooLong() ? "—" : x.value.toLocaleString("vi-VN"),
    }));
  });
  readonly groups = [...new Set(TEXT_OPERATIONS.map((o) => o.group))].map(
    (label) => ({
      label,
      operations: TEXT_OPERATIONS.filter((o) => o.group === label),
    }),
  );
  /** Typing after an operation makes the saved versions misleading, so undo starts over. */
  edit(text: string): void {
    this.text.set(text);
    this.history.set([]);
    this.message.set("");
  }
  run(id: string): void {
    const operation = TEXT_OPERATIONS.find((o) => o.id === id);
    if (!operation || this.tooLong()) return;
    const before = this.text(),
      after = operation.apply(before);
    if (after === before) {
      this.message.set(`${operation.label}: không có gì thay đổi.`);
      return;
    }
    this.history.update((h) => [...h, before].slice(-MAX_UNDO));
    this.text.set(after);
    this.message.set(`${operation.label}: đã áp dụng.`);
  }
  undo(): void {
    const previous = this.history().at(-1);
    if (previous === undefined) return;
    this.history.update((h) => h.slice(0, -1));
    this.text.set(previous);
    this.message.set("Đã hoàn tác.");
  }
}
