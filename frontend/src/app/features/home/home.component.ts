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
        @for (tool of group.tools; track tool.id) {
          <nb-card
            ><nb-card-header
              ><a [routerLink]="tool.route">{{ tool.name }}</a></nb-card-header
            ><nb-card-body
              >{{ tool.description }}
              <p>Công khai</p></nb-card-body
            ></nb-card
          >
        }
      </section>
    }
  </app-tool-page>`,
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
