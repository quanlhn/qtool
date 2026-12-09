import { TestBed } from "@angular/core/testing";
import { importProvidersFrom } from "@angular/core";
import { NbThemeModule } from "@nebular/theme";
import { CopyCodeComponent } from "./copy-code.component";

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
});
