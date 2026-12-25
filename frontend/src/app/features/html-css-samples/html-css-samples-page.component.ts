import {
  ChangeDetectionStrategy,
  Component,
  computed,
  signal,
} from "@angular/core";
import { ToolPageComponent } from "../../shared/tool-page.component";
import { CopyCodeComponent } from "../../shared/copy-code.component";
import { UI_SAMPLES } from "./data/ui-samples";
import { UiSamplePreviewComponent } from "./ui-sample-preview.component";
@Component({
  selector: "app-html-css-samples-page",
  imports: [ToolPageComponent, CopyCodeComponent, UiSamplePreviewComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-tool-page title="Mẫu HTML/CSS"
    ><label for="ui-sample">Chọn mẫu và biến thể</label
    ><select
      #choice
      id="ui-sample"
      [value]="sampleId()"
      (change)="sampleId.set(choice.value)"
    >
      @for (item of samples; track item.id) {
        <option [value]="item.id">{{ item.title }}</option>
      }
    </select>
    <h2>{{ selected().title }}</h2>
    <app-ui-sample-preview [sampleId]="selected().id" />
    <div class="code-grid">
      <app-copy-code
        label="HTML"
        [rows]="rows(selected().html)"
        [value]="selected().html"
      /><app-copy-code
        label="CSS"
        [rows]="rows(selected().css)"
        [value]="selected().css"
      /></div
  ></app-tool-page>`,
  styles: [
    `
      select {
        display: block;
        padding: var(--pt-space-3);
        max-width: 100%;
        margin-top: var(--pt-space-2);
      }
      .code-grid {
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
        gap: var(--pt-space-4);
        margin-top: var(--pt-space-4);
      }
      @media (max-width: 900px) {
        .code-grid {
          grid-template-columns: minmax(0, 1fr);
        }
      }
    `,
  ],
})
export class HtmlCssSamplesPageComponent {
  readonly samples = UI_SAMPLES;
  readonly sampleId = signal(UI_SAMPLES[0].id);
  rows(code: string): number {
    return Math.min(12, Math.max(3, code.split("\n").length + 1));
  }
  readonly selected = computed(
    () => UI_SAMPLES.find((s) => s.id === this.sampleId()) ?? UI_SAMPLES[0],
  );
}
