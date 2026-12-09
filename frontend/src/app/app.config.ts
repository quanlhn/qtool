import { ApplicationConfig, importProvidersFrom } from "@angular/core";
import { provideHttpClient, withFetch } from "@angular/common/http";
import { provideAnimationsAsync } from "@angular/platform-browser/animations/async";
import { provideRouter, withInMemoryScrolling } from "@angular/router";
import {
  NbDatepickerModule,
  NbDateService,
  NbDialogModule,
  NbSidebarModule,
  NbThemeModule,
  NbTimepickerModule,
} from "@nebular/theme";
import { routes } from "./app.routes";
import { DmyDateService } from "./shared/dmy-date.service";

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(
      routes,
      withInMemoryScrolling({ scrollPositionRestoration: "enabled" }),
    ),
    provideAnimationsAsync(),
    provideHttpClient(withFetch()),
    importProvidersFrom(
      NbThemeModule.forRoot({ name: "default" }),
      NbSidebarModule.forRoot(),
      NbDialogModule.forRoot(),
      // Native date service: Nebular date/time pickers without an extra date library.
      NbDatepickerModule.forRoot(),
      NbTimepickerModule.forRoot({ twelveHoursFormat: false }),
    ),
    { provide: NbDateService, useClass: DmyDateService },
  ],
};
