import { Injectable, computed, signal } from "@angular/core";
import {
  DiffOptions,
  LineDiff,
  diffLines,
  diffToText,
  foldUnchanged,
} from "./services/line-diff";

export const MAX_SIDE_LENGTH = 1_000_000;
export const MAX_SHOWN_ROWS = 3_000;
const CONTEXT = 3;

/** Compare is explicit; editing a text or an option drops the old result (FR-21). */
@Injectable()
export class TextDiffManagement {
  readonly left = signal("");
  readonly right = signal("");
  readonly options = signal<DiffOptions>({
    ignoreSpace: false,
    ignoreCase: false,
  });
  readonly onlyChanges = signal(true);
  readonly diff = signal<LineDiff | null>(null);
  readonly error = signal("");
  private readonly visible = computed(() => {
    const d = this.diff();
    if (!d) return [];
    return this.onlyChanges() ? foldUnchanged(d.rows, CONTEXT) : d.rows;
  });
  readonly rows = computed(() => this.visible().slice(0, MAX_SHOWN_ROWS));
  readonly hiddenRows = computed(() =>
    Math.max(0, this.visible().length - MAX_SHOWN_ROWS),
  );
  readonly text = computed(() => diffToText(this.visible()));
  readonly identical = computed(() => {
    const d = this.diff();
    return !!d && !d.added && !d.removed;
  });
  readonly summary = computed(() => {
    const d = this.diff();
    if (!d) return "";
    if (!this.identical())
      return `Thêm ${d.added} dòng, xóa ${d.removed} dòng, ${d.same} dòng giống nhau.`;
    const { ignoreSpace, ignoreCase } = this.options();
    return ignoreSpace || ignoreCase
      ? "Không có khác biệt theo các tùy chọn bỏ qua đang bật."
      : "Hai văn bản giống nhau.";
  });
  edit(side: "left" | "right", text: string): void {
    this[side].set(text);
    this.reset();
  }
  setOption(option: keyof DiffOptions, value: boolean): void {
    this.options.update((o) => ({ ...o, [option]: value }));
    if (this.diff()) this.compare();
  }
  swap(): void {
    const left = this.left();
    this.left.set(this.right());
    this.right.set(left);
    if (this.diff()) this.compare();
  }
  compare(): void {
    this.reset();
    if (!this.left() && !this.right()) {
      this.error.set("Nhập ít nhất một văn bản để so sánh.");
      return;
    }
    if (Math.max(this.left().length, this.right().length) > MAX_SIDE_LENGTH) {
      this.error.set("Mỗi văn bản tối đa 1.000.000 ký tự.");
      return;
    }
    const result = diffLines(this.left(), this.right(), this.options());
    if (result) this.diff.set(result);
    else
      this.error.set(
        "Hai văn bản khác nhau ở quá nhiều chỗ (hơn khoảng 5.000 dòng thêm và xóa). Hãy so sánh từng đoạn nhỏ hơn.",
      );
  }
  private reset(): void {
    this.diff.set(null);
    this.error.set("");
  }
}
