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

  it("works from the keyboard: Ctrl+K, arrows, Enter opens the chosen tool, leaving closes the list", async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        importProvidersFrom(NbThemeModule.forRoot({ name: "default" })),
      ],
    });
    const fixture = TestBed.createComponent(HeaderToolSearchComponent),
      root = fixture.nativeElement as HTMLElement,
      after = document.body.appendChild(document.createElement("button"));
    document.body.append(root);
    fixture.detectChanges();
    const nav = vi
        .spyOn(TestBed.inject(Router), "navigateByUrl")
        .mockResolvedValue(true),
      input = root.querySelector("input")!,
      key = async (name: string, target: EventTarget = input, init = {}) => {
        target.dispatchEvent(
          new KeyboardEvent("keydown", { key: name, bubbles: true, ...init }),
        );
        await fixture.whenStable();
      },
      chosen = () =>
        root.querySelector('[aria-selected="true"]')?.querySelector(".name")
          ?.textContent;
    await key("k", document, { ctrlKey: true });
    expect(document.activeElement).toBe(input);
    expect(input.getAttribute("aria-expanded")).toBe("true");
    // Nothing is chosen yet, so Enter in the empty box stays on the page.
    await key("Enter");
    expect(nav).not.toHaveBeenCalled();
    input.value = "màu";
    input.dispatchEvent(new Event("input"));
    await fixture.whenStable();
    expect(chosen()).toBe("Màu sắc");
    expect(input.getAttribute("aria-activedescendant")).toBe(
      "tool-option-color-tools",
    );
    await key("ArrowDown");
    expect(chosen()).toBe("Mẫu HTML/CSS");
    await key("ArrowUp");
    await key("Enter");
    expect(nav).toHaveBeenCalledWith("/tools/color-tools");
    await key("ArrowDown");
    expect(root.querySelector(".search-results")).not.toBeNull();
    after.focus();
    await fixture.whenStable();
    expect(root.querySelector(".search-results")).toBeNull();
    after.remove();
    fixture.destroy();
  });
});
