import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { RouterLink } from "@angular/router";
import {
  READY_TOOLS,
  TOOL_GROUP_LABELS,
  ToolGroup,
} from "../../core/catalog/tool-catalog";
import { ToolUsage } from "../../core/catalog/tool-usage";
import { ToolPageComponent } from "../../shared/tool-page.component";
import { ToolSymbolPipe } from "../../shared/tool-symbol.pipe";
import { ICONS } from "../../shared/icons";

/**
 * FR-01-H01/H02 home: pinned and recent tools first, then an index of every ready tool, one short row each, under its
 * group. The search stays in the header (FR-01-N07).
 */
@Component({
  selector: "app-home",
  imports: [NgTemplateOutlet, ToolPageComponent, RouterLink, ToolSymbolPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-tool-page title="Personal Toolbox">
    @if (usage.pinned().length || usage.recent().length) {
      <div class="quick">
        @if (usage.pinned().length) {
          <section aria-labelledby="home-pinned">
            <h2 id="home-pinned">Đã ghim</h2>
            <ul>
              @for (tool of usage.pinned(); track tool.id) {
                <li>
                  <ng-container
                    *ngTemplateOutlet="short; context: { $implicit: tool }"
                  />
                </li>
              }
            </ul>
          </section>
        }
        @if (usage.recent().length) {
          <section aria-labelledby="home-recent">
            <h2 id="home-recent">Vừa dùng</h2>
            <ul>
              @for (tool of usage.recent(); track tool.id) {
                <li>
                  <ng-container
                    *ngTemplateOutlet="short; context: { $implicit: tool }"
                  />
                </li>
              }
            </ul>
          </section>
        }
      </div>
    } @else {
      <p class="hint">
        Công cụ vừa dùng sẽ hiện ở đây. Bấm
        <span
          class="pin"
          aria-hidden="true"
          [innerHTML]="pin | toolSymbol"
        ></span>
        Ghim cạnh tên một công cụ để giữ nó ở đầu trang.
      </p>
    }
    @for (group of groups; track group.id) {
      <section
        class="group"
        [attr.data-group]="group.id"
        [attr.aria-labelledby]="'home-' + group.id"
      >
        <h2 [id]="'home-' + group.id">{{ group.label }}</h2>
        <ul>
          @for (tool of group.tools; track tool.id) {
            <li>
              <a class="tool" [routerLink]="tool.route">
                <span
                  class="symbol"
                  aria-hidden="true"
                  [innerHTML]="tool.symbol | toolSymbol"
                ></span>
                <span class="text">
                  <span class="name"
                    >{{ tool.name }}
                    @if (tool.access === "authenticated") {
                      <span
                        class="lock"
                        role="img"
                        aria-label="cần đăng nhập"
                        title="Cần đăng nhập"
                        [innerHTML]="lock | toolSymbol"
                      ></span>
                    }
                  </span>
                  <span class="description">{{ tool.description }}</span>
                </span>
              </a>
            </li>
          }
        </ul>
      </section>
    }
    <ng-template #short let-tool>
      <a class="quick-link" [routerLink]="tool.route"
        ><span
          class="symbol"
          aria-hidden="true"
          [innerHTML]="tool.symbol | toolSymbol"
        ></span
        >{{ tool.name }}</a
      >
    </ng-template>
  </app-tool-page>`,
  styleUrl: "./home.component.scss",
})
export class HomeComponent {
  readonly usage = inject(ToolUsage);
  readonly pin = ICONS.pin;
  readonly lock = ICONS.lock;
  readonly groups = Object.values(ToolGroup)
    .map((id) => ({
      id,
      label: TOOL_GROUP_LABELS[id],
      tools: READY_TOOLS.filter((t) => t.group === id && t.id !== "home"),
    }))
    .filter((g) => g.tools.length);
}
