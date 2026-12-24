import { Injectable, Signal, computed, signal } from "@angular/core";
import {
  Color,
  contrast,
  formatColor,
  parseColor,
  shades,
  toHex,
} from "./services/color";

export interface ColorField {
  readonly text: Signal<string>;
  readonly error: Signal<string>;
  readonly clipped: Signal<boolean>;
  /** Last valid color, so the picker and previews never go blank while typing. */
  readonly color: Signal<Color>;
  /** #RRGGBB for <input type="color">, which has no alpha. */
  readonly picker: Signal<string>;
  set(text: string): void;
}
function colorField(initial: string): ColorField {
  const text = signal(initial),
    first = parseColor(initial),
    color = signal<Color>(first.ok ? first.color : { r: 0, g: 0, b: 0, a: 1 });
  const parsed = computed(() => parseColor(text()));
  return {
    text,
    color,
    error: computed(() => {
      const p = parsed();
      return p.ok ? "" : p.error;
    }),
    clipped: computed(() => {
      const p = parsed();
      return p.ok && p.clipped;
    }),
    picker: computed(() => toHex({ ...color(), a: 1 }).toLowerCase()),
    set(value: string): void {
      text.set(value);
      const p = parseColor(value);
      if (p.ok) color.set(p.color);
    },
  };
}

/** FR-23: one main color feeds conversion, contrast (as text color) and the shade scale. */
@Injectable()
export class ColorToolsManagement {
  readonly main = colorField("#0F766E");
  readonly background = colorField("#FFFFFF");
  readonly formats = computed(() => {
    const f = formatColor(this.main.color());
    return [
      { label: "HEX", value: f.hex },
      { label: "RGB", value: f.rgb },
      { label: "HSL", value: f.hsl },
      { label: "OKLCH", value: f.oklch },
    ];
  });
  readonly mainCss = computed(() => formatColor(this.main.color()).rgb);
  readonly backgroundCss = computed(
    () => formatColor(this.background.color()).rgb,
  );
  readonly contrast = computed(() =>
    contrast(this.main.color(), this.background.color()),
  );
  readonly shades = computed(() => shades(this.main.color()));
  readonly shadesCss = computed(() =>
    this.shades()
      .map((s) => `--color-${s.step}: ${s.hex};`)
      .join("\n"),
  );
  swap(): void {
    const text = this.main.error()
      ? formatColor(this.main.color()).hex
      : this.main.text();
    this.main.set(
      this.background.error()
        ? formatColor(this.background.color()).hex
        : this.background.text(),
    );
    this.background.set(text);
  }
}
