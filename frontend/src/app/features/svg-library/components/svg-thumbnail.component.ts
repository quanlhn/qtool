import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  signal,
} from "@angular/core";
import { SvgThumbnailQueue } from "../services/svg-thumbnail-queue";
import { ErrorMessageComponent } from "../../../shared/error-message.component";

@Component({
  selector: "app-svg-thumbnail",
  imports: [ErrorMessageComponent],
  template: `@if (url()) {
      <img
        [src]="url()"
        [alt]="name()"
        width="128"
        height="128"
        (error)="imageFailed()"
      />
    } @else if (failed()) {
      <app-error-message
        message="Không tải được ảnh xem trước."
        [retryable]="true"
        (retry)="retry()"
      />
    } @else {
      <div class="placeholder" aria-hidden="true">SVG</div>
    }`,
  styles: [
    `
      :host {
        display: block;
        min-height: 128px;
      }
      img {
        display: block;
        margin: auto;
        max-width: 100%;
        object-fit: contain;
      }
      .placeholder {
        height: 128px;
        display: grid;
        place-items: center;
        color: var(--text-hint-color);
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SvgThumbnailComponent {
  readonly itemId = input.required<string>();
  readonly name = input.required<string>();
  readonly active = input(false);
  readonly url = signal("");
  readonly failed = signal(false);
  private readonly retryVersion = signal(0);
  private readonly queue = inject(SvgThumbnailQueue);
  constructor() {
    effect((onCleanup) => {
      const id = this.itemId(),
        active = this.active();
      this.retryVersion();
      let disposed = false,
        objectUrl = "";
      this.url.set("");
      this.failed.set(false);
      const job = active ? this.queue.load(id) : undefined;
      onCleanup(() => {
        disposed = true;
        job?.cancel();
        if (objectUrl) URL.revokeObjectURL(objectUrl);
      });
      if (!job) return;
      void job.promise
        .then((record) => {
          if (disposed || !record) return;
          if (
            record.mimeType !== "image/png" ||
            record.blob.type !== "image/png"
          )
            throw new Error("preview");
          objectUrl = URL.createObjectURL(record.blob);
          this.url.set(objectUrl);
        })
        .catch(() => {
          if (!disposed) this.failed.set(true);
        });
    });
  }
  retry(): void {
    this.retryVersion.update((value) => value + 1);
  }
  imageFailed(): void {
    this.failed.set(true);
    this.url.set("");
  }
}
