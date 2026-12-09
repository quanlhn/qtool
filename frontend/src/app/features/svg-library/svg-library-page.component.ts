import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  OnDestroy,
  afterNextRender,
  inject,
  signal,
  viewChild,
} from "@angular/core";
import { NbButtonModule, NbInputModule } from "@nebular/theme";
import { DecimalPipe } from "@angular/common";
import { Router, RouterLink } from "@angular/router";
import { AuthManagement } from "../../core/auth/auth.management";
import { SvgSyncManagement } from "./sync/svg-sync.management";
import { SvgOriginalReader } from "./storage/svg-storage.tokens";
import { SvgThumbnailQueue } from "./services/svg-thumbnail-queue";
import { ToolPageComponent } from "../../shared/tool-page.component";
import { ErrorMessageComponent } from "../../shared/error-message.component";
import { SvgImportZoneComponent } from "./components/svg-import-zone.component";
import { SvgImportResultsComponent } from "./components/svg-import-results.component";
import { SvgGridComponent } from "./components/svg-grid.component";
import { SvgLibraryManagement } from "./svg-library.management";
import { SvgItemMetadata } from "./models/svg-library.models";
import { SvgImportService } from "./services/svg-import.service";
import { SvgSafetyService } from "./services/svg-safety.service";
import { SvgThumbnailService } from "./services/svg-thumbnail.service";
import { SvgIndexedDbRepository } from "./storage/svg-indexeddb.repository";
import {
  SVG_DB_NAME,
  SVG_DIAGNOSTICS,
  SVG_IDB_FACTORY,
  SVG_INDEX_REPOSITORY,
  SVG_STORAGE_HOOKS,
} from "./storage/svg-storage.tokens";

@Component({
  selector: "app-svg-library-page",
  imports: [
    ToolPageComponent,
    ErrorMessageComponent,
    NbButtonModule,
    NbInputModule,
    SvgImportZoneComponent,
    SvgImportResultsComponent,
    SvgGridComponent,
    RouterLink,
    DecimalPipe,
  ],
  providers: [
    {
      provide: SVG_INDEX_REPOSITORY,
      useFactory: () =>
        new SvgIndexedDbRepository(
          inject(SVG_IDB_FACTORY),
          inject(SVG_DB_NAME),
          inject(SVG_DIAGNOSTICS),
          inject(SVG_STORAGE_HOOKS),
        ),
    },
    {
      provide: SvgSyncManagement,
      useFactory: () =>
        new SvgSyncManagement(
          inject(SVG_INDEX_REPOSITORY) as unknown as SvgOriginalReader,
        ),
    },
    {
      provide: SvgThumbnailQueue,
      useFactory: () => new SvgThumbnailQueue(inject(SVG_INDEX_REPOSITORY)),
    },
    {
      provide: SvgLibraryManagement,
      useFactory: () => {
        const repository = inject(SVG_INDEX_REPOSITORY);
        return new SvgLibraryManagement(
          repository,
          new SvgImportService(
            new SvgSafetyService(),
            new SvgThumbnailService(),
            repository,
          ),
        );
      },
    },
  ],
  templateUrl: "./svg-library-page.component.html",
  styleUrl: "./svg-library-page.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SvgLibraryPageComponent implements OnDestroy {
  readonly state = inject(SvgLibraryManagement);
  readonly zone = viewChild(SvgImportZoneComponent);
  readonly sync = inject(SvgSyncManagement);
  readonly auth = inject(AuthManagement);
  private readonly router = inject(Router);
  private readonly repository = inject(SVG_INDEX_REPOSITORY);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private pendingRemoval?: string;
  /** Result of the last copy/download, announced next to the filter count. */
  readonly itemMessage = signal("");
  private focusCandidates: string[] = [];
  constructor() {
    void this.state.load();
  }
  async remove(itemId: string): Promise<void> {
    if (this.state.locked()) return;
    const ids = this.state.visibleItems().map((item) => item.id),
      index = ids.indexOf(itemId);
    this.pendingRemoval = itemId;
    this.focusCandidates = [
      ...ids.slice(index + 1),
      ...ids.slice(0, index).reverse(),
    ];
    if (await this.state.removeItem(itemId)) this.focusAfterRemoval();
  }
  /** Copies the original SVG markup (as stored, not the thumbnail). */
  async copySvg(item: SvgItemMetadata): Promise<void> {
    try {
      if (!navigator.clipboard) throw new Error();
      const original = await this.reader().readOriginal(item.id);
      await navigator.clipboard.writeText(await original.blob.text());
      this.itemMessage.set("Đã sao chép mã SVG " + item.originalName + ".");
    } catch {
      this.itemMessage.set(
        "Không sao chép được " + item.originalName + ". Hãy thử tải tệp.",
      );
    }
  }
  /** Saves the original bytes under the original file name. */
  async downloadSvg(item: SvgItemMetadata): Promise<void> {
    try {
      const original = await this.reader().readOriginal(item.id);
      const url = URL.createObjectURL(
        new Blob([original.blob], { type: "image/svg+xml" }),
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = item.originalName;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url));
      this.itemMessage.set("");
    } catch {
      this.itemMessage.set("Không tải được " + item.originalName + ".");
    }
  }
  private reader(): SvgOriginalReader {
    return this.repository as unknown as SvgOriginalReader;
  }
  /** FR-06-S01/S02: guests are invited to log in and come back here; the local collection is untouched. */
  async saveToAccount(): Promise<void> {
    if (this.auth.state().status !== "authenticated") {
      void this.router.navigate(["/login"], {
        queryParams: { returnUrl: "/tools/svg-library" },
      });
      return;
    }
    const collection = this.state.collection();
    if (collection)
      await this.sync.save(
        collection.id,
        collection.name,
        this.state.metadata(),
      );
  }
  async retryMutation(): Promise<void> {
    if (await this.state.retryMutation()) {
      if (
        this.pendingRemoval &&
        !this.state.metadata().some((item) => item.id === this.pendingRemoval)
      )
        this.focusAfterRemoval();
    }
  }
  private focusAfterRemoval(): void {
    const candidates = this.focusCandidates;
    this.pendingRemoval = undefined;
    afterNextRender(
      () => {
        const root = this.host.nativeElement;
        const buttons = Array.from(
          root.querySelectorAll<HTMLButtonElement>("[data-remove-id]"),
        );
        const next = candidates
          .map((id) =>
            buttons.find((button) => button.dataset["removeId"] === id),
          )
          .find(Boolean);
        (
          next ?? root.querySelector<HTMLElement>("[data-collection-region]")
        )?.focus();
      },
      { injector: this.injector },
    );
  }
  ngOnDestroy(): void {
    this.state.destroy();
    if (this.repository instanceof SvgIndexedDbRepository)
      this.repository.close();
  }
}
