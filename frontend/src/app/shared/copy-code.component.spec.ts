import { TestBed } from "@angular/core/testing";
import { importProvidersFrom } from "@angular/core";
import { NbThemeModule } from "@nebular/theme";
import {
  CopyCodeComponent,
  MAX_SHOWN_CHARACTERS,
  MAX_SHOWN_LINES,
} from "./copy-code.component";

describe("FR-COM-02 truthful clipboard", () => {
  it("waits for confirmation, retains raw entity text and offers manual copy on rejection", async () => {
    TestBed.configureTestingModule({
      providers: [
        importProvidersFrom(NbThemeModule.forRoot({ name: "default" })),
      ],
    });
    const writeText = vi.fn().mockRejectedValue(new Error("denied"));
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    const fixture = TestBed.createComponent(CopyCodeComponent);
    fixture.componentRef.setInput("value", "&nbsp;");
    fixture.componentRef.setInput("label", "Entity");
    fixture.detectChanges();
    await fixture.componentInstance.copy();
    fixture.detectChanges();
    expect(writeText).toHaveBeenCalledWith("&nbsp;");
    expect(fixture.componentInstance.status()).toBe("error");
    expect(fixture.nativeElement.querySelector("textarea").value).toBe(
      "&nbsp;",
    );
    writeText.mockResolvedValue(undefined);
    await fixture.componentInstance.copy();
    expect(fixture.componentInstance.status()).toBe("copied");
    fixture.destroy();
    Reflect.deleteProperty(navigator, "clipboard");
  });
  it("shows a labelled preview of a long text but copies and downloads all of it (FR-18, FR-28)", async () => {
    TestBed.configureTestingModule({
      providers: [
        importProvidersFrom(NbThemeModule.forRoot({ name: "default" })),
      ],
    });
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    const fixture = TestBed.createComponent(CopyCodeComponent),
      element: HTMLElement = fixture.nativeElement,
      box = () => element.querySelector("textarea")!;
    const show = (value: string) => {
      fixture.componentRef.setInput("value", value);
      fixture.detectChanges();
    };
    fixture.componentRef.setInput("label", "JSON");
    const full = Array.from({ length: 50_000 }, (_, i) => "dòng " + i).join("\n");
    show(full);
    expect(box().value.split("\n")).toHaveLength(MAX_SHOWN_LINES + 1);
    expect(full.startsWith(box().value)).toBe(true);
    expect(box().getAttribute("aria-label")).toBe("JSON (bản xem trước)");
    expect(element.querySelector(".truncated")?.textContent).toContain(
      full.length.toLocaleString("vi-VN"),
    );
    await fixture.componentInstance.copy();
    expect(writeText).toHaveBeenLastCalledWith(full);

    const blobs: Blob[] = [];
    vi.stubGlobal("URL", {
      createObjectURL: (b: Blob) => (blobs.push(b), "blob:x"),
      revokeObjectURL: () => undefined,
    });
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => undefined);
    element.querySelector<HTMLButtonElement>(".download")!.click();
    expect(blobs[0].size).toBe(new TextEncoder().encode(full).length);
    click.mockRestore();
    vi.unstubAllGlobals();

    writeText.mockRejectedValue(new Error("denied"));
    await fixture.componentInstance.copy();
    expect(fixture.componentInstance.message()).toContain("Tải về toàn bộ");

    // One long line is cut inside the line, but not inside an emoji.
    show("a".repeat(MAX_SHOWN_CHARACTERS - 1) + "👋".repeat(10));
    expect(box().value).toBe("a".repeat(MAX_SHOWN_CHARACTERS - 1));
    show("a\nb");
    expect(box().value).toBe("a\nb");
    expect(element.querySelector(".truncated")).toBeNull();
    fixture.destroy();
    Reflect.deleteProperty(navigator, "clipboard");
  });
});
