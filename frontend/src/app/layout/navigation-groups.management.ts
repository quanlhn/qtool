import { Injectable, signal } from "@angular/core";
import { TOOL_CATALOG, ToolGroup } from "../core/catalog/tool-catalog";

export const NARROW_SCREEN = "(max-width: 600px)";
const STORAGE_KEY = "pt-nav-folded";
const GROUP_IDS: readonly string[] = Object.values(ToolGroup);

/** Which sidebar groups are folded (FR-01-N08). Only group ids are stored; a blocked localStorage is not an error. */
@Injectable({ providedIn: "root" })
export class NavigationGroupsManagement {
  readonly folded = signal<ReadonlySet<ToolGroup>>(read());
  toggle(id: ToolGroup): void {
    const next = new Set(this.folded());
    if (!next.delete(id)) next.add(id);
    this.save(next);
  }
  /** Unfolds the group of the opened tool so the current item is always visible. */
  reveal(url: string): void {
    const path = url.split(/[?#]/, 1)[0];
    const tool = TOOL_CATALOG.find(
      (t) => t.route && t.route !== "/" && path.startsWith(t.route),
    );
    const id = tool?.group ?? (path === "/" ? ToolGroup.Personal : undefined);
    if (id && this.folded().has(id)) this.toggle(id);
  }
  private save(next: ReadonlySet<ToolGroup>): void {
    this.folded.set(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...next]));
    } catch {
      /* the choice then lasts until reload */
    }
  }
}
function read(): ReadonlySet<ToolGroup> {
  try {
    const value: unknown = JSON.parse(
      localStorage.getItem(STORAGE_KEY) ?? "[]",
    );
    return new Set(
      Array.isArray(value)
        ? value.filter((v): v is ToolGroup => GROUP_IDS.includes(v as string))
        : [],
    );
  } catch {
    return new Set();
  }
}
