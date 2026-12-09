import { TestBed } from "@angular/core/testing";
import { Component, input, importProvidersFrom } from "@angular/core";
import { NbThemeModule } from "@nebular/theme";
import { provideRouter } from "@angular/router";
import { SvgGridComponent } from "./svg-grid.component";
import { SvgThumbnailComponent } from "./svg-thumbnail.component";
import { COLLECTION_ID } from "../models/svg-library.models";

@Component({ selector: "app-svg-thumbnail", template: "" })
class ThumbnailStub {
  itemId = input("");
  name = input("");
  active = input(false);
}

describe("FR-06 shared viewport observer", () => {
  afterEach(() => vi.unstubAllGlobals());
  it("observes cards once and publishes active IDs with one-row overscan", async () => {
    let callback!: IntersectionObserverCallback;
    const observe = vi.fn(),
      disconnect = vi.fn(),
      unobserve = vi.fn();
    const constructor = vi.fn(function (fn: IntersectionObserverCallback) {
      callback = fn;
      return { observe, disconnect, unobserve };
    });
    vi.stubGlobal("IntersectionObserver", constructor);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        importProvidersFrom(NbThemeModule.forRoot({ name: "default" })),
      ],
    });
    TestBed.overrideComponent(SvgGridComponent, {
      remove: { imports: [SvgThumbnailComponent] },
      add: { imports: [ThumbnailStub] },
    });
    const fixture = TestBed.createComponent(SvgGridComponent);
    fixture.componentRef.setInput("items", [
      {
        id: "a",
        collectionId: COLLECTION_ID,
        originalName: "arrow.svg",
        normalizedName: "arrow.svg",
        sizeBytes: 5,
        createdAt: 1,
        policyVersion: 1,
        thumbnailVersion: 1,
      },
    ]);
    const published = vi.fn();
    fixture.componentInstance.viewportChanged.subscribe(published);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(constructor).toHaveBeenCalledOnce();
    expect(observe).toHaveBeenCalledOnce();
    const target = fixture.nativeElement.querySelector("article");
    callback(
      [{ target, isIntersecting: true } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    );
    fixture.detectChanges();
    expect(published).toHaveBeenLastCalledWith(["a"]);
    callback(
      [{ target, isIntersecting: false } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    );
    expect(published).toHaveBeenLastCalledWith([]);
    fixture.destroy();
    expect(disconnect).toHaveBeenCalledOnce();
  });
});
