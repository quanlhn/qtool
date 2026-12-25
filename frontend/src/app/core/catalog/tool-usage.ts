import { Injectable, computed, signal } from "@angular/core";
import { READY_TOOLS, ReadyToolDefinition } from "./tool-catalog";

const PINNED = "pt-pinned-tools",
  RECENT = "pt-recent-tools",
  MAX_RECENT = 6;

/** Pinned and recently opened tools (FR-01-H02). Only tool ids are stored, on this device; a blocked localStorage is not an error. */
@Injectable({ providedIn: "root" })
export class ToolUsage {
  private readonly pinnedIds = signal<readonly string[]>(read(PINNED));
  private readonly recentIds = signal<readonly string[]>(read(RECENT));
  readonly pinned = computed(() => tools(this.pinnedIds()));
  /** Newest first, without the pinned ones: they already have their own place. */
  readonly recent = computed(() =>
    tools(
      this.recentIds().filter((id) => !this.pinnedIds().includes(id)),
    ).slice(0, MAX_RECENT),
  );
  isPinned(id: string): boolean {
    return this.pinnedIds().includes(id);
  }
  togglePin(id: string): void {
    const ids = this.pinnedIds();
    this.save(
      PINNED,
      this.pinnedIds,
      ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id],
    );
  }
  opened(id: string): void {
    if (id === "home" || this.recentIds()[0] === id) return;
    this.save(
      RECENT,
      this.recentIds,
      [id, ...this.recentIds().filter((i) => i !== id)].slice(
        0,
        MAX_RECENT * 3,
      ),
    );
  }
  private save(
    key: string,
    target: { set(value: readonly string[]): void },
    ids: readonly string[],
  ): void {
    target.set(ids);
    try {
      localStorage.setItem(key, JSON.stringify(ids));
    } catch {
      /* the list then lasts until reload */
    }
  }
}
const tools = (ids: readonly string[]): readonly ReadyToolDefinition[] =>
  ids
    .map((id) => READY_TOOLS.find((tool) => tool.id === id))
    .filter((tool) => tool !== undefined);
function read(key: string): readonly string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(value)
      ? value.filter((v): v is string => typeof v === "string")
      : [];
  } catch {
    return [];
  }
}
