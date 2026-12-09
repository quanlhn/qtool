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
import { NbButtonModule } from "@nebular/theme";
import { RouterLink } from "@angular/router";

@Pipe({ name: "svgBytes", pure: true })
export class SvgBytesPipe implements PipeTransform {
  transform(size: number): string {
    return size < 1024 ? size + " B" : (size / 1024).toFixed(1) + " KB";
  }
}
@Component({
  selector: "app-svg-grid",
  imports: [SvgThumbnailComponent, SvgBytesPipe, NbButtonModule, RouterLink],
  template: `<div class="grid">
    @for (card of cards(); track card.item.id) {
      <article #cardElement [attr.data-item-id]="card.item.id">
        <app-svg-thumbnail
          [itemId]="card.item.id"
          [name]="card.item.originalName"
          [active]="card.active"
        />
        <p class="name">{{ card.item.originalName }}</p>
        <p>{{ card.item.sizeBytes | svgBytes }}</p>
        <a
          [routerLink]="'/tools/svg-editor'"
          [queryParams]="{ item: card.item.id }"
          [attr.aria-label]="'Chỉnh sửa ' + card.item.originalName"
          >Chỉnh sửa</a
        >
        <button
          nbButton
          type="button"
          [disabled]="mutationBusy()"
          [attr.data-remove-id]="card.item.id"
          [attr.aria-label]="'Bỏ ' + card.item.originalName"
          (click)="removeRequested.emit(card.item.id)"
        >
          Bỏ mục
        </button>
      </article>
    }
  </div>`,
  styles: [
    `
      .grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(min(100%, 160px), 1fr));
        gap: var(--pt-space-4);
      }
      article {
        padding: var(--pt-space-4);
        border: 1px solid var(--pt-border);
        border-radius: var(--pt-radius);
        min-width: 0;
      }
      .name {
        overflow-wrap: anywhere;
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
