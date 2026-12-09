import { ChangeDetectionStrategy, Component } from "@angular/core";
import { RouterLink } from "@angular/router";
import { NbButtonModule } from "@nebular/theme";
import { ToolPageComponent } from "../../shared/tool-page.component";

@Component({
  selector: "app-not-found",
  imports: [ToolPageComponent, RouterLink, NbButtonModule],
  template: `
    <app-tool-page title="Không tìm thấy trang">
      <p>Đường dẫn này chưa có trong Personal Toolbox.</p>
      <a nbButton routerLink="/">Về trang chủ</a>
    </app-tool-page>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotFoundComponent {}
