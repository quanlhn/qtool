import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NbButtonModule, NbInputModule, NbCardModule } from '@nebular/theme';
import { TOOL_CATALOG, TOOL_GROUP_LABELS, ToolGroup, ToolAccess } from '../../core/catalog/tool-catalog';
import { searchCatalog } from '../../core/catalog/catalog-search';
import { ToolPageComponent } from '../../shared/tool-page.component';

@Component({
  selector: 'app-home',
  imports: [ToolPageComponent, NbCardModule, NbButtonModule, NbInputModule, RouterLink],
  template: `
    <app-tool-page title="Personal Toolbox">
      <p>Các công cụ cá nhân của bạn, trong cùng một nơi.</p>
      <div class="search">
        <label for="tool-search">Tìm công cụ</label>
        <input #search id="tool-search" nbInput type="search" [value]="query()" (input)="query.set(search.value)" />
        <button nbButton type="button" (click)="query.set(''); search.focus()">Xóa bộ lọc</button>
      </div>
      @for (group of groups(); track group.id) {
        <section [attr.aria-label]="group.label">
        <h2>{{ group.label }}</h2>
        @for (tool of group.tools; track tool.id) {
        <nb-card>
          <nb-card-header><a [routerLink]="tool.route">{{ tool.name }}</a></nb-card-header>
          <nb-card-body>{{ tool.description }} <p>@if (tool.access === authenticated) { Yêu cầu đăng nhập } @else { Công khai }</p></nb-card-body>
        </nb-card>
        }
        </section>
      } @empty {
        <nb-card>
          <nb-card-header>Không có công cụ phù hợp</nb-card-header>
          <nb-card-body role="status">Thử từ khóa khác hoặc xóa bộ lọc.</nb-card-body>
        </nb-card>
      }
    </app-tool-page>
  `,
  styles: [`.search { display: flex; flex-wrap: wrap; align-items: center; gap: 1rem; } input { min-width: 0; max-width: 100%; }`],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeComponent {
  readonly query = signal('');
  readonly authenticated = ToolAccess.Authenticated;
  readonly groups = computed(() => {
    const tools = searchCatalog(TOOL_CATALOG, this.query());
    return Object.values(ToolGroup).map(id => ({ id, label: TOOL_GROUP_LABELS[id], tools: tools.filter(tool => tool.group === id) }))
      .filter(group => group.tools.length > 0);
  });
}
