import { ChangeDetectionStrategy, Component } from "@angular/core";
import { RouterLink } from "@angular/router";
import { NbCardModule } from "@nebular/theme";
import {
  READY_TOOLS,
  TOOL_GROUP_LABELS,
  ToolGroup,
} from "../../core/catalog/tool-catalog";
import { ToolPageComponent } from "../../shared/tool-page.component";
@Component({
  selector: "app-home",
  imports: [ToolPageComponent, NbCardModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-tool-page title="Personal Toolbox"
    ><p>
      Các công cụ cá nhân của bạn, trong cùng một nơi. Tìm công cụ ở bên phải
      header.
    </p>
    @for (group of groups; track group.id) {
      <section [attr.aria-label]="group.label">
        <h2>{{ group.label }}</h2>
        <div class="tool-grid">
          @for (tool of group.tools; track tool.id) {
            <nb-card
              ><nb-card-header
                ><a [routerLink]="tool.route">{{
                  tool.name
                }}</a></nb-card-header
              ><nb-card-body
                >{{ tool.description }}
                <p class="hint">Công khai</p></nb-card-body
              ></nb-card
            >
          }
        </div>
      </section>
    }
  </app-tool-page>`,
  styles: [
    `
      .tool-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(min(100%, 16rem), 1fr));
        gap: var(--pt-space-4);
      }
      nb-card {
        transition: border-color var(--pt-transition);
      }
      nb-card:hover,
      nb-card:focus-within {
        border-color: var(--pt-accent);
      }
      nb-card-header {
        padding: var(--pt-space-4) var(--pt-space-4) var(--pt-space-2);
        border-block-end: 0;
      }
      nb-card-header a {
        color: var(--pt-text);
        font-weight: 600;
        text-decoration: none;
      }
      nb-card-header a:hover {
        color: var(--pt-accent);
        text-decoration: underline;
      }
      nb-card-body {
        padding: 0 var(--pt-space-4) var(--pt-space-4);
        color: var(--pt-text-muted);
      }
      nb-card-body p {
        margin: var(--pt-space-2) 0 0;
      }
    `,
  ],
})
export class HomeComponent {
  readonly groups = Object.values(ToolGroup)
    .map((id) => ({
      id,
      label: TOOL_GROUP_LABELS[id],
      tools: READY_TOOLS.filter((t) => t.group === id),
    }))
    .filter((g) => g.tools.length);
}
