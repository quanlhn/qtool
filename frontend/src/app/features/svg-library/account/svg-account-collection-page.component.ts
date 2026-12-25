import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  computed,
  inject,
  signal,
} from "@angular/core";
import { DecimalPipe } from "@angular/common";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { NbButtonModule, NbInputModule } from "@nebular/theme";
import { normalizeCatalogText } from "../../../core/catalog/catalog-search";
import { ToolPageComponent } from "../../../shared/tool-page.component";
import { ErrorMessageComponent } from "../../../shared/error-message.component";
import { ApiError } from "../../../core/api/api-client.service";
import { SvgSafetyService } from "../services/svg-safety.service";
import { SvgRasterService } from "../services/svg-raster.service";
import {
  AccountCollection,
  AccountItem,
  SvgSyncService,
} from "../sync/svg-sync.service";

const PAGE = 60;
type Preview = { readonly url?: string; readonly failed?: boolean };

/**
 * An account collection on any device (FR-06-S05/S06): metadata first, item bytes only for shown previews and downloads.
 * Bytes stay in page memory; previews only after the existing SVG safety check, rendered as PNG.
 */
@Component({
  selector: "app-svg-account-collection-page",
  imports: [
    ToolPageComponent,
    ErrorMessageComponent,
    NbButtonModule,
    NbInputModule,
    RouterLink,
    DecimalPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-tool-page
    [title]="collection()?.name ?? 'Bộ SVG trong tài khoản'"
  >
    <a pageActions nbButton routerLink="/tools/svg-library">Thư viện SVG</a>
    @switch (status()) {
      @case ("loading") {
        <p role="status">Đang mở bộ trong tài khoản…</p>
      }
      @case ("error") {
        <app-error-message
          [message]="error()"
          [retryable]="true"
          (retry)="load()"
        />
      }
      @default {
        <p>
          {{ items().length }} icon ·
          {{ (collection()?.totalBytes ?? 0) / 1024 | number: "1.0-1" }} KB
        </p>
        <div class="filter">
          <label for="account-svg-filter">Lọc theo tên tệp</label>
          <input
            #f
            id="account-svg-filter"
            nbInput
            type="search"
            [value]="query()"
            (input)="setQuery(f.value)"
          />
          <button nbButton type="button" (click)="setQuery(''); f.focus()">
            Xóa bộ lọc
          </button>
          <p role="status" data-filter-count>
            {{ visible().length }} / {{ items().length }} icon
          </p>
        </div>
        @if (actionError()) {
          <app-error-message [message]="actionError()" />
        }
        @if (visible().length) {
          <ul class="grid">
            @for (item of shown(); track item.id) {
              <li class="card" [attr.data-item-id]="item.id">
                <div class="preview">
                  @if (previews()[item.id]?.url) {
                    <img
                      [src]="previews()[item.id]!.url"
                      alt=""
                      width="96"
                      height="96"
                    />
                  } @else if (previews()[item.id]?.failed) {
                    <span>Không xem trước được</span>
                  } @else {
                    <span>Đang tải…</span>
                  }
                </div>
                <p class="name">{{ item.name }}</p>
                <p>{{ item.sizeBytes / 1024 | number: "1.0-1" }} KB</p>
                <button
                  nbButton
                  size="small"
                  type="button"
                  [attr.aria-label]="'Tải xuống ' + item.name"
                  (click)="download(item)"
                >
                  Tải xuống
                </button>
              </li>
            }
          </ul>
          @if (shown().length < visible().length) {
            <button nbButton type="button" (click)="more()">Hiện thêm</button>
          }
        } @else if (items().length) {
          <p data-filter-empty>Không có tệp khớp bộ lọc.</p>
        } @else {
          <p data-empty>Bộ này chưa có mục nào.</p>
        }
      }
    }
  </app-tool-page>`,
  styles: [
    `
      .filter {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: var(--pt-space-3);
        margin-block: var(--pt-space-4);
      }
      .filter input {
        min-width: 0;
        max-width: 100%;
      }
      .grid {
        list-style: none;
        padding: 0;
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(9rem, 1fr));
        gap: var(--pt-space-3);
      }
      .card {
        border: 1px solid var(--pt-border);
        border-radius: var(--pt-radius);
        padding: var(--pt-space-2);
        display: grid;
        gap: var(--pt-space-1);
        justify-items: start;
      }
      .preview {
        width: 96px;
        height: 96px;
        display: grid;
        place-items: center;
        font-size: 0.75rem;
        text-align: center;
      }
      .card p {
        margin: 0;
      }
      .name {
        overflow-wrap: anywhere;
        font-weight: 600;
      }
    `,
  ],
})
export class SvgAccountCollectionPageComponent implements OnDestroy {
  private readonly api = inject(SvgSyncService);
  private readonly safety = new SvgSafetyService();
  private readonly raster = new SvgRasterService();
  readonly id =
    inject(ActivatedRoute).snapshot.paramMap.get("collectionId") ?? "";
  readonly status = signal<"loading" | "ready" | "error">("loading");
  readonly error = signal("");
  readonly actionError = signal("");
  readonly collection = signal<AccountCollection | null>(null);
  readonly items = signal<readonly AccountItem[]>([]);
  readonly query = signal("");
  readonly limit = signal(PAGE);
  readonly previews = signal<Readonly<Record<string, Preview>>>({});
  readonly visible = computed(() => {
    const q = normalizeCatalogText(this.query()).trim();
    return this.items().filter((i) => normalizeCatalogText(i.name).includes(q));
  });
  readonly shown = computed(() => this.visible().slice(0, this.limit()));
  private readonly lifetime = new AbortController();
  private readonly urls: string[] = [];

  constructor() {
    void this.load();
  }

  async load(): Promise<void> {
    this.status.set("loading");
    try {
      const [collection, items] = await Promise.all([
        this.api.get(this.id),
        this.api.items(this.id),
      ]);
      this.collection.set(collection);
      this.items.set(items.filter((i) => i.committed));
      this.status.set("ready");
      void this.loadPreviews();
    } catch (error) {
      this.error.set(
        (error as ApiError).kind === "not-found"
          ? "Không tìm thấy bộ này trong tài khoản."
          : (error as ApiError).message,
      );
      this.status.set("error");
    }
  }

  setQuery(value: string): void {
    this.query.set(value);
    this.limit.set(PAGE);
    void this.loadPreviews();
  }

  more(): void {
    this.limit.update((n) => n + PAGE);
    void this.loadPreviews();
  }

  async download(item: AccountItem): Promise<void> {
    this.actionError.set("");
    try {
      const blob = await this.api.content(this.id, item.id);
      const url = URL.createObjectURL(
        new Blob([blob], { type: "application/octet-stream" }),
      );
      const link = Object.assign(document.createElement("a"), {
        href: url,
        download: item.name,
      });
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 0);
    } catch (error) {
      this.actionError.set((error as ApiError).message);
    }
  }

  /** Four at a time, only for items currently shown. */
  private async loadPreviews(): Promise<void> {
    const queue = this.shown().filter((item) => !this.previews()[item.id]);
    const worker = async () => {
      for (
        let item = queue.shift();
        item && !this.lifetime.signal.aborted;
        item = queue.shift()
      ) {
        if (this.previews()[item.id]) continue;
        this.setPreview(item.id, {});
        try {
          const blob = await this.api.content(this.id, item.id);
          const accepted = await this.safety.validate(
            new File([blob], item.name, { type: "image/svg+xml" }),
          );
          const png = await this.raster.create(
            accepted,
            128,
            this.lifetime.signal,
          );
          if (this.lifetime.signal.aborted) return;
          const url = URL.createObjectURL(png.blob);
          this.urls.push(url);
          this.setPreview(item.id, { url });
        } catch {
          this.setPreview(item.id, { failed: true });
        }
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
  }

  private setPreview(id: string, preview: Preview): void {
    this.previews.update((p) => ({ ...p, [id]: preview }));
  }

  ngOnDestroy(): void {
    this.lifetime.abort();
    this.urls.forEach((url) => URL.revokeObjectURL(url));
  }
}
