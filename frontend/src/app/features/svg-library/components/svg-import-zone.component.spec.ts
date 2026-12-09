import { TestBed } from "@angular/core/testing";
import { importProvidersFrom } from "@angular/core";
import { NbThemeModule } from "@nebular/theme";
import { SvgImportZoneComponent } from "./svg-import-zone.component";

describe("FR-06 accessible file selection", () => {
  it("shares picker/drop output, clears input for reselection, ignores cancellation and busy drops", () => {
    TestBed.configureTestingModule({
      providers: [
        importProvidersFrom(NbThemeModule.forRoot({ name: "default" })),
      ],
    });
    const fixture = TestBed.createComponent(SvgImportZoneComponent);
    fixture.detectChanges();
    const emit = vi.fn();
    fixture.componentInstance.filesSelected.subscribe(emit);
    const input = fixture.nativeElement.querySelector(
      "input",
    ) as HTMLInputElement;
    const files = [new File(["a"], "arrow.svg"), new File(["b"], "arrow.svg")];
    Object.defineProperty(input, "files", { configurable: true, value: files });
    input.dispatchEvent(new Event("change"));
    expect(emit).toHaveBeenCalledWith(files);
    expect(input.value).toBe("");
    Object.defineProperty(input, "files", { value: [] });
    input.dispatchEvent(new Event("change"));
    expect(emit).toHaveBeenCalledTimes(1);
    const drop = () => {
      const event = new Event("drop", { cancelable: true });
      Object.defineProperty(event, "dataTransfer", { value: { files } });
      fixture.nativeElement.querySelector(".drop-zone").dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
    };
    drop();
    expect(emit).toHaveBeenCalledTimes(2);
    fixture.componentRef.setInput("busy", true);
    fixture.detectChanges();
    drop();
    expect(emit).toHaveBeenCalledTimes(2);
    expect(input.disabled).toBe(true);
  });
});
