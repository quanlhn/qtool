import { ChangeDetectionStrategy, Component } from "@angular/core";
import { RouterLink } from "@angular/router";
import {
  READY_TOOLS,
  TOOL_GROUP_LABELS,
  ToolGroup,
} from "../../core/catalog/tool-catalog";
import { ToolPageComponent } from "../../shared/tool-page.component";
import { ToolSymbolPipe } from "../../shared/tool-symbol.pipe";
import { ICONS } from "../../shared/icons";

/** FR-01 home: every ready tool as a card; the whole card is the link. Each group has its own accent hue. */
@Component({
  selector: "app-home",
  imports: [ToolPageComponent, RouterLink, ToolSymbolPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-tool-page title="Personal Toolbox"
    ><p class="intro">
      Các công cụ cá nhân của bạn, trong cùng một nơi. Tìm công cụ ở bên phải
      header.
    </p>
    @for (group of groups; track group.id) {
      <section
        class="group"
        [attr.data-group]="group.id"
        [attr.aria-label]="group.label"
      >
        <h2>
          {{ group.label }}
          <span class="count" aria-hidden="true">{{ group.tools.length }}</span>
        </h2>
        <div class="tool-grid">
          @for (tool of group.tools; track tool.id) {
            <a class="tool-card" [routerLink]="tool.route">
              <span
                class="tool-symbol"
                aria-hidden="true"
                [innerHTML]="tool.symbol | toolSymbol"
              ></span>
              <span class="tool-text">
                <span class="tool-name">{{ tool.name }}</span>
                <span class="tool-description">{{ tool.description }}</span>
              </span>
              <span
                class="tool-arrow"
                aria-hidden="true"
                [innerHTML]="arrow | toolSymbol"
              ></span>
            </a>
          }
        </div>
      </section>
    }
  </app-tool-page>`,
  styles: [
    `
      .intro {
        color: var(--pt-text-muted);
        margin-block-end: var(--pt-space-5);
      }
      /* One hue per group: tints the icon tile, hover border, name and arrow. */
      .group {
        --hue: var(--pt-accent);
        --hue-soft: var(--pt-accent-soft);
        margin-block-end: var(--pt-space-6);
      }
      .group[data-group="design"] {
        --hue: #c2410c;
        --hue-soft: #ffedd5;
      }
      .group[data-group="development"] {
        --hue: #4338ca;
        --hue-soft: #e0e7ff;
      }
      .group[data-group="office"] {
        --hue: #a21caf;
        --hue-soft: #fae8ff;
      }
      .group[data-group="time"] {
        --hue: #0369a1;
        --hue-soft: #e0f2fe;
      }
      h2 {
        display: flex;
        align-items: center;
        gap: var(--pt-space-2);
        font-size: var(--pt-text-lg);
        margin: 0 0 var(--pt-space-3);
      }
      h2::before {
        content: "";
        width: 4px;
        height: 1.1em;
        border-radius: 2px;
        background: var(--hue);
      }
      .count {
        font-size: var(--pt-text-sm);
        font-weight: 600;
        color: var(--hue);
        background: var(--hue-soft);
        border-radius: 999px;
        padding: 0 var(--pt-space-2);
      }
      .tool-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(min(100%, 16rem), 1fr));
        gap: var(--pt-space-4);
      }
      .tool-card {
        display: flex;
        align-items: flex-start;
        gap: var(--pt-space-3);
        height: 100%;
        padding: var(--pt-space-4);
        color: var(--pt-text);
        text-decoration: none;
        background: linear-gradient(
          160deg,
          var(--pt-surface) 55%,
          var(--hue-soft) 170%
        );
        border: 1px solid var(--pt-border);
        border-radius: 12px;
        box-shadow: 0 1px 2px rgb(31 35 40 / 0.04);
        transition:
          transform var(--pt-transition),
          box-shadow var(--pt-transition),
          border-color var(--pt-transition);
      }
      .tool-card:hover,
      .tool-card:focus-visible {
        border-color: var(--hue);
        box-shadow: 0 8px 24px rgb(31 35 40 / 0.1);
        transform: translateY(-2px);
      }
      .tool-symbol {
        display: grid;
        place-items: center;
        flex-shrink: 0;
        width: 44px;
        height: 44px;
        border-radius: 10px;
        font-size: 1.375rem;
        color: var(--hue);
        background: var(--hue-soft);
        transition: transform var(--pt-transition);
      }
      .tool-card:hover .tool-symbol {
        transform: scale(1.06);
      }
      .tool-text {
        display: grid;
        gap: var(--pt-space-1);
        min-width: 0;
        flex: 1;
      }
      .tool-name {
        font-weight: 600;
        overflow-wrap: anywhere;
        transition: color var(--pt-transition);
      }
      .tool-card:hover .tool-name {
        color: var(--hue);
      }
      .tool-description {
        color: var(--pt-text-muted);
        font-size: var(--pt-text-sm);
        line-height: var(--pt-leading);
      }
      .tool-arrow {
        flex-shrink: 0;
        align-self: center;
        color: var(--hue);
        opacity: 0;
        transform: translateX(-4px);
        transition:
          opacity var(--pt-transition),
          transform var(--pt-transition);
      }
      .tool-card:hover .tool-arrow,
      .tool-card:focus-visible .tool-arrow {
        opacity: 1;
        transform: none;
      }
      @media (prefers-reduced-motion: reduce) {
        .tool-card,
        .tool-symbol,
        .tool-arrow {
          transition: none;
        }
        .tool-card:hover,
        .tool-card:focus-visible,
        .tool-card:hover .tool-symbol {
          transform: none;
        }
      }
    `,
  ],
})
export class HomeComponent {
  readonly arrow = ICONS.arrow;
  readonly groups = Object.values(ToolGroup)
    .map((id) => ({
      id,
      label: TOOL_GROUP_LABELS[id],
      tools: READY_TOOLS.filter((t) => t.group === id),
    }))
    .filter((g) => g.tools.length);
}
