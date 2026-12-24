import { importProvidersFrom } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import { NbThemeModule } from "@nebular/theme";
import { READY_TOOLS } from "../core/catalog/tool-catalog";
import { HeaderToolSearchComponent } from "./header-tool-search.component";
describe("FR-01-N07 header search", () => {
  it("filters at the header without navigating and clears while retaining input focus", async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        importProvidersFrom(NbThemeModule.forRoot({ name: "default" })),
      ],
    });
    const fixture = TestBed.createComponent(HeaderToolSearchComponent);
    fixture.detectChanges();
    const router = TestBed.inject(Router),
      nav = vi.spyOn(router, "navigateByUrl");
    const input = fixture.nativeElement.querySelector(
      "input",
    ) as HTMLInputElement;
    input.focus();
    input.value = "BIEU TUONG";
    input.dispatchEvent(new Event("input"));
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelectorAll("a")).toHaveLength(1);
    expect(fixture.nativeElement.querySelector("a").getAttribute("href")).toBe(
      "/tools/svg-library",
    );
    expect(nav).not.toHaveBeenCalled();
    fixture.nativeElement.querySelector("button").click();
    await fixture.whenStable();
    expect(document.activeElement).toBe(input);
    expect(fixture.nativeElement.querySelectorAll("a")).toHaveLength(
      READY_TOOLS.length,
    );
    fixture.destroy();
  });
});
