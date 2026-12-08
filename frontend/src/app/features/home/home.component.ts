import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NbCardModule } from '@nebular/theme';
import { TOOL_CATALOG } from '../../core/catalog/tool-catalog';
import { ToolPageComponent } from '../../shared/tool-page.component';

@Component({
  selector: 'app-home',
  imports: [ToolPageComponent, NbCardModule, RouterLink],
  template: `
    <app-tool-page title="Personal Toolbox">
      <p>Các công cụ cá nhân của bạn, trong cùng một nơi.</p>
      @for (tool of tools; track tool.id) {
        <nb-card>
          <nb-card-header><a [routerLink]="tool.route">{{ tool.name }}</a></nb-card-header>
          <nb-card-body>{{ tool.description }}</nb-card-body>
        </nb-card>
      } @empty {
        <nb-card>
          <nb-card-header>Chưa có công cụ</nb-card-header>
          <nb-card-body>Các công cụ sẽ xuất hiện tại đây khi được bổ sung.</nb-card-body>
        </nb-card>
      }
    </app-tool-page>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeComponent {
  readonly tools = TOOL_CATALOG;
}
