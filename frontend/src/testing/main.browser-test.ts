import { bootstrapApplication } from "@angular/platform-browser";
import { AppComponent } from "../app/app.component";
import { appConfig } from "../app/app.config";
import { svgLibraryTestProviders } from "./svg-library-test.providers";

bootstrapApplication(AppComponent, {
  ...appConfig,
  providers: [...appConfig.providers, ...svgLibraryTestProviders()],
}).catch(() => console.error("Không thể khởi động bản kiểm thử."));
