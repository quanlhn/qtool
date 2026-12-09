import { ChangeDetectionStrategy, Component } from "@angular/core";
import { AppLayoutComponent } from "./layout/app-layout.component";

@Component({
  selector: "app-root",
  imports: [AppLayoutComponent],
  template: "<app-layout />",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent {}
