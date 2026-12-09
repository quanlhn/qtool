import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  effect,
  input,
  viewChild,
} from "@angular/core";
import { UI_SAMPLES } from "./data/ui-samples";
@Component({
  selector: "app-ui-sample-preview",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<iframe
    #frame
    sandbox=""
    title="Xem trước mẫu HTML/CSS"
  ></iframe>`,
  styles: [
    `
      iframe {
        display: block;
        width: 100%;
        min-height: 260px;
        border: 1px solid var(--border-basic-color-3);
        background: white;
      }
    `,
  ],
})
export class UiSamplePreviewComponent {
  readonly sampleId = input.required<string>();
  private frame = viewChild<ElementRef<HTMLIFrameElement>>("frame");
  constructor() {
    effect(() => {
      const id = this.sampleId(),
        frame = this.frame(),
        sample = UI_SAMPLES.find((s) => s.id === id);
      if (!frame || !sample) return;
      // Only source-controlled records enter this sink; no free-form HTML input is accepted.
      frame.nativeElement.srcdoc =
        '<!doctype html><html lang="vi"><head><meta charset="utf-8"><style>body{margin:16px}' +
        sample.css +
        "</style></head><body>" +
        sample.html +
        "</body></html>";
    });
  }
}
