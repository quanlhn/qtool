import {
  ChangeDetectionStrategy,
  Component,
  computed,
  signal,
} from "@angular/core";
import { NbInputModule } from "@nebular/theme";
import { ToolPageComponent } from "../../shared/tool-page.component";
import { CopyButtonComponent } from "../../shared/copy-button.component";
import { filterEntities } from "./data/html-entities";
@Component({
  selector: "app-html-entities-page",
  imports: [ToolPageComponent, CopyButtonComponent, NbInputModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-tool-page title="Ký tự HTML">
    <div class="pt-field filter">
      <label for="entity-filter">Tìm ký tự, tên hoặc mã</label>
      <input
        #filter
        id="entity-filter"
        nbInput
        fullWidth
        type="search"
        autocomplete="off"
        placeholder="ví dụ: mui ten, nbsp, 8594, ₫"
        [value]="query()"
        (input)="query.set(filter.value)"
      />
      <p role="status" class="hint">{{ items().length }} ký tự</p>
    </div>
    @if (items().length) {
      <table>
        <thead>
          <tr>
            <th scope="col">Ký tự</th>
            <th scope="col">Ý nghĩa</th>
            <th scope="col">Mã viết trong HTML</th>
          </tr>
        </thead>
        <tbody>
          @for (item of items(); track item.id) {
            <tr [attr.data-entity]="item.id">
              <td>
                @if (item.invisible) {
                  <span class="hint">(ẩn)</span>
                } @else {
                  <span class="glyph">{{ item.character }}</span>
                }
              </td>
              <th scope="row">{{ item.description }}</th>
              <td>
                <div class="codes">
                  @if (item.namedEntity) {
                    <span
                      ><code>{{ item.namedEntity }}</code
                      ><app-copy-button
                        [label]="item.namedEntity"
                        [value]="item.namedEntity"
                    /></span>
                  }
                  <span
                    ><code>{{ item.decimalEntity }}</code
                    ><app-copy-button
                      [label]="item.decimalEntity"
                      [value]="item.decimalEntity"
                  /></span>
                </div>
              </td>
            </tr>
          }
        </tbody>
      </table>
    } @else {
      <p>Không có ký tự phù hợp. Thử tên khác, ví dụ “mũi tên”.</p>
    }
  </app-tool-page>`,
  styles: [
    `
      .filter {
        max-width: 24rem;
      }
      p {
        margin: 0;
      }
      table {
        width: 100%;
        max-width: 48rem;
        margin-block-start: var(--pt-space-3);
        background: var(--pt-surface);
        border: 1px solid var(--pt-border);
        border-collapse: collapse;
      }
      th,
      td {
        padding: var(--pt-space-1) var(--pt-space-3);
        border-block-end: 1px solid var(--pt-border);
        text-align: start;
      }
      thead th {
        color: var(--pt-text-muted);
        font-size: var(--pt-text-sm);
      }
      tbody th {
        font-weight: 400;
      }
      td:first-child {
        width: 4.5rem;
      }
      .glyph {
        font-size: 1.375rem;
        line-height: 1;
      }
      .codes {
        display: grid;
        grid-template-columns: 9rem 9rem;
      }
      .codes > span {
        display: flex;
        align-items: center;
        gap: var(--pt-space-1);
      }
      @media (max-width: 900px) {
        .codes {
          grid-template-columns: auto;
        }
      }
      @media (max-width: 600px) {
        th,
        td {
          padding-inline: var(--pt-space-2);
        }
        td:first-child {
          width: 3.5rem;
        }
      }
    `,
  ],
})
export class HtmlEntitiesPageComponent {
  readonly query = signal("");
  readonly items = computed(() => filterEntities(this.query()));
}
