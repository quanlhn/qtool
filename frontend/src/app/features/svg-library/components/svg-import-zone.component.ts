import {
  ChangeDetectionStrategy,
  Component,
  input,
  output,
  viewChild,
} from "@angular/core";
import { FileDropZoneComponent } from "../../../shared/file-drop-zone.component";

@Component({
  selector: "app-svg-import-zone",
  imports: [FileDropZoneComponent],
  template: `
    <app-file-drop-zone
      accept=".svg,image/svg+xml"
      buttonLabel="Chọn tệp SVG"
      [multiple]="true"
      [compact]="true"
      [busy]="busy()"
      (filesSelected)="filesSelected.emit($event)"
    >
      <p>
        Kéo thả nhiều tệp SVG vào đây hoặc chọn tệp từ thiết bị.
        <small>Tệp được lưu trong trình duyệt trên thiết bị này.</small>
      </p>
    </app-file-drop-zone>
  `,
  styles: [
    `
      p {
        margin: 0;
      }
      small {
        display: block;
        color: var(--pt-text-muted);
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SvgImportZoneComponent {
  readonly busy = input(false);
  readonly filesSelected = output<readonly File[]>();
  private readonly zone = viewChild.required(FileDropZoneComponent);
  openPicker(): void {
    this.zone().openPicker();
  }
}
