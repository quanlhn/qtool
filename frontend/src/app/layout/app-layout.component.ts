import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  signal,
} from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import {
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from "@angular/router";
import {
  NbButtonModule,
  NbLayoutModule,
  NbSidebarModule,
} from "@nebular/theme";
import {
  TOOL_GROUPS,
  ToolDefinition,
  ToolGroup,
} from "../core/catalog/tool-catalog";
import {
  NARROW_SCREEN,
  NavigationGroupsManagement,
} from "./navigation-groups.management";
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
  private readonly narrow = () =>
    globalThis.matchMedia?.(NARROW_SCREEN).matches ?? false;
  /** On phones the menu starts compact, otherwise it takes almost half of the page (FR-01-N09). */
  readonly expanded = signal(!this.narrow());
  private readonly navigation = inject(NavigationGroupsManagement);
  /** A compact sidebar shows every icon; folding only applies when the labels are visible. */
  readonly groups = computed(() =>
    TOOL_GROUPS.map((group) => ({
      ...group,
      open: !this.expanded() || !this.navigation.folded().has(group.id),
    })),
  );
  private readonly confirm = inject(ConfirmationService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  constructor() {
    inject(Router)
      .events.pipe(takeUntilDestroyed())
      .subscribe((event) => {
        if (!(event instanceof NavigationEnd)) return;
        this.navigation.reveal(event.urlAfterRedirects);
        this.showActiveLink();
      });
  }
  toggleGroup(id: ToolGroup): void {
    this.navigation.toggle(id);
  }
  linkOpened(): void {
    this.expanded.set(!this.narrow());
  }
  private showActiveLink(): void {
    afterNextRender(
      () =>
        this.host.nativeElement
          .querySelector(".navigation-link--active")
          ?.scrollIntoView?.({ block: "nearest" }),
      { injector: this.injector },
    );
  }
  toggleSidebar(): void {
    this.expanded.update((v) => !v);
  }
  /** The button in the compact menu disappears, so focus moves to the one that closes the menu again. */
  expandFromSidebar(): void {
    this.expanded.set(true);
    this.host.nativeElement
      .querySelector<HTMLElement>('button[aria-controls="app-navigation"]')
      ?.focus();
  }
  /** Without this the browser follows <base href="/"> to "/#main-content", which opens the home page. */
  skipToMain(event: Event): void {
    event.preventDefault();
    this.host.nativeElement
      .querySelector<HTMLElement>("#main-content")
      ?.focus();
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
