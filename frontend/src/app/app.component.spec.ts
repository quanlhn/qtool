import { importProvidersFrom } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideNoopAnimations } from "@angular/platform-browser/animations";
import { Router, provideRouter } from "@angular/router";
import { NbDialogModule, NbSidebarModule, NbThemeModule } from "@nebular/theme";
import { AppComponent } from "./app.component";
import { routes } from "./app.routes";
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
        'nav[aria-label="Điều hướng chính"] a, nav[aria-label="Điều hướng chính"] button',
      ),
    ).toHaveLength(17);
    expect(root.querySelector("nb-layout-header #tool-search")).not.toBeNull();
    expect(root.querySelector("main #tool-search")).toBeNull();
    const svgLink = root.querySelector<HTMLAnchorElement>(
      'nav a[aria-label="Thư viện SVG"]',
    );
    expect(svgLink?.getAttribute("href")).toBe("/tools/svg-library");
    expect(svgLink?.getAttribute("title")).toBe("Thư viện SVG");
    expect(svgLink?.getAttribute("aria-current")).toBeNull();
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
