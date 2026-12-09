import {
  ChangeDetectionStrategy,
  Component,
  computed,
  signal,
} from "@angular/core";
import { NbButtonModule, NbInputModule } from "@nebular/theme";
import { ToolPageComponent } from "../../shared/tool-page.component";
import { CopyCodeComponent } from "../../shared/copy-code.component";
import { filterEntities } from "./data/html-entities";
@Component({
  selector: "app-html-entities-page",
  imports: [
    ToolPageComponent,
    CopyCodeComponent,
    NbInputModule,
    NbButtonModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-tool-page title="Ký tự HTML"
    ><label for="entity-filter">Tìm ký tự, tên hoặc mã</label>
    <div class="actions">
      <input
        #filter
        id="entity-filter"
        nbInput
        type="search"
        [value]="query()"
        (input)="query.set(filter.value)"
      /><button nbButton type="button" (click)="query.set(''); filter.focus()">
        Xóa bộ lọc
      </button>
    </div>
    <p role="status">{{ items().length }} ký tự</p>
    <div class="entities">
      @for (item of items(); track item.id) {
        <article>
          <h2>{{ item.name }}</h2>
          <p>{{ item.invisibleLabel || item.character }}</p>
          <p>{{ item.description }}</p>
          <app-copy-code
            label="Entity có tên"
            [value]="item.namedEntity"
          /><app-copy-code label="Mã thập phân" [value]="item.decimalEntity" />
        </article>
      } @empty {
        <p>Không có ký tự phù hợp. Hãy xóa bộ lọc để xem lại.</p>
      }
    </div></app-tool-page
  >`,
  styles: [
    `
      .entities {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
        gap: var(--pt-space-4);
      }
      article {
        padding: var(--pt-space-4);
        border: 1px solid var(--pt-border);
        border-radius: var(--pt-radius);
        min-width: 0;
      }
      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: var(--pt-space-3);
        margin-block: var(--pt-space-3);
      }
      input {
        max-width: 100%;
        min-width: 0;
      }
    `,
  ],
})
export class HtmlEntitiesPageComponent {
  readonly query = signal("");
  readonly items = computed(() => filterEntities(this.query()));
}
