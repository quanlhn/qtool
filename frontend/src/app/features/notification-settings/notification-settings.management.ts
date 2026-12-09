import { Injectable, inject, signal } from "@angular/core";
import { ApiError } from "../../core/api/api-client.service";
import { PUSH_TOKEN_KEY } from "../../core/auth/auth.management";
import {
  ChannelResult,
  NotificationSettings,
  NotificationSettingsService,
  TelegramLink,
} from "./notification-settings.service";
import { PushPermissionDenied, PushRegistration } from "./push-registration";

export type PushState = "unsupported" | "denied" | "off" | "on";
type Field = "reminderPush" | "reminderTelegram";
const SESSION_LOST = "Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại.";
const message = (error: unknown) =>
  (error as ApiError).kind === "unauthorized"
    ? SESSION_LOST
    : (error as ApiError).message;

/** Telegram link, push on this browser, reminder channels and test send (FR-COM-12/13/15, FR-02-R08). */
@Injectable()
export class NotificationSettingsManagement {
  private readonly service = inject(NotificationSettingsService);
  private readonly push = inject(PushRegistration);
  readonly status = signal<"loading" | "ready" | "error">("loading");
  readonly error = signal("");
  readonly settings = signal<NotificationSettings | null>(null);
  readonly form = signal({ reminderPush: false, reminderTelegram: false });
  readonly fieldErrors = signal<Partial<Record<Field, string>>>({});
  readonly busy = signal(false);
  readonly notice = signal("");
  readonly actionError = signal("");
  readonly link = signal<TelegramLink | null>(null);
  readonly pushState = signal<PushState>(this.initialPushState());
  readonly results = signal<readonly ChannelResult[]>([]);

  async load(): Promise<void> {
    this.status.set("loading");
    try {
      const s = await this.service.get();
      this.settings.set(s);
      this.form.set({
        reminderPush: s.reminderPush,
        reminderTelegram: s.reminderTelegram,
      });
      this.status.set("ready");
      void this.syncPush();
    } catch (error) {
      this.error.set(message(error));
      this.status.set("error");
    }
  }

  /** FCM may rotate this browser's token or drop a dead one: re-register quietly when push is on and already allowed (FR-COM-13). */
  async syncPush(): Promise<void> {
    const old = localStorage.getItem(PUSH_TOKEN_KEY);
    if (!old || this.push.permission() !== "granted") return;
    try {
      const config = await this.service.pushConfig();
      if (!config.configured) return;
      const token = await this.push.obtainToken(config);
      await this.service.registerDevice(token);
      if (token !== old) {
        localStorage.setItem(PUSH_TOKEN_KEY, token);
        await this.service.unregisterDevice(old).catch(() => undefined);
      }
      await this.refreshStatus();
    } catch {
      /* keep the shown state; the user can turn push off and on again */
    }
  }

  /** Refreshes link/device status without touching the unsaved form (tab visible again, "Kiểm tra lại"). */
  async refreshStatus(): Promise<void> {
    try {
      const s = await this.service.get();
      this.settings.set(s);
      if (s.telegram.linked) this.link.set(null);
    } catch {
      /* keep last state */
    }
  }

  patch(
    change: Partial<{ reminderPush: boolean; reminderTelegram: boolean }>,
  ): void {
    this.form.update((f) => ({ ...f, ...change }));
  }

  async save(): Promise<boolean> {
    this.fieldErrors.set({});
    return this.run(
      async () => {
        this.settings.set(await this.service.update(this.form()));
        this.notice.set("Đã lưu kênh cho Nhắc nhở.");
      },
      (error) => {
        const fields: Partial<Record<Field, string>> = {};
        for (const e of error.fieldErrors)
          fields[e.field as Field] ??= e.message;
        this.fieldErrors.set(fields);
        return !error.fieldErrors.length;
      },
    );
  }

  async createLink(): Promise<void> {
    await this.run(async () => {
      this.link.set(await this.service.createTelegramLink());
    });
  }

  async unlink(): Promise<void> {
    await this.run(async () => {
      await this.service.unlinkTelegram();
      this.link.set(null);
      await this.refreshStatus();
      this.notice.set("Đã hủy liên kết Telegram.");
    });
  }

  async enablePush(): Promise<void> {
    await this.run(async () => {
      const config = await this.service.pushConfig();
      if (!config.configured) {
        this.actionError.set("Máy chủ chưa cấu hình push.");
        return;
      }
      let token: string;
      try {
        token = await this.push.obtainToken(config);
      } catch (error) {
        if (error instanceof PushPermissionDenied) {
          this.pushState.set("denied");
          this.actionError.set(
            "Bạn đã từ chối quyền thông báo. Mở cài đặt trang của trình duyệt để cho phép lại.",
          );
        } else
          this.actionError.set("Không bật được push trên trình duyệt này.");
        return;
      }
      await this.service.registerDevice(token);
      localStorage.setItem(PUSH_TOKEN_KEY, token);
      this.pushState.set("on");
      await this.refreshStatus();
      this.notice.set("Đã bật push trên trình duyệt này.");
    });
  }

  async disablePush(): Promise<void> {
    const token = localStorage.getItem(PUSH_TOKEN_KEY);
    await this.run(async () => {
      if (token) await this.service.unregisterDevice(token);
      localStorage.removeItem(PUSH_TOKEN_KEY);
      this.pushState.set(this.initialPushState());
      await this.refreshStatus();
      this.notice.set("Đã tắt push trên trình duyệt này.");
    });
  }

  async test(): Promise<void> {
    await this.run(async () => {
      this.results.set((await this.service.test()).results);
    });
  }

  /** Runs one action; field errors are handled by onError when given (returns true to also show the message). */
  private async run(
    action: () => Promise<void>,
    onError?: (error: ApiError) => boolean,
  ): Promise<boolean> {
    this.busy.set(true);
    this.notice.set("");
    this.actionError.set("");
    try {
      await action();
      return true;
    } catch (raw) {
      const error = raw as ApiError;
      if (!onError || onError(error)) this.actionError.set(message(error));
      return false;
    } finally {
      this.busy.set(false);
    }
  }

  private initialPushState(): PushState {
    if (!this.push.supported()) return "unsupported";
    if (this.push.permission() === "denied") return "denied";
    return localStorage.getItem(PUSH_TOKEN_KEY) ? "on" : "off";
  }
}
