import { ChangeDetectionStrategy, Component, ElementRef, input, output, viewChild } from '@angular/core';
import { NbButtonModule } from '@nebular/theme';

@Component({
  selector: 'app-svg-import-zone',
  imports: [NbButtonModule],
  template: `
    <div class="drop-zone" [attr.aria-busy]="busy()" (dragover)="dragOver($event)" (drop)="drop($event)">
      <p>Kéo thả nhiều tệp SVG vào đây hoặc chọn tệp từ thiết bị.</p>
      <p>Tệp được lưu trong trình duyệt trên thiết bị này.</p>
      <input #picker type="file" accept=".svg,image/svg+xml" multiple hidden [disabled]="busy()" (change)="picked(picker)" />
      <button nbButton status="primary" type="button" [disabled]="busy()" (click)="picker.click()">Chọn tệp SVG</button>
    </div>
  `,
  styles: [`.drop-zone { border: 2px dashed var(--border-basic-color-4); border-radius: .5rem; padding: 1.25rem; text-align: center; }`],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SvgImportZoneComponent {
  readonly busy = input(false);
  readonly filesSelected = output<readonly File[]>();
  private readonly picker = viewChild.required<ElementRef<HTMLInputElement>>('picker');
  openPicker(): void { if (!this.busy()) this.picker().nativeElement.click(); }
  picked(input: HTMLInputElement): void {
    const files = Array.from(input.files ?? []); input.value = '';
    if (!this.busy() && files.length) this.filesSelected.emit(files);
  }
  dragOver(event: DragEvent): void { event.preventDefault(); }
  drop(event: DragEvent): void {
    event.preventDefault();
    const files = Array.from(event.dataTransfer?.files ?? []);
    if (!this.busy() && files.length) this.filesSelected.emit(files);
  }
}
