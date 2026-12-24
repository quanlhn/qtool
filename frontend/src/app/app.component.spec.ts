import { importProvidersFrom } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideNoopAnimations } from "@angular/platform-browser/animations";
import { Router, provideRouter } from "@angular/router";
import { NbDialogModule, NbSidebarModule, NbThemeModule } from "@nebular/theme";
import { AppComponent } from "./app.component";
import { routes } from "./app.routes";
import { TOOL_CATALOG } from "./core/catalog/tool-catalog";
import { provideHttpClient } from "@angular/common/http";
import { provideHttpClientTesting } from "@angular/common/http/testing";

describe("FR-01 public shell foundation", () => {
  beforeEach(async () => {
    vi.spyOn(window, "scrollTo").mockImplementation(() => undefined);
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [
        provideRouter(routes),
        provideNoopAnimations(),
        provideHttpClient(),
        provideHttpClientTesting(),
        importProvidersFrom(
          NbThemeModule.forRoot({ name: "default" }),
          NbSidebarModule.forRoot(),
          NbDialogModule.forRoot(),
        ),
      ],
    }).compileComponents();
  });

  it("opens the public catalog and keeps navigation named when compacted", async () => {
    const fixture = TestBed.createComponent(AppComponent);
    await TestBed.inject(Router).navigateByUrl("/");
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector("h1")?.textContent).toBe("Personal Toolbox");
    // Groups follow ToolGroup order: "Cá nhân" first, so the first card is the home tool.
    expect(root.querySelector("main a")?.getAttribute("href")).toBe("/");
    const toggle = root.querySelector<HTMLButtonElement>(
      'button[aria-controls="app-navigation"]',
    );
    expect(toggle?.getAttribute("aria-expanded")).toBe("true");
    toggle?.click();
    await fixture.whenStable();
    expect(toggle?.getAttribute("aria-expanded")).toBe("false");
    expect(
      root.querySelector('nav a[aria-label="Trang chủ"]')?.getAttribute("href"),
    ).toBe("/");
    expect(
      root.querySelectorAll(
        'nav[aria-label="Điều hướng chính"] .navigation-link',
      ),
    ).toHaveLength(TOOL_CATALOG.length);
    expect(root.querySelector("nb-layout-header #tool-search")).not.toBeNull();
    expect(root.querySelector("main #tool-search")).toBeNull();
    const svgLink = root.querySelector<HTMLAnchorElement>(
      'nav a[aria-label="Thư viện SVG"]',
    );
    expect(svgLink?.getAttribute("href")).toBe("/tools/svg-library");
    expect(svgLink?.getAttribute("title")).toBe("Thư viện SVG");
    expect(svgLink?.getAttribute("aria-current")).toBeNull();
  });

  it("FR-01-N08: folds a group with its heading button and unfolds it when one of its tools opens", async () => {
    localStorage.clear();
    const fixture = TestBed.createComponent(AppComponent);
    await TestBed.inject(Router).navigateByUrl("/");
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const toggle = root.querySelector<HTMLButtonElement>(
      'button[aria-controls="navigation-time"]',
    )!;
    const list = root.querySelector<HTMLElement>("#navigation-time")!;
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    toggle.click();
    await fixture.whenStable();
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(list.hidden).toBe(true);
    await TestBed.inject(Router).navigateByUrl("/tools/bmi");
    await fixture.whenStable();
    expect(list.hidden).toBe(true);
    await TestBed.inject(Router).navigateByUrl("/tools/epoch");
    await fixture.whenStable();
    expect(list.hidden).toBe(false);
    localStorage.clear();
  });

  it("FR-01-N07: the skip link focuses the page without leaving it", async () => {
    const fixture = TestBed.createComponent(AppComponent);
    document.body.append(fixture.nativeElement);
    await TestBed.inject(Router).navigateByUrl("/tools/epoch");
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement,
      click = new MouseEvent("click", { bubbles: true, cancelable: true });
    root.querySelector<HTMLElement>(".skip-link")!.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
    expect(document.activeElement?.id).toBe("main-content");
    expect(TestBed.inject(Router).url).toBe("/tools/epoch");
  });

  it("FR-01-N09: a compact menu names every icon and has its own expand button", async () => {
    const fixture = TestBed.createComponent(AppComponent);
    document.body.append(fixture.nativeElement);
    await TestBed.inject(Router).navigateByUrl("/");
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement,
      toggle = root.querySelector<HTMLButtonElement>(
        'button[aria-controls="app-navigation"]',
      )!;
    expect(root.querySelector(".navigation-expand")).toBeNull();
    toggle.click();
    await fixture.whenStable();
    const items = Array.from(
      root.querySelectorAll<HTMLElement>(".navigation-link"),
    );
    expect(items).toHaveLength(TOOL_CATALOG.length);
    for (const item of items) {
      expect(item.getAttribute("aria-label")).toBeTruthy();
      expect(item.title).toBe(item.getAttribute("aria-label"));
    }
    const expand = root.querySelector<HTMLButtonElement>(".navigation-expand")!;
    expect(expand.textContent).toContain("Mở rộng");
    expand.click();
    await fixture.whenStable();
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(document.activeElement).toBe(toggle);
    expect(root.querySelector(".navigation-expand")).toBeNull();
  });

  it("opens an unknown deep link inside the common page frame", async () => {
    const fixture = TestBed.createComponent(AppComponent);
    await TestBed.inject(Router).navigateByUrl("/missing");
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector("main app-tool-page h1")?.textContent).toBe(
      "Không tìm thấy trang",
    );
    expect(root.querySelector("main a")?.getAttribute("href")).toBe("/");
  });
});
