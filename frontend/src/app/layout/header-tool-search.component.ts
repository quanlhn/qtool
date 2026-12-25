import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  Injector,
  afterNextRender,
  inject,
  viewChild,
} from "@angular/core";
import { RouterLink, Router, NavigationEnd } from "@angular/router";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { NbInputModule } from "@nebular/theme";
import { CatalogSearchManagement } from "../core/catalog/catalog-search.management";
import { TOOL_GROUP_LABELS } from "../core/catalog/tool-catalog";
import { ICONS } from "../shared/icons";
import { ToolSymbolPipe } from "../shared/tool-symbol.pipe";

/**
 * Tool search in the header, on every page (FR-01-N07): a combobox. Typing never navigates; arrows choose, Enter or a
 * click opens. Ctrl+K focuses it from anywhere.
 */
@Component({
  selector: "app-header-tool-search",
  imports: [RouterLink, NbInputModule, ToolSymbolPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "(document:keydown.control.k)": "shortcut($event)",
    "(document:keydown.meta.k)": "shortcut($event)",
    "(focusout)": "focusLeft($event)",
  },
  template: `<div
    class="header-search"
    role="search"
    aria-label="Tìm chức năng"
  >
    <div class="search-controls">
      <input
        #search
        id="tool-search"
        nbInput
        fullWidth
        type="search"
        autocomplete="off"
        spellcheck="false"
        role="combobox"
        aria-label="Tìm chức năng"
        aria-autocomplete="list"
        aria-controls="tool-search-results"
        aria-keyshortcuts="Control+K"
        [placeholder]="touch ? 'Tìm công cụ' : 'Tìm công cụ (Ctrl+K)'"
        [attr.aria-expanded]="state.open()"
        [attr.aria-activedescendant]="
          state.activeTool() ? 'tool-option-' + state.activeTool()!.id : null
        "
        [value]="state.query()"
        (click)="state.open.set(true)"
        (input)="state.type(search.value)"
        (keydown.arrowDown)="move($event, 1)"
        (keydown.arrowUp)="move($event, -1)"
        (keydown.enter)="openActive($event)"
        (keydown.escape)="state.close()"
      />
      @if (state.query()) {
        <button
          class="search-icon clear"
          type="button"
          aria-label="Xóa nội dung tìm kiếm"
          title="Xóa"
          (click)="state.clear(); state.open.set(true); search.focus()"
          [innerHTML]="closeIcon | toolSymbol"
        ></button>
      } @else {
        <span
          class="search-icon"
          aria-hidden="true"
          [innerHTML]="searchIcon | toolSymbol"
        ></span>
      }
    </div>
    @if (state.open()) {
      <div class="search-results">
        <div
          id="tool-search-results"
          role="listbox"
          aria-label="Kết quả tìm chức năng"
        >
          @for (tool of state.results(); track tool.id) {
            <a
              role="option"
              tabindex="-1"
              [id]="'tool-option-' + tool.id"
              [attr.aria-selected]="$index === state.active()"
              [class.active]="$index === state.active()"
              [routerLink]="tool.route"
              (click)="state.close()"
              (keydown.escape)="state.close(); search.focus()"
              ><span
                class="symbol"
                aria-hidden="true"
                [innerHTML]="tool.symbol | toolSymbol"
              ></span
              ><span class="name">{{ tool.name }}</span
              ><span class="group">{{ labels[tool.group] }}</span></a
            >
          }
        </div>
        @if (!state.results().length) {
          <p role="status">Không có công cụ phù hợp. Thử từ khác ngắn hơn.</p>
        }
      </div>
    }
  </div>`,
  styles: [
    `
      :host {
        display: block;
        flex: 1 1 12rem;
        min-width: 0;
        max-width: 26rem;
        margin-inline-start: auto;
      }
      .header-search,
      .search-controls {
        position: relative;
      }
      input {
        min-width: 0;
        width: 100%;
        padding-inline-end: 2.5rem;
        text-overflow: ellipsis;
      }
      /* Hide the browser's own clear (x) so only ours shows. */
      input::-webkit-search-cancel-button {
        appearance: none;
      }
      .search-icon {
        position: absolute;
        inset-inline-end: 0;
        top: 0;
        display: grid;
        place-items: center;
        width: 36px;
        height: 36px;
        color: var(--pt-text-muted);
        pointer-events: none;
      }
      .search-icon.clear {
        padding: 0;
        border: 0;
        border-radius: var(--pt-radius);
        background: none;
        cursor: pointer;
        pointer-events: auto;
      }
      .search-icon.clear:hover {
        color: var(--pt-text);
      }
      .search-results {
        position: absolute;
        inset-inline: 0;
        top: 100%;
        z-index: 1100;
        max-height: min(60vh, 32rem);
        margin-block-start: var(--pt-space-1);
        padding: var(--pt-space-1);
        overflow: auto;
        background: var(--pt-surface);
        border: 1px solid var(--pt-border);
        border-radius: var(--pt-radius-lg);
        box-shadow: var(--pt-shadow-overlay);
      }
      a {
        display: flex;
        align-items: center;
        gap: var(--pt-space-3);
        min-height: 40px;
        padding: var(--pt-space-1) var(--pt-space-3);
        color: var(--pt-text);
        border-radius: var(--pt-radius);
        line-height: var(--pt-leading-tight);
        text-decoration: none;
      }
      a:hover {
        background: var(--pt-surface-muted);
      }
      a.active {
        color: var(--pt-accent-hover);
        background: var(--pt-accent-soft);
        box-shadow: inset 3px 0 0 var(--pt-accent);
      }
      .symbol {
        display: grid;
        color: var(--pt-text-muted);
      }
      .name {
        flex: 1;
      }
      .group {
        color: var(--pt-text-muted);
        font-size: var(--pt-text-sm);
      }
      p {
        margin: 0;
        padding: var(--pt-space-2) var(--pt-space-3);
        color: var(--pt-text-muted);
      }
    `,
  ],
})
export class HeaderToolSearchComponent {
  readonly searchIcon = ICONS.search;
  readonly closeIcon = ICONS.close;
  readonly labels = TOOL_GROUP_LABELS;
  readonly touch =
    globalThis.matchMedia?.("(pointer: coarse)").matches ?? false;

  readonly state = inject(CatalogSearchManagement);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly input =
    viewChild.required<ElementRef<HTMLInputElement>>("search");
  constructor() {
    this.router.events.pipe(takeUntilDestroyed()).subscribe((e) => {
      if (e instanceof NavigationEnd) this.state.navigated();
    });
  }
  shortcut(event: Event): void {
    event.preventDefault();
    this.input().nativeElement.focus();
    this.input().nativeElement.select();
    this.state.open.set(true);
  }
  move(event: Event, step: 1 | -1): void {
    event.preventDefault();
    this.state.move(step);
    afterNextRender(
      () =>
        this.host.nativeElement
          .querySelector("a.active")
          ?.scrollIntoView?.({ block: "nearest" }),
      { injector: this.injector },
    );
  }
  openActive(event: Event): void {
    const tool = this.state.activeTool();
    // While an input method is composing (Telex, VNI), Enter only confirms the text.
    if (!tool || (event as KeyboardEvent).isComposing) return;
    event.preventDefault();
    this.state.close();
    void this.router.navigateByUrl(tool.route);
  }
  focusLeft(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    if (next && !this.host.nativeElement.contains(next)) this.state.close();
  }
  @HostListener("document:click", ["$event"]) outside(event: MouseEvent): void {
    // The clear button is replaced while its click is still bubbling, so ask the path, not the current tree.
    if (!event.composedPath().includes(this.host.nativeElement))
      this.state.close();
  }
}
