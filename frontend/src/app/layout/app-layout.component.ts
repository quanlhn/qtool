import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  signal,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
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
  READY_TOOLS,
  TOOL_GROUPS,
  ToolDefinition,
  ToolGroup,
  toolByUrl,
} from "../core/catalog/tool-catalog";
import {
  NARROW_SCREEN,
  NavigationGroupsManagement,
} from "./navigation-groups.management";
import { HeaderToolSearchComponent } from "./header-tool-search.component";
import { HeaderAccountComponent } from "./header-account.component";
import { ConfirmationService } from "../shared/confirmation-dialog.component";
import { ToolUsage } from "../core/catalog/tool-usage";
import { ICONS } from "../shared/icons";
import { ToolSymbolPipe } from "../shared/tool-symbol.pipe";
@Component({
  selector: "app-layout",
  imports: [
    NgTemplateOutlet,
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
  host: { "(document:keydown.escape)": "closeDrawer()" },
})
export class AppLayoutComponent {
  private readonly media = globalThis.matchMedia?.(NARROW_SCREEN);
  readonly narrow = signal(this.media?.matches ?? false);
  /** On phones the menu is a closed drawer until it is asked for (FR-01-N09). */
  readonly expanded = signal(!this.narrow());
  private readonly navigation = inject(NavigationGroupsManagement);
  private readonly usage = inject(ToolUsage);
  readonly menuIcon = ICONS.menu;
  readonly lockIcon = ICONS.lock;
  readonly home = READY_TOOLS.find((tool) => tool.id === "home")!;
  /** The home link stands above the groups. A compact sidebar shows every icon; folding only applies to labels. */
  readonly groups = computed(() =>
    TOOL_GROUPS.map((group) => ({
      ...group,
      tools: group.tools.filter((tool) => tool !== this.home),
      open: !this.expanded() || this.navigation.open().has(group.id),
    })),
  );
  private readonly confirm = inject(ConfirmationService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  constructor() {
    const resized = (event: MediaQueryListEvent) => {
      this.narrow.set(event.matches);
      this.expanded.set(!event.matches);
    };
    this.media?.addEventListener?.("change", resized);
    inject(DestroyRef).onDestroy(() =>
      this.media?.removeEventListener?.("change", resized),
    );
    inject(Router)
      .events.pipe(takeUntilDestroyed())
      .subscribe((event) => {
        if (!(event instanceof NavigationEnd)) return;
        this.navigation.reveal(event.urlAfterRedirects);
        const tool = toolByUrl(event.urlAfterRedirects);
        if (tool) this.usage.opened(tool.id);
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
    // The drawer covers the page, so the keyboard continues inside it.
    if (this.narrow() && this.expanded())
      afterNextRender(
        () =>
          this.host.nativeElement
            .querySelector<HTMLElement>("nav .navigation-link")
            ?.focus(),
        { injector: this.injector },
      );
  }
  closeDrawer(): void {
    if (!this.narrow() || !this.expanded()) return;
    this.expanded.set(false);
    this.host.nativeElement
      .querySelector<HTMLElement>('button[aria-controls="app-navigation"]')
      ?.focus();
  }
  linkLabel(tool: ToolDefinition): string {
    return (
      tool.name + (tool.access === "authenticated" ? " (cần đăng nhập)" : "")
    );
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
