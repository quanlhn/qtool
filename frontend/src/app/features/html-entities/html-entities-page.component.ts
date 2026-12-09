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
          <div class="entity-head">
            <span class="glyph" aria-hidden="true">{{
              item.invisibleLabel || item.character
            }}</span>
            <div class="entity-text">
              <h2>{{ item.name }}</h2>
              <p class="visually-hidden">
                {{ item.invisibleLabel || item.character }}
              </p>
              <p class="description">{{ item.description }}</p>
            </div>
          </div>
          <div class="codes">
            <app-copy-code
              label="Entity có tên"
              [rows]="1"
              [value]="item.namedEntity"
            /><app-copy-code
              label="Mã thập phân"
              [rows]="1"
              [value]="item.decimalEntity"
            />
          </div>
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
        grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
        gap: var(--pt-space-3);
      }
      article {
        display: grid;
        gap: var(--pt-space-2);
        padding: var(--pt-space-3);
        background: var(--pt-surface);
        border: 1px solid var(--pt-border);
        border-radius: var(--pt-radius-lg);
        min-width: 0;
        height: 200px;
      }
      .entity-head {
        display: flex;
        gap: var(--pt-space-3);
        align-items: center;
        min-width: 0;
      }
      .glyph {
        display: grid;
        place-items: center;
        flex-shrink: 0;
        min-width: 44px;
        height: 44px;
        padding: 0 var(--pt-space-1);
        border-radius: var(--pt-radius);
        background: var(--pt-accent-soft);
        color: var(--pt-accent-hover);
        font-size: 1.375rem;
        font-weight: 600;
        line-height: 1;
        overflow-wrap: anywhere;
        text-align: center;
      }
      .entity-text {
        min-width: 0;
      }
      h2 {
        margin: 0;
        font-size: var(--pt-text-base);
        overflow-wrap: anywhere;
      }
      .description {
        margin: 0;
        color: var(--pt-text-muted);
        font-size: var(--pt-text-sm);
      }
      .codes {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: var(--pt-space-2);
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
