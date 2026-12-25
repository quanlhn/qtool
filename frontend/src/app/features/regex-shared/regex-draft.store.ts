import { Injectable, signal } from "@angular/core";
@Injectable({ providedIn: "root" })
export class RegexDraftStore {
  readonly pattern = signal("");
  readonly flags = signal("g");
  readonly text = signal("");
  readonly replacing = signal(false);
  readonly replacement = signal("");
  readonly hasUserDraft = signal(false);
  readonly inputVersion = signal(0);
  readonly pendingPresetId = signal<string | null>(null);
  readonly pendingAttemptId = signal<string | null>(null);
  readonly lastAppliedPresetId = signal<string | null>(null);
  edit(
    field: "pattern" | "flags" | "text" | "replacement",
    value: string,
  ): void {
    this[field].set(value);
    this.hasUserDraft.set(true);
    this.inputVersion.update((v) => v + 1);
  }
  queue(id: string): string {
    const attempt = crypto.randomUUID();
    this.pendingPresetId.set(id);
    this.pendingAttemptId.set(attempt);
    return attempt;
  }
  consume(attempt?: string): void {
    if (!attempt || attempt === this.pendingAttemptId()) {
      this.pendingPresetId.set(null);
      this.pendingAttemptId.set(null);
    }
  }
  apply(preset: {
    id: string;
    pattern: string;
    flags: string;
    matchingExample: string;
  }): void {
    this.pattern.set(preset.pattern);
    this.flags.set(preset.flags);
    this.text.set(preset.matchingExample);
    this.lastAppliedPresetId.set(preset.id);
    this.hasUserDraft.set(false);
    this.inputVersion.update((v) => v + 1);
    this.consume();
  }
}
