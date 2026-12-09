import { TestBed } from "@angular/core/testing";
import { importProvidersFrom } from "@angular/core";
import { NbThemeModule } from "@nebular/theme";
import { SvgLibraryPageComponent } from "./svg-library-page.component";
import { SvgLibraryManagement } from "./svg-library.management";
import { SvgGridComponent } from "./components/svg-grid.component";
import { SVG_INDEX_REPOSITORY } from "./storage/svg-storage.tokens";
import { SvgImportService } from "./services/svg-import.service";
import { COLLECTION_ID } from "./models/svg-library.models";
import { SvgSyncManagement } from "./sync/svg-sync.management";
import { provideHttpClient } from "@angular/common/http";
import { provideHttpClientTesting } from "@angular/common/http/testing";
import { provideRouter } from "@angular/router";

describe("FR-06-L08/L10 mutation controls and focus", () => {
  it("labels invalid names and moves focus after deleting one duplicate, then the final card", async () => {
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    TestBed.configureTestingModule({
      providers: [
        importProvidersFrom(NbThemeModule.forRoot({ name: "default" })),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
      ],
    });
    const collection = { id: COLLECTION_ID, name: "Icons", updatedAt: 1 };
    const metadata = ["a", "b"].map((id) => ({
      id,
      collectionId: COLLECTION_ID,
      originalName: "arrow.svg",
      normalizedName: "arrow.svg",
      sizeBytes: 4,
      createdAt: 1,
      policyVersion: 1 as const,
      thumbnailVersion: 1 as const,
    }));
    const repo = {
      loadSnapshot: async () => ({ collection, metadata }),
      ensureDefaultCollection: async () => collection,
      renameCollection: async (_id: string, name: string) => ({
        ...collection,
        name,
      }),
      removeItem: vi.fn(async () => undefined),
    };
    const state = new SvgLibraryManagement(
      repo,
      new SvgImportService(
        { validate: vi.fn() },
        { create: vi.fn() },
        { commitItem: vi.fn() },
      ),
    );
    TestBed.overrideComponent(SvgLibraryPageComponent, {
      set: {
        providers: [
          { provide: SvgLibraryManagement, useValue: state },
          { provide: SVG_INDEX_REPOSITORY, useValue: repo },
          {
            provide: SvgSyncManagement,
            useFactory: () => new SvgSyncManagement({ readOriginal: vi.fn() }),
          },
        ],
      },
    });
    TestBed.overrideComponent(SvgGridComponent, {
      set: {
        template: `@for(item of items(); track item.id) { <button [attr.data-remove-id]="item.id" (click)="removeRequested.emit(item.id)">Bỏ {{item.originalName}}</button> }`,
      },
    });
    const fixture = TestBed.createComponent(SvgLibraryPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    state.collectionNameDraft.set("   ");
    await state.renameCollection();
    fixture.detectChanges();
    expect(
      root.querySelector("#collection-name")?.getAttribute("aria-describedby"),
    ).toBe("collection-name-error");
    expect(root.querySelector("#collection-name-error")?.textContent).toContain(
      "không được để trống",
    );
    root.querySelector<HTMLButtonElement>('[data-remove-id="a"]')!.click();
    await fixture.whenStable();
    expect(root.querySelector('[data-remove-id="a"]')).toBeNull();
    expect(document.activeElement?.getAttribute("data-remove-id")).toBe("b");
    root.querySelector<HTMLButtonElement>('[data-remove-id="b"]')!.click();
    await fixture.whenStable();
    expect(document.activeElement?.hasAttribute("data-collection-region")).toBe(
      true,
    );
    fixture.destroy();
    vi.unstubAllGlobals();
  });
});
