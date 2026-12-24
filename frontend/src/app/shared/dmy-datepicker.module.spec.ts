import {
  EnvironmentInjector,
  createEnvironmentInjector,
  importProvidersFrom,
} from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { NbDateService } from "@nebular/theme";
import { DmyDateService } from "./dmy-date.service";
import { DmyDatepickerModule } from "./dmy-datepicker.module";

describe("Date pickers use the Vietnamese date service on every page", () => {
  it("is not replaced by Nebular's native service in a lazy page (FR-16, FR-29)", () => {
    const injector = createEnvironmentInjector(
      [importProvidersFrom(DmyDatepickerModule)],
      TestBed.inject(EnvironmentInjector),
    );
    expect(injector.get(NbDateService)).toBeInstanceOf(DmyDateService);
    injector.destroy();
  });
});
