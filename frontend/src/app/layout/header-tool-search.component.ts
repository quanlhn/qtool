import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  inject,
} from "@angular/core";
import { RouterLink, Router, NavigationEnd } from "@angular/router";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { NbInputModule } from "@nebular/theme";
import { CatalogSearchManagement } from "../core/catalog/catalog-search.management";
import { ImageResource } from "../common/resource/image_resource";
@Component({
  selector: "app-header-tool-search",
  imports: [RouterLink, NbInputModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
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
        aria-label="Tìm chức năng"
        [value]="state.query()"
        (focus)="state.open.set(true)"
        (input)="state.query.set(search.value); state.open.set(true)"
        (keydown.escape)="state.close()"
      />
      @if (state.query()) {
        <button
          class="search-icon clear"
          type="button"
          aria-label="Xóa nội dung tìm kiếm"
          title="Xóa"
          (click)="state.clear(); state.open.set(true); search.focus()"
        >
          <img [src]="icon_close_black" alt="" />
        </button>
      } @else {
        <img
          class="search-icon"
          [src]="icon_search"
          alt=""
          aria-hidden="true"
        />
      }
    </div>
    @if (state.open()) {
      <section
        class="search-results"
        aria-label="Kết quả tìm chức năng"
        (keydown.escape)="state.close(); search.focus()"
      >
        @for (tool of state.results(); track tool.id) {
          <a [routerLink]="tool.route">{{ tool.name }}</a>
        } @empty {
          <p role="status">Không có công cụ phù hợp.</p>
        }
      </section>
    }
  </div>`,
  styles: [
    `
      :host {
        display: block;
        min-width: 0;
        width: min(26rem, 100%);
        margin-inline-start: auto;
      }
      .header-search {
        position: relative;
      }
      label {
        display: block;
        color: var(--pt-text-muted);
        font-size: 0.75rem;
        line-height: 1.4;
      }
      .search-controls {
        position: relative;
      }
      input {
        min-width: 0;
        width: 100%;
        padding-inline-end: 2.5rem;
      }
      /* Hide the browser's own clear (x) so only ours shows. */
      input::-webkit-search-cancel-button {
        appearance: none;
      }
      .search-icon {
        position: absolute;
        inset-inline-end: var(--pt-space-2);
        top: 50%;
        transform: translateY(-50%);
        width: 1rem;
        height: 1rem;
        pointer-events: none;
      }
      .search-icon.clear {
        display: grid;
        place-items: center;
        width: 1rem;
        height: 1rem;
        inset-inline-end: var(--pt-space-1);
        padding: 0;
        border: 0;
        border-radius: var(--pt-radius);
        background: none;
        cursor: pointer;
        pointer-events: auto;
      }
      // .search-icon.clear:hover {
      //   background: var(--pt-surface-muted);
      // }
      .search-icon.clear img {
        width: 0.75rem;
        height: 0.75rem;
      }
      .search-results {
        position: absolute;
        inset-inline: 0;
        top: 100%;
        margin-block-start: var(--pt-space-1);
        background: var(--pt-surface);
        border: 1px solid var(--pt-border);
        border-radius: var(--pt-radius-lg);
        box-shadow: var(--pt-shadow-overlay);
        z-index: 1100;
        max-height: 60vh;
        overflow: auto;
        padding: var(--pt-space-1);
      }
      .search-results a {
        display: block;
        min-height: 40px;
        padding: var(--pt-space-2) var(--pt-space-3);
        color: var(--pt-text);
        border-radius: var(--pt-radius);
        text-decoration: none;
        overflow-wrap: anywhere;
      }
      .search-results a:hover {
        background: var(--pt-surface-muted);
      }
      .search-results p {
        margin: 0;
        padding: var(--pt-space-2) var(--pt-space-3);
        color: var(--pt-text-muted);
      }
    `,
  ],
})
export class HeaderToolSearchComponent {
  readonly icon_search = ImageResource.icon_search;
  readonly icon_close_black = ImageResource.icon_close_black;

  readonly state = inject(CatalogSearchManagement);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  constructor() {
    inject(Router)
      .events.pipe(takeUntilDestroyed())
      .subscribe((e) => {
        if (e instanceof NavigationEnd) this.state.navigated();
      });
  }
  @HostListener("document:click", ["$event"]) outside(event: MouseEvent): void {
    if (!this.host.nativeElement.contains(event.target as Node))
      this.state.close();
  }
}
