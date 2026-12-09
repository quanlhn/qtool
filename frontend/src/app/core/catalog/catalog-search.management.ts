import { Injectable, computed, signal } from "@angular/core";
import { READY_TOOLS } from "./tool-catalog";
import { searchCatalog } from "./catalog-search";
@Injectable({ providedIn: "root" })
export class CatalogSearchManagement {
  readonly query = signal("");
  readonly open = signal(false);
  readonly results = computed(() => searchCatalog(READY_TOOLS, this.query()));
  clear(): void {
    this.query.set("");
  }
  close(): void {
    this.open.set(false);
  }
  navigated(): void {
    this.close();
    this.clear();
  }
}
