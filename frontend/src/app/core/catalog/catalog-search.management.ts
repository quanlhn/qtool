import { Injectable, computed, signal } from "@angular/core";
import { READY_TOOLS, ReadyToolDefinition } from "./tool-catalog";
import { searchCatalog } from "./catalog-search";

/** Header search as a combobox: `active` is the option that Enter opens, -1 when nothing is chosen (FR-01-N07). */
@Injectable({ providedIn: "root" })
export class CatalogSearchManagement {
  readonly query = signal("");
  readonly open = signal(false);
  readonly active = signal(-1);
  readonly results = computed(() => searchCatalog(READY_TOOLS, this.query()));
  readonly activeTool = computed((): ReadyToolDefinition | undefined =>
    this.open() ? this.results()[this.active()] : undefined,
  );
  type(query: string): void {
    this.query.set(query);
    this.open.set(true);
    // Typing chooses the best match; an empty box chooses nothing, so a stray Enter opens nothing.
    this.active.set(query.trim() ? 0 : -1);
  }
  move(step: 1 | -1): void {
    const count = this.results().length;
    if (!this.open()) this.open.set(true);
    if (!count) return;
    const from = this.active();
    this.active.set(
      from < 0 ? (step === 1 ? 0 : count - 1) : (from + step + count) % count,
    );
  }
  clear(): void {
    this.query.set("");
    this.active.set(-1);
  }
  close(): void {
    this.open.set(false);
    this.active.set(-1);
  }
  navigated(): void {
    this.close();
    this.clear();
  }
}
