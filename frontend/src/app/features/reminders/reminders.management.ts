import { Injectable, computed, inject, signal } from "@angular/core";
import { ApiError } from "../../core/api/api-client.service";
import { NotificationSettingsService } from "../notification-settings/notification-settings.service";
import {
  Reminder,
  ReminderInput,
  ReminderStatus,
  RemindersService,
} from "./reminders.service";

export const STATUS_LABEL: Readonly<Record<ReminderStatus, string>> = {
  PENDING: "Đang chờ",
  DUE: "Đã đến hạn",
  COMPLETED: "Hoàn tất",
};
export const deviceTimeZone = (): string =>
  Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
export const timeZones = (): readonly string[] => {
  const zones =
    (
      Intl as unknown as { supportedValuesOf?(key: string): string[] }
    ).supportedValuesOf?.("timeZone") ?? [];
  const device = deviceTimeZone();
  return zones.includes(device) ? zones : [device, ...zones];
};
type Field = "title" | "content" | "localDueAt" | "timeZone";
const SESSION_LOST = "Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại.";
const message = (error: unknown) =>
  (error as ApiError).kind === "unauthorized"
    ? SESSION_LOST
    : (error as ApiError).message;

/** Reminder list (two sections) and the create/edit form (FR-02-R01, R02, R05, R06). */
@Injectable()
export class RemindersManagement {
  private readonly reminders = inject(RemindersService);
  readonly items = signal<readonly Reminder[]>([]);
  readonly status = signal<"loading" | "ready" | "error">("loading");
  readonly error = signal("");
  readonly upcoming = computed(() =>
    this.items()
      .filter((r) => r.status !== "COMPLETED")
      .sort((a, b) => a.dueAt.localeCompare(b.dueAt)),
  );
  readonly completed = computed(() =>
    this.items()
      .filter((r) => r.status === "COMPLETED")
      .sort((a, b) => (b.completedAt ?? "").localeCompare(a.completedAt ?? "")),
  );
  readonly editing = signal<Reminder | null>(null);
  readonly form = signal<ReminderInput>(this.emptyForm());
  readonly fieldErrors = signal<Partial<Record<Field, string>>>({});
  readonly saving = signal(false);
  readonly actionError = signal("");
  private readonly channelSettings = inject(NotificationSettingsService);
  /** "Trong web + Telegram + Push" as configured (FR-02-R08); empty when it could not be loaded. */
  readonly channels = signal("");

  async load(): Promise<void> {
    this.status.set("loading");
    void this.channelSettings
      .get()
      .then((s) =>
        this.channels.set(
          [
            "Trong web",
            ...(s.reminderTelegram ? ["Telegram"] : []),
            ...(s.reminderPush ? ["Push"] : []),
          ].join(" + "),
        ),
      )
      .catch(() => this.channels.set(""));
    try {
      this.items.set(await this.reminders.list());
      this.status.set("ready");
    } catch (error) {
      this.error.set(message(error));
      this.status.set("error");
    }
  }

  patch(change: Partial<ReminderInput>): void {
    this.form.update((f) => ({ ...f, ...change }));
  }

  edit(reminder: Reminder): void {
    this.editing.set(reminder);
    this.form.set({
      title: reminder.title,
      content: reminder.content,
      localDueAt: reminder.localDueAt,
      timeZone: reminder.timeZone,
    });
    this.fieldErrors.set({});
    this.actionError.set("");
  }

  cancelEdit(): void {
    this.editing.set(null);
    this.form.set(this.emptyForm());
    this.fieldErrors.set({});
  }

  async save(): Promise<boolean> {
    const form = this.form(),
      errors: Partial<Record<Field, string>> = {};
    if (!form.title.trim()) errors.title = "Nhập tiêu đề.";
    if (!form.localDueAt) errors.localDueAt = "Chọn ngày giờ.";
    this.fieldErrors.set(errors);
    this.actionError.set("");
    if (Object.keys(errors).length) return false;
    this.saving.set(true);
    try {
      const editing = this.editing();
      const saved = editing
        ? await this.reminders.update(editing.id, form)
        : await this.reminders.create(form);
      this.items.update((items) => [
        ...items.filter((r) => r.id !== saved.id),
        saved,
      ]);
      this.cancelEdit();
      return true;
    } catch (raw) {
      const error = raw as ApiError,
        fields: Partial<Record<Field, string>> = {};
      for (const e of error.fieldErrors) fields[e.field as Field] ??= e.message;
      this.fieldErrors.set(fields);
      if (!error.fieldErrors.length) this.actionError.set(message(error));
      return false;
    } finally {
      this.saving.set(false);
    }
  }

  async complete(reminder: Reminder): Promise<void> {
    await this.run(async () => {
      const saved = await this.reminders.complete(reminder.id);
      this.items.update((items) =>
        items.map((r) => (r.id === saved.id ? saved : r)),
      );
    });
  }

  async remove(reminder: Reminder): Promise<void> {
    await this.run(async () => {
      await this.reminders.delete(reminder.id);
      this.items.update((items) => items.filter((r) => r.id !== reminder.id));
      if (this.editing()?.id === reminder.id) this.cancelEdit();
    });
  }

  private async run(action: () => Promise<void>): Promise<void> {
    this.actionError.set("");
    try {
      await action();
    } catch (error) {
      this.actionError.set(message(error));
    }
  }

  private emptyForm(): ReminderInput {
    return {
      title: "",
      content: "",
      localDueAt: "",
      timeZone: deviceTimeZone(),
    };
  }
}
