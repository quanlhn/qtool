import { NgModule } from "@angular/core";
import { NbDateService, NbDatepickerModule } from "@nebular/theme";
import { DmyDateService } from "./dmy-date.service";

/**
 * NbDatepickerModule provides the native date service again, so a lazy page that imports it directly loses the
 * DmyDateService of app.config and fails with "Can't format native date". Pages import this module instead.
 */
@NgModule({
  imports: [NbDatepickerModule],
  exports: [NbDatepickerModule],
  providers: [{ provide: NbDateService, useClass: DmyDateService }],
})
export class DmyDatepickerModule {}
