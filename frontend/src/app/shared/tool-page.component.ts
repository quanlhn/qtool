import { ChangeDetectionStrategy, Component, input } from "@angular/core";

@Component({
  selector: "app-tool-page",
  template: `
    <section class="tool-page">
      <header class="tool-page__header">
        <h1 class="tool-page__title">{{ title() }}</h1>
        <div class="tool-page__actions">
          <ng-content select="[pageActions]" />
        </div>
      </header>
      <div class="tool-page__body"><ng-content /></div>
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToolPageComponent {
  readonly title = input.required<string>();
}
