import { ApplicationConfig, importProvidersFrom } from "@angular/core";
import { provideHttpClient, withFetch } from "@angular/common/http";
import { provideAnimationsAsync } from "@angular/platform-browser/animations/async";
import { provideRouter, withInMemoryScrolling } from "@angular/router";
import { NbDialogModule, NbSidebarModule, NbThemeModule } from "@nebular/theme";
import { routes } from "./app.routes";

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
    ),
  ],
};
