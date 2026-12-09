import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  inject,
} from "@angular/core";
import { RouterLink, Router, NavigationEnd } from "@angular/router";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { NbInputModule, NbButtonModule } from "@nebular/theme";
import { CatalogSearchManagement } from "../core/catalog/catalog-search.management";
@Component({
  selector: "app-header-tool-search",
  imports: [RouterLink, NbInputModule, NbButtonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div
    class="header-search"
    role="search"
    aria-label="Tìm chức năng"
  >
    <label for="tool-search">Tìm chức năng</label>
    <div class="search-controls">
      <input
        #search
        id="tool-search"
        nbInput
        type="search"
        autocomplete="off"
        [value]="state.query()"
        (focus)="state.open.set(true)"
        (input)="state.query.set(search.value); state.open.set(true)"
        (keydown.escape)="state.close()"
      />
      <button
        nbButton
        size="small"
        type="button"
        (click)="state.clear(); state.open.set(true); search.focus()"
      >
        Xóa
      </button>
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
        font-size: 12px;
      }
      .search-controls {
        display: flex;
        gap: 0.5rem;
      }
      input {
        min-width: 0;
        width: 100%;
      }
      .search-results {
        position: absolute;
        inset-inline: 0;
        top: 100%;
        background: var(--background-basic-color-1);
        border: 1px solid var(--border-basic-color-3);
        box-shadow: 0 8px 16px #0002;
        z-index: 1100;
        max-height: 60vh;
        overflow: auto;
        padding: 0.5rem;
      }
      .search-results a {
        display: block;
        padding: 0.75rem;
        text-decoration: none;
        overflow-wrap: anywhere;
      }
    `,
  ],
})
export class HeaderToolSearchComponent {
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
