import { Injectable, computed, signal } from "@angular/core";
import { ToolGroup, toolByUrl } from "../core/catalog/tool-catalog";

export const NARROW_SCREEN = "(max-width: 600px)";
const STORAGE_KEY = "pt-nav-groups";
type Choices = Readonly<Partial<Record<ToolGroup, boolean>>>;

/**
 * Which sidebar groups are open (FR-01-N08): the group of the current tool, plus or minus what the user opened or
 * closed by hand. Only group ids are stored; a blocked localStorage is not an error.
 */
@Injectable({ providedIn: "root" })
export class NavigationGroupsManagement {
  private readonly choices = signal<Choices>(read());
  private readonly current = signal<ToolGroup | undefined>(undefined);
  readonly open = computed(
    (): ReadonlySet<ToolGroup> =>
      new Set(
        Object.values(ToolGroup).filter(
          (id) => this.choices()[id] ?? id === this.current(),
        ),
      ),
  );
  toggle(id: ToolGroup): void {
    this.save({ ...this.choices(), [id]: !this.open().has(id) });
  }
  /** Unfolds the group of the opened tool so the current item is always visible. */
  reveal(url: string): void {
    const tool = toolByUrl(url),
      id = tool && tool.id !== "home" ? tool.group : undefined;
    this.current.set(id);
    if (id && this.choices()[id] === false) {
      const { [id]: _, ...rest } = this.choices();
      this.save(rest);
    }
  }
  private save(next: Choices): void {
    this.choices.set(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* the choice then lasts until reload */
    }
  }
}
function read(): Choices {
  try {
    const value: unknown = JSON.parse(
      localStorage.getItem(STORAGE_KEY) ?? "{}",
    );
    return Object.fromEntries(
      Object.values(ToolGroup)
        .map((id) => [id, (value as Record<string, unknown> | null)?.[id]])
        .filter(([, open]) => typeof open === "boolean"),
    );
  } catch {
    return {};
  }
}
