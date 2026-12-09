import { Injectable, inject } from "@angular/core";
import { ApiClient } from "../../core/api/api-client.service";

export type Channel = "TELEGRAM" | "PUSH";
export type ChannelStatus = "SENT" | "FAILED" | "NOT_LINKED" | "NOT_CONFIGURED";
export interface ChannelResult {
  readonly channel: Channel;
  readonly status: ChannelStatus;
}
export interface NotificationSettings {
  readonly reminderPush: boolean;
  readonly reminderTelegram: boolean;
  readonly telegram: {
    readonly configured: boolean;
    readonly linked: boolean;
    readonly botUsername: string | null;
  };
  readonly push: { readonly configured: boolean; readonly deviceCount: number };
}
export interface TelegramLink {
  readonly url: string;
  readonly expiresAt: string;
}
export interface PushConfig {
  readonly configured: boolean;
  readonly apiKey: string;
  readonly projectId: string;
  readonly messagingSenderId: string;
  readonly appId: string;
  readonly vapidKey: string;
}
export const CHANNEL_LABEL: Readonly<Record<Channel, string>> = {
  TELEGRAM: "Telegram",
  PUSH: "Push",
};
export const STATUS_LABEL: Readonly<Record<ChannelStatus, string>> = {
  SENT: "Đã gửi",
  FAILED: "Gửi lỗi",
  NOT_LINKED: "Chưa liên kết",
  NOT_CONFIGURED: "Máy chủ chưa cấu hình",
};

/** FR-COM-12/13/15, FR-02-R08 API calls (docs/openapi.yaml tags notification-settings, push). */
@Injectable({ providedIn: "root" })
export class NotificationSettingsService {
  private readonly api = inject(ApiClient);
  get(): Promise<NotificationSettings> {
    return this.api.get("/api/notification-settings");
  }
  update(input: {
    reminderPush: boolean;
    reminderTelegram: boolean;
  }): Promise<NotificationSettings> {
    return this.api.put("/api/notification-settings", input);
  }
  createTelegramLink(): Promise<TelegramLink> {
    return this.api.post("/api/notification-settings/telegram/link");
  }
  unlinkTelegram(): Promise<void> {
    return this.api.delete("/api/notification-settings/telegram");
  }
  test(): Promise<{ results: ChannelResult[] }> {
    return this.api.post("/api/notification-settings/test");
  }
  pushConfig(): Promise<PushConfig> {
    return this.api.get("/api/push/config");
  }
  registerDevice(token: string): Promise<void> {
    return this.api.post("/api/push/devices", { token });
  }
  unregisterDevice(token: string): Promise<void> {
    return this.api.post("/api/push/devices/unregister", { token });
  }
}
