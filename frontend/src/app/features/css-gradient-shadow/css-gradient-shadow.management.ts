import { Injectable, Signal, computed, signal } from "@angular/core";
import {
  CssResult,
  GradientForm,
  GradientStop,
  MAX_SHADOWS,
  MAX_STOPS,
  MIN_STOPS,
  ShadowLayer,
  gradientCss,
  nextStop,
  shadowCss,
} from "./services/css-effects";

/** FR-24. A wrong field shows its error and the preview keeps the last valid CSS. */
@Injectable()
export class CssGradientShadowManagement {
  readonly tab = signal<"gradient" | "shadow">("gradient");
  readonly gradient = signal<GradientForm>({
    kind: "linear",
    angle: "135",
    stops: [
      { id: 1, color: "#0f766e", position: "0" },
      { id: 2, color: "#facc15", position: "100" },
    ],
  });
  readonly shadows = signal<readonly ShadowLayer[]>([
    {
      id: 1,
      x: "0",
      y: "8",
      blur: "24",
      spread: "0",
      color: "#1f2328",
      opacity: "16",
      inset: false,
    },
  ]);
  private nextId = 3;
  private readonly gradientResult = computed(() =>
    gradientCss(this.gradient()),
  );
  private readonly shadowResult = computed(() => shadowCss(this.shadows()));
  readonly errors = computed((): Readonly<Record<string, string>> => {
    const r =
      this.tab() === "gradient" ? this.gradientResult() : this.shadowResult();
    return r.ok ? {} : r.errors;
  });
  readonly gradientValue = keepLast(this.gradientResult);
  readonly shadowValue = keepLast(this.shadowResult);
  readonly code = computed(() =>
    this.tab() === "gradient"
      ? `background: ${this.gradientValue()};`
      : `box-shadow: ${this.shadowValue()};`,
  );
  readonly canAddStop = computed(
    () => this.gradient().stops.length < MAX_STOPS,
  );
  readonly canRemoveStop = computed(
    () => this.gradient().stops.length > MIN_STOPS,
  );
  readonly canAddShadow = computed(() => this.shadows().length < MAX_SHADOWS);

  setGradient(change: Partial<GradientForm>): void {
    this.gradient.update((g) => ({ ...g, ...change }));
  }
  setStop(id: number, change: Partial<GradientStop>): void {
    this.setGradient({
      stops: this.gradient().stops.map((s) =>
        s.id === id ? { ...s, ...change } : s,
      ),
    });
  }
  addStop(): void {
    if (this.canAddStop())
      this.setGradient({
        stops: [
          ...this.gradient().stops,
          { id: this.nextId++, ...nextStop(this.gradient().stops) },
        ],
      });
  }
  removeStop(id: number): void {
    if (this.canRemoveStop())
      this.setGradient({
        stops: this.gradient().stops.filter((s) => s.id !== id),
      });
  }
  setShadow(id: number, change: Partial<ShadowLayer>): void {
    this.shadows.update((list) =>
      list.map((s) => (s.id === id ? { ...s, ...change } : s)),
    );
  }
  addShadow(): void {
    if (this.canAddShadow())
      this.shadows.update((list) => [
        ...list,
        {
          id: this.nextId++,
          x: "0",
          y: "2",
          blur: "4",
          spread: "0",
          color: "#1f2328",
          opacity: "10",
          inset: false,
        },
      ]);
  }
  removeShadow(id: number): void {
    this.shadows.update((list) => list.filter((s) => s.id !== id));
  }
}
function keepLast(result: Signal<CssResult>): Signal<string> {
  let last = "none";
  return computed(() => {
    const r = result();
    if (r.ok) last = r.css;
    return last;
  });
}
