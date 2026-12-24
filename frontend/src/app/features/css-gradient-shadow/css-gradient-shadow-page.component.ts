import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import {
  NbButtonModule,
  NbCheckboxModule,
  NbInputModule,
  NbRadioModule,
} from "@nebular/theme";
import { CopyCodeComponent } from "../../shared/copy-code.component";
import { ICONS } from "../../shared/icons";
import { ToolPageComponent } from "../../shared/tool-page.component";
import { ToolSymbolPipe } from "../../shared/tool-symbol.pipe";
import { CssGradientShadowManagement } from "./css-gradient-shadow.management";
import { SHADOW_FIELDS } from "./services/css-effects";

/** /tools/css-gradient-shadow — FR-24. */
@Component({
  selector: "app-css-gradient-shadow-page",
  imports: [
    ToolPageComponent,
    CopyCodeComponent,
    ToolSymbolPipe,
    NbButtonModule,
    NbCheckboxModule,
    NbInputModule,
    NbRadioModule,
  ],
  providers: [CssGradientShadowManagement],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-tool-page title="Gradient và bóng đổ">
    <div class="pt-split">
      <div class="pt-form pt-form--wide">
        <fieldset class="pt-field">
          <legend>Hiệu ứng</legend>
          <nb-radio-group
            class="pt-radio-row"
            name="effect-tab"
            [value]="state.tab()"
            (valueChange)="state.tab.set($event)"
          >
            <nb-radio value="gradient">Gradient</nb-radio>
            <nb-radio value="shadow">Bóng đổ</nb-radio>
          </nb-radio-group>
        </fieldset>
        @if (state.tab() === "gradient") {
          <fieldset class="pt-field">
            <legend>Kiểu</legend>
            <nb-radio-group
              class="pt-radio-row"
              name="gradient-kind"
              [value]="state.gradient().kind"
              (valueChange)="state.setGradient({ kind: $event })"
            >
              <nb-radio value="linear">Thẳng</nb-radio>
              <nb-radio value="radial">Tròn</nb-radio>
              <nb-radio value="conic">Quét góc</nb-radio>
            </nb-radio-group>
          </fieldset>
          @if (state.gradient().kind !== "radial") {
            <div class="pt-field">
              <label for="gradient-angle">Góc (độ)</label>
              <input
                #angle
                id="gradient-angle"
                nbInput
                inputmode="decimal"
                autocomplete="off"
                [value]="state.gradient().angle"
                (input)="state.setGradient({ angle: angle.value })"
                [attr.aria-invalid]="!!state.errors()['angle']"
                aria-describedby="gradient-angle-error"
              />
              @if (state.errors()["angle"]; as e) {
                <p id="gradient-angle-error" role="alert">{{ e }}</p>
              }
            </div>
          }
          @for (s of state.gradient().stops; track s.id; let i = $index) {
            <div class="pt-field" role="group" [attr.aria-label]="'Màu ' + (i + 1)">
              <label [for]="'stop-' + s.id">Màu {{ i + 1 }} và vị trí (%)</label>
              <div class="pt-inline-control">
                <input
                  #color
                  type="color"
                  [value]="s.color"
                  (input)="state.setStop(s.id, { color: color.value })"
                  [attr.aria-label]="'Màu ' + (i + 1)"
                />
                <input
                  #position
                  nbInput
                  inputmode="decimal"
                  autocomplete="off"
                  [id]="'stop-' + s.id"
                  [value]="s.position"
                  (input)="state.setStop(s.id, { position: position.value })"
                  [attr.aria-invalid]="
                    !!state.errors()['stop-' + s.id + '-position']
                  "
                  [attr.aria-describedby]="'stop-' + s.id + '-error'"
                />
                <button
                  class="pt-icon-button danger"
                  type="button"
                  [disabled]="!state.canRemoveStop()"
                  [attr.aria-label]="'Bỏ màu ' + (i + 1)"
                  [title]="'Bỏ màu ' + (i + 1)"
                  (click)="state.removeStop(s.id)"
                  [innerHTML]="icons.delete | toolSymbol"
                ></button>
              </div>
              @if (state.errors()["stop-" + s.id + "-position"]; as e) {
                <p [id]="'stop-' + s.id + '-error'" role="alert">{{ e }}</p>
              }
            </div>
          }
          <div class="pt-actions">
            <button
              nbButton
              type="button"
              [disabled]="!state.canAddStop()"
              (click)="state.addStop()"
            >
              Thêm màu
            </button>
            <span class="hint">Từ 2 đến 6 màu.</span>
          </div>
        } @else {
          @for (s of state.shadows(); track s.id; let i = $index) {
            <fieldset class="layer">
              <legend>Lớp bóng {{ i + 1 }}</legend>
              <div class="numbers">
                @for (f of shadowFields; track f.key) {
                  <div class="pt-field">
                    <label [for]="'shadow-' + s.id + '-' + f.key">{{
                      f.label
                    }}</label>
                    <input
                      #box
                      nbInput
                      inputmode="decimal"
                      autocomplete="off"
                      [id]="'shadow-' + s.id + '-' + f.key"
                      [value]="s[f.key]"
                      (input)="setNumber(s.id, f.key, box.value)"
                      [attr.aria-invalid]="
                        !!state.errors()['shadow-' + s.id + '-' + f.key]
                      "
                      [attr.aria-describedby]="
                        'shadow-' + s.id + '-' + f.key + '-error'
                      "
                    />
                    @if (
                      state.errors()["shadow-" + s.id + "-" + f.key];
                      as e
                    ) {
                      <p
                        [id]="'shadow-' + s.id + '-' + f.key + '-error'"
                        role="alert"
                      >
                        {{ e }}
                      </p>
                    }
                  </div>
                }
                <div class="pt-field">
                  <label [for]="'shadow-' + s.id + '-color'">Màu</label>
                  <input
                    #color
                    type="color"
                    [id]="'shadow-' + s.id + '-color'"
                    [value]="s.color"
                    (input)="state.setShadow(s.id, { color: color.value })"
                  />
                </div>
              </div>
              <div class="pt-actions">
                <nb-checkbox
                  [checked]="s.inset"
                  (checkedChange)="state.setShadow(s.id, { inset: $event })"
                  >Bóng bên trong</nb-checkbox
                >
                <button
                  nbButton
                  size="small"
                  type="button"
                  (click)="state.removeShadow(s.id)"
                >
                  Bỏ lớp {{ i + 1 }}
                </button>
              </div>
            </fieldset>
          }
          <div class="pt-actions">
            <button
              nbButton
              type="button"
              [disabled]="!state.canAddShadow()"
              (click)="state.addShadow()"
            >
              Thêm lớp bóng
            </button>
            <span class="hint">Tối đa 4 lớp.</span>
          </div>
        }
      </div>
      <div class="pt-stack preview-column">
        @if (state.tab() === "gradient") {
          <div
            class="preview"
            role="img"
            aria-label="Xem trước gradient"
            [style.background]="state.gradientValue()"
          ></div>
        } @else {
          <div class="stage" role="img" aria-label="Xem trước bóng đổ">
            <div class="box" [style.box-shadow]="state.shadowValue()"></div>
          </div>
        }
        <app-copy-code label="CSS" [rows]="4" [value]="state.code()" />
      </div>
    </div>
  </app-tool-page>`,
  styles: [
    `
      input[type="color"] {
        flex: none;
        width: 3rem;
        height: var(--pt-control-height);
        padding: 2px;
        background: var(--pt-surface);
        border: 1px solid var(--pt-border-strong);
        border-radius: var(--pt-radius);
        cursor: pointer;
      }
      .layer {
        display: grid;
        gap: var(--pt-space-3);
        margin: 0;
        padding: var(--pt-space-3) var(--pt-space-4) var(--pt-space-4);
        border: 1px solid var(--pt-border);
        border-radius: var(--pt-radius);
      }
      .numbers {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(5.5rem, 1fr));
        gap: var(--pt-space-3);
      }
      .preview,
      .stage {
        height: 18rem;
        border: 1px solid var(--pt-border);
        border-radius: var(--pt-radius-lg);
      }
      .stage {
        display: grid;
        place-items: center;
        background: var(--pt-surface);
        overflow: hidden;
      }
      .box {
        width: 45%;
        height: 45%;
        background: var(--pt-surface);
        border-radius: var(--pt-radius-lg);
      }
      @media (min-width: 1100px) {
        .preview-column {
          position: sticky;
          top: var(--pt-space-5);
        }
      }
    `,
  ],
})
export class CssGradientShadowPageComponent {
  readonly state = inject(CssGradientShadowManagement);
  readonly icons = ICONS;
  readonly shadowFields = SHADOW_FIELDS;
  setNumber(
    id: number,
    key: (typeof SHADOW_FIELDS)[number]["key"],
    value: string,
  ): void {
    this.state.setShadow(id, { [key]: value });
  }
}
