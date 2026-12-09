import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
} from "@angular/core";
import { RouterLink, RouterLinkActive, RouterOutlet } from "@angular/router";
import {
  NbButtonModule,
  NbLayoutModule,
  NbSidebarModule,
} from "@nebular/theme";
import { TOOL_GROUPS, ToolDefinition } from "../core/catalog/tool-catalog";
import { HeaderToolSearchComponent } from "./header-tool-search.component";
import { HeaderAccountComponent } from "./header-account.component";
import { ConfirmationService } from "../shared/confirmation-dialog.component";
import { ToolSymbolPipe } from "../shared/tool-symbol.pipe";
@Component({
  selector: "app-layout",
  imports: [
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    NbButtonModule,
    NbLayoutModule,
    NbSidebarModule,
    HeaderToolSearchComponent,
    HeaderAccountComponent,
    ToolSymbolPipe,
  ],
  templateUrl: "./app-layout.component.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppLayoutComponent {
  readonly expanded = signal(true);
  readonly groups = TOOL_GROUPS;
  private readonly confirm = inject(ConfirmationService);
  toggleSidebar(): void {
    this.expanded.update((v) => !v);
  }
  unavailable(tool: ToolDefinition): void {
    void this.confirm.ask(
      tool.name,
      tool.name + " chưa được phát triển.",
      "",
      "Đóng",
    );
  }
}
