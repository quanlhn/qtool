import { TestBed } from "@angular/core/testing";
import { importProvidersFrom } from "@angular/core";
import { NbThemeModule } from "@nebular/theme";
import { FileDropZoneComponent } from "./file-drop-zone.component";

describe("Shared file drop zone", () => {
  it("applies accept/multiple/label inputs and emits every selected file for the caller to validate", () => {
    TestBed.configureTestingModule({
      providers: [
        importProvidersFrom(NbThemeModule.forRoot({ name: "default" })),
      ],
    });
    const fixture = TestBed.createComponent(FileDropZoneComponent);
    fixture.componentRef.setInput("accept", "image/png,image/jpeg,image/webp");
    fixture.componentRef.setInput("buttonLabel", "Chọn ảnh");
    fixture.detectChanges();
    const input = fixture.nativeElement.querySelector(
      "input",
    ) as HTMLInputElement;
    expect(input.accept).toBe("image/png,image/jpeg,image/webp");
    expect(input.multiple).toBe(false);
    expect(
      fixture.nativeElement.querySelector("button").textContent.trim(),
    ).toBe("Chọn ảnh");
    const emit = vi.fn();
    fixture.componentInstance.filesSelected.subscribe(emit);
    const files = [new File(["a"], "a.png"), new File(["b"], "b.png")];
    Object.defineProperty(input, "files", { configurable: true, value: files });
    input.dispatchEvent(new Event("change"));
    expect(emit).toHaveBeenCalledWith(files);
  });
});
