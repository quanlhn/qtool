import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  Pipe,
  PipeTransform,
  computed,
  effect,
  input,
  output,
  signal,
  viewChildren,
} from "@angular/core";
import { SvgItemMetadata } from "../models/svg-library.models";
import { SvgThumbnailComponent } from "./svg-thumbnail.component";
import { ToolSymbolPipe } from "../../../shared/tool-symbol.pipe";
import { ICONS } from "../../../shared/icons";
import { RouterLink } from "@angular/router";

@Pipe({ name: "svgBytes", pure: true })
export class SvgBytesPipe implements PipeTransform {
  transform(size: number): string {
    return size < 1024 ? size + " B" : (size / 1024).toFixed(1) + " KB";
  }
}
@Component({
  selector: "app-svg-grid",
  imports: [SvgThumbnailComponent, SvgBytesPipe, RouterLink, ToolSymbolPipe],
  template: `<div class="grid">
    @for (card of cards(); track card.item.id) {
      <article #cardElement [attr.data-item-id]="card.item.id">
        <div class="thumb">
          <app-svg-thumbnail
            [itemId]="card.item.id"
            [name]="card.item.originalName"
            [active]="card.active"
          />
        </div>
        <p class="name" [title]="card.item.originalName">
          {{ card.item.originalName }}
        </p>
        <p class="size">{{ card.item.sizeBytes | svgBytes }}</p>
        <div class="actions">
          <button
            class="pt-icon-button"
            type="button"
            [attr.aria-label]="'Sao chép mã SVG ' + card.item.originalName"
            title="Sao chép mã SVG"
            (click)="copyRequested.emit(card.item)"
            [innerHTML]="icons.copy | toolSymbol"
          ></button>
          <button
            class="pt-icon-button"
            type="button"
            [attr.aria-label]="'Tải ' + card.item.originalName"
            title="Tải tệp SVG"
            (click)="downloadRequested.emit(card.item)"
            [innerHTML]="icons.download | toolSymbol"
          ></button>
          <a
            class="pt-icon-button"
            [routerLink]="'/tools/svg-editor'"
            [queryParams]="{ item: card.item.id }"
            [attr.aria-label]="'Chỉnh sửa ' + card.item.originalName"
            title="Chỉnh sửa"
            [innerHTML]="icons.edit | toolSymbol"
          ></a>
          <button
            class="pt-icon-button danger"
            type="button"
            [disabled]="mutationBusy()"
            [attr.data-remove-id]="card.item.id"
            [attr.aria-label]="'Bỏ ' + card.item.originalName"
            title="Bỏ mục"
            (click)="removeRequested.emit(card.item.id)"
            [innerHTML]="icons.delete | toolSymbol"
          ></button>
        </div>
      </article>
    }
  </div>`,
  styles: [
    `
      .grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(min(100%, 150px), 1fr));
        gap: var(--pt-space-3);
      }
      article {
        display: flex;
        flex-direction: column;
        gap: var(--pt-space-1);
        padding: var(--pt-space-3);
        background: var(--pt-surface);
        border: 1px solid var(--pt-border);
        border-radius: var(--pt-radius-lg);
        min-width: 0;
        transition:
          border-color var(--pt-transition),
          box-shadow var(--pt-transition);
      }
      article:hover,
      article:focus-within {
        border-color: var(--pt-accent);
        box-shadow: 0 6px 18px rgb(31 35 40 / 0.08);
      }
      .thumb {
        border-radius: var(--pt-radius);
        background: var(--pt-surface-muted);
        padding: var(--pt-space-2);
      }
      .name {
        margin: var(--pt-space-1) 0 0;
        font-size: var(--pt-text-sm);
        font-weight: 600;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .size {
        margin: 0;
        font-size: var(--pt-text-sm);
        color: var(--pt-text-muted);
      }
      .actions {
        display: flex;
        justify-content: space-between;
        margin-top: auto;
        padding-top: var(--pt-space-2);
        border-top: 1px solid var(--pt-border);
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SvgGridComponent implements OnDestroy {
  readonly items = input.required<readonly SvgItemMetadata[]>();
  readonly viewportChanged = output<readonly string[]>();
  readonly mutationBusy = input(false);
  readonly removeRequested = output<string>();
  readonly copyRequested = output<SvgItemMetadata>();
  readonly downloadRequested = output<SvgItemMetadata>();
  readonly icons = ICONS;
  private readonly activeIds = signal<ReadonlySet<string>>(new Set());
  readonly cards = computed(() => {
    const active = this.activeIds();
    return this.items().map((item) => ({ item, active: active.has(item.id) }));
  });
  private readonly elements =
    viewChildren<ElementRef<HTMLElement>>("cardElement");
  private readonly observer: IntersectionObserver;
  constructor() {
    this.observer = new IntersectionObserver(
      (entries) => {
        const ids = new Set(this.activeIds());
        for (const entry of entries) {
          const id = (entry.target as HTMLElement).dataset["itemId"];
          if (id) {
            if (entry.isIntersecting) ids.add(id);
            else ids.delete(id);
          }
        }
        this.activeIds.set(ids);
        this.viewportChanged.emit([...ids]);
      },
      { rootMargin: "224px 0px", threshold: 0 },
    );
    effect((onCleanup) => {
      const elements = this.elements();
      this.activeIds.set(new Set());
      this.viewportChanged.emit([]);
      for (const element of elements)
        this.observer.observe(element.nativeElement);
      onCleanup(() => {
        for (const element of elements)
          this.observer.unobserve(element.nativeElement);
      });
    });
  }
  ngOnDestroy(): void {
    this.observer.disconnect();
  }
}
