import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
} from "@angular/core";
import { Router } from "@angular/router";
import { toolByUrl } from "../core/catalog/tool-catalog";
import { ToolUsage } from "../core/catalog/tool-usage";
import { ICONS } from "./icons";
import { ToolSymbolPipe } from "./tool-symbol.pipe";

/** Frame of every page: h1, page actions, body, and the pin that keeps a tool on the home page (FR-01-H02). */
@Component({
  selector: "app-tool-page",
  imports: [ToolSymbolPipe],
  template: `
    <section class="tool-page">
      <header class="tool-page__header">
        <div class="tool-page__heading">
          <h1 class="tool-page__title">{{ title() }}</h1>
          @if (tool) {
            <button
              class="pt-icon-button tool-page__pin"
              type="button"
              aria-label="Ghim ở trang chủ"
              [attr.aria-pressed]="usage.isPinned(tool.id)"
              [title]="
                usage.isPinned(tool.id)
                  ? 'Bỏ ghim khỏi trang chủ'
                  : 'Ghim ở trang chủ'
              "
              (click)="usage.togglePin(tool.id)"
              [innerHTML]="
                (usage.isPinned(tool.id) ? icons.pinned : icons.pin)
                  | toolSymbol
              "
            ></button>
          }
        </div>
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
  readonly usage = inject(ToolUsage);
  readonly icons = ICONS;
  /** Undefined on pages outside the catalog; the home page has nothing to pin. */
  readonly tool = pinnable(inject(Router).url);
}
const pinnable = (url: string) => {
  const tool = toolByUrl(url);
  return tool?.id === "home" ? undefined : tool;
};
