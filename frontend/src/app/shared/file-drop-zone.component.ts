import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  input,
  output,
  viewChild,
} from "@angular/core";
import { NbButtonModule } from "@nebular/theme";

/** Drag-and-drop area with a keyboard-reachable picker button (constitution IV). Projected content describes formats/limits. */
@Component({
  selector: "app-file-drop-zone",
  imports: [NbButtonModule],
  template: `
    <div
      class="drop-zone"
      [class.compact]="compact()"
      [attr.aria-busy]="busy()"
      (dragover)="dragOver($event)"
      (drop)="drop($event)"
    >
      <ng-content />
      <input
        #picker
        type="file"
        [accept]="accept()"
        [multiple]="multiple()"
        hidden
        [disabled]="busy()"
        (change)="picked(picker)"
      />
      <button
        nbButton
        status="primary"
        type="button"
        [disabled]="busy()"
        (click)="picker.click()"
      >
        {{ buttonLabel() }}
      </button>
    </div>
  `,
  styles: [
    `
      .drop-zone {
        border: 2px dashed var(--pt-border-strong);
        border-radius: var(--pt-radius);
        padding: 1.25rem;
        text-align: center;
      }
      /* One line: projected text on the left, picker button on the right. */
      .drop-zone.compact {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: var(--pt-space-3);
        padding: var(--pt-space-3) var(--pt-space-4);
        text-align: start;
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FileDropZoneComponent {
  readonly accept = input.required<string>();
  readonly buttonLabel = input.required<string>();
  readonly multiple = input(false);
  readonly compact = input(false);
  readonly busy = input(false);
  /** Emits every chosen/dropped file, so the caller can reject extra files with a reason instead of silently dropping them. */
  readonly filesSelected = output<readonly File[]>();
  private readonly picker =
    viewChild.required<ElementRef<HTMLInputElement>>("picker");
  openPicker(): void {
    if (!this.busy()) this.picker().nativeElement.click();
  }
  picked(input: HTMLInputElement): void {
    const files = Array.from(input.files ?? []);
    input.value = "";
    if (!this.busy() && files.length) this.filesSelected.emit(files);
  }
  dragOver(event: DragEvent): void {
    event.preventDefault();
  }
  drop(event: DragEvent): void {
    event.preventDefault();
    const files = Array.from(event.dataTransfer?.files ?? []);
    if (!this.busy() && files.length) this.filesSelected.emit(files);
  }
}
