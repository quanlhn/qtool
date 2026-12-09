import { Injectable, computed, inject, signal } from "@angular/core";
import { ApiError } from "../../core/api/api-client.service";
import {
  ChannelResult,
  NotificationSettingsService,
} from "../notification-settings/notification-settings.service";
import { deviceTimeZone } from "../reminders/reminders.management";
import {
  DailyInfoInput,
  DailyInfoService,
  DailyInfoSettings,
  NewsTopic,
} from "./daily-info.service";

export type DailyField =
  | "sections"
  | "newsLanguage"
  | "newsTopics"
  | "city"
  | "daysOfWeek"
  | "sendTime"
  | "timeZone"
  | "viaPush"
  | "viaTelegram";
const SESSION_LOST = "Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại.";
const message = (error: unknown) =>
  (error as ApiError).kind === "unauthorized"
    ? SESSION_LOST
    : (error as ApiError).message;
const EVERY_DAY = [1, 2, 3, 4, 5, 6, 7];

/** Daily digest settings form, save and send-now (FR-17-D01–D06). */
@Injectable()
export class DailyInfoManagement {
  private readonly service = inject(DailyInfoService);
  private readonly channelSettings = inject(NotificationSettingsService);
  readonly status = signal<"loading" | "ready" | "error">("loading");
  readonly error = signal("");
  readonly saved = signal<DailyInfoSettings | null>(null);
  readonly form = signal<DailyInfoInput | null>(null);
  readonly everyDay = signal(true);
  readonly fieldErrors = signal<Partial<Record<DailyField, string>>>({});
  readonly busy = signal(false);
  readonly notice = signal("");
  readonly actionError = signal("");
  readonly preview = signal<{
    text: string;
    results: readonly ChannelResult[];
  } | null>(null);
  readonly linked = signal<{ telegram: boolean; push: boolean } | null>(null);
  /** Saved digest is on but none of its chosen channels is linked any more: the job skips it (spec Edge Cases). */
  readonly needsChannel = computed(() => {
    const s = this.saved(),
      l = this.linked();
    return (
      !!s?.enabled &&
      !!l &&
      !(s.viaTelegram && l.telegram) &&
      !(s.viaPush && l.push)
    );
  });

  async load(): Promise<void> {
    this.status.set("loading");
    void this.channelSettings
      .get()
      .then((s) =>
        this.linked.set({
          telegram: s.telegram.configured && s.telegram.linked,
          push: s.push.configured && s.push.deviceCount > 0,
        }),
      )
      .catch(() => this.linked.set(null));
    try {
      this.accept(await this.service.get(deviceTimeZone()));
      this.status.set("ready");
    } catch (error) {
      this.error.set(message(error));
      this.status.set("error");
    }
  }

  patch(change: Partial<DailyInfoInput>): void {
    this.form.update((f) => f && { ...f, ...change });
  }

  setEveryDay(every: boolean): void {
    this.everyDay.set(every);
    if (every) this.patch({ daysOfWeek: EVERY_DAY });
  }

  toggleDay(day: number, on: boolean): void {
    const days = new Set(this.form()?.daysOfWeek ?? []);
    if (on) days.add(day);
    else days.delete(day);
    this.patch({ daysOfWeek: [...days].sort() });
  }

  toggleTopic(topic: NewsTopic, on: boolean): void {
    const topics = (this.form()?.newsTopics ?? []).filter((t) => t !== topic);
    this.patch({ newsTopics: on ? [...topics, topic] : topics });
  }

  async save(): Promise<boolean> {
    const form = this.form();
    if (!form) return false;
    const errors: Partial<Record<DailyField, string>> = {};
    if (
      form.includeNews &&
      (form.newsTopics.length < 1 || form.newsTopics.length > 3)
    )
      errors.newsTopics = "Chọn từ 1 đến 3 chủ đề.";
    if (!form.daysOfWeek.length)
      errors.daysOfWeek = "Chọn ít nhất một ngày trong tuần.";
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(form.sendTime))
      errors.sendTime = "Nhập giờ dạng HH:mm.";
    this.fieldErrors.set(errors);
    this.notice.set("");
    this.actionError.set("");
    if (Object.keys(errors).length) return false;
    this.busy.set(true);
    try {
      this.accept(await this.service.update(form));
      this.notice.set("Đã lưu cài đặt bản tin.");
      return true;
    } catch (raw) {
      const error = raw as ApiError,
        fields: Partial<Record<DailyField, string>> = {};
      for (const e of error.fieldErrors)
        fields[e.field as DailyField] ??= e.message;
      this.fieldErrors.set(fields);
      if (!error.fieldErrors.length) this.actionError.set(message(error));
      return false;
    } finally {
      this.busy.set(false);
    }
  }

  async sendNow(): Promise<void> {
    this.busy.set(true);
    this.notice.set("");
    this.actionError.set("");
    try {
      this.preview.set(await this.service.sendNow());
    } catch (error) {
      this.actionError.set(message(error));
    } finally {
      this.busy.set(false);
    }
  }

  private accept(s: DailyInfoSettings): void {
    this.saved.set(s);
    const { nextRunAt: _n, lastSentAt: _l, ...input } = s;
    this.form.set(input);
    this.everyDay.set(s.daysOfWeek.length === 7);
  }
}
