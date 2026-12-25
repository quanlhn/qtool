import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  effect,
  inject,
} from "@angular/core";
import {
  ActivatedRoute,
  CanDeactivateFn,
  Router,
  RouterLink,
} from "@angular/router";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { NbButtonModule, NbInputModule } from "@nebular/theme";
import { ToolPageComponent } from "../../shared/tool-page.component";
import { ErrorMessageComponent } from "../../shared/error-message.component";
import { ConfirmationService } from "../../shared/confirmation-dialog.component";
import { SvgIndexedDbRepository } from "../svg-library/storage/svg-indexeddb.repository";
import {
  SVG_DB_NAME,
  SVG_DIAGNOSTICS,
  SVG_IDB_FACTORY,
  SVG_STORAGE_HOOKS,
  SVG_EDITOR_SOURCE_READER,
} from "../svg-library/storage/svg-storage.tokens";
import { SvgEditorManagement } from "./svg-editor.management";
@Component({
  selector: "app-svg-editor-page",
  imports: [
    ToolPageComponent,
    ErrorMessageComponent,
    NbButtonModule,
    NbInputModule,
    RouterLink,
  ],
  providers: [
    {
      provide: SvgIndexedDbRepository,
      useFactory: () =>
        new SvgIndexedDbRepository(
          inject(SVG_IDB_FACTORY),
          inject(SVG_DB_NAME),
          inject(SVG_DIAGNOSTICS),
          inject(SVG_STORAGE_HOOKS),
        ),
    },
    { provide: SVG_EDITOR_SOURCE_READER, useExisting: SvgIndexedDbRepository },
    {
      provide: SvgEditorManagement,
      useFactory: () => new SvgEditorManagement(inject(SvgIndexedDbRepository)),
    },
  ],
  templateUrl: "./svg-editor-page.component.html",
  styleUrl: "./svg-editor-page.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SvgEditorPageComponent implements OnDestroy {
  readonly state = inject(SvgEditorManagement);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private confirm = inject(ConfirmationService);
  private attempt = 0;
  readonly colours = [
    { property: "fill", label: "Màu tô (fill)" },
    { property: "stroke", label: "Màu nét (stroke)" },
  ] as const;
  /** The colour input only takes #rrggbb; names, none and gradients show as black there. */
  hex(value: string): string {
    const v = value.trim().toLowerCase();
    if (/^#[0-9a-f]{6}$/.test(v)) return v;
    return /^#[0-9a-f]{3}$/.test(v)
      ? "#" + [...v.slice(1)].map((c) => c + c).join("")
      : "#000000";
  }
  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      void this.querySource(params.get("item"));
    });
    effect((onCleanup) => {
      if (!this.state.dirty()) return;
      const handler = (event: BeforeUnloadEvent) => {
        event.preventDefault();
        event.returnValue = "";
      };
      window.addEventListener("beforeunload", handler);
      onCleanup(() => window.removeEventListener("beforeunload", handler));
    });
  }
  async canLeave(): Promise<boolean> {
    return (
      !this.state.dirty() ||
      this.confirm.ask(
        "Rời bản đang chỉnh?",
        "Bản chỉnh chưa xuất hoặc lưu. Bạn muốn tiếp tục rời trang?",
        "Rời trang",
        "Ở lại",
      )
    );
  }
  private async querySource(id: string | null): Promise<void> {
    if (id === this.state.sourceId()) return;
    const attempt = ++this.attempt;
    if (this.state.busy()) {
      if (this.state.opening()) this.state.cancelOpening();
      else {
        await this.restoreUrl();
        return;
      }
    }
    if (this.state.xml() && !(await this.canLeave())) {
      await this.restoreUrl();
      return;
    }
    if (attempt !== this.attempt) return;
    if (!id) {
      this.state.reset();
      return;
    }
    const success = await this.state.loadSource(id);
    if (!success && this.state.xml() && attempt === this.attempt)
      await this.restoreUrl();
  }
  private restoreUrl(): Promise<boolean> {
    return this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { item: this.state.sourceId() },
      replaceUrl: true,
    });
  }
  async picked(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    input.value = "";
    if (!file || this.state.busy() || !(await this.canLeave())) return;
    if (await this.state.openFile(file)) await this.restoreUrl();
  }
  apply(property: string, value: string): void {
    void this.state.change(() =>
      this.state.documents.property(
        this.state.xml(),
        this.state.selectionKey(),
        property,
        value,
      ),
    );
  }
  resize(dimension: "width" | "height", value: string): void {
    void this.state.change(() =>
      this.state.documents.resize(
        this.state.xml(),
        dimension,
        value,
        this.state.lock(),
      ),
    );
  }
  retry(): void {
    const id = this.route.snapshot.queryParamMap.get("item");
    if (id) void this.state.loadSource(id);
  }
  ngOnDestroy(): void {
    this.attempt++;
    this.state.destroy();
  }
}
export const svgUnsavedChangesGuard: CanDeactivateFn<SvgEditorPageComponent> = (
  component,
) => component.canLeave();
