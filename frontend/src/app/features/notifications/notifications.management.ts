import { Injectable, effect, inject, signal } from "@angular/core";
import { ApiClient, ApiError } from "../../core/api/api-client.service";
import { AuthManagement } from "../../core/auth/auth.management";

export interface NotificationItem {
  readonly id: string;
  readonly reminderId: string;
  readonly reminderTitle: string;
  readonly dueAt: string;
  readonly timeZone: string;
  readonly createdAt: string;
  readonly read: boolean;
}
export interface NotificationInbox {
  readonly unreadCount: number;
  readonly items: readonly NotificationItem[];
}
export const POLL_MS = 30_000;
const EMPTY: NotificationInbox = { unreadCount: 0, items: [] };

/**
 * In-web inbox (FR-02-R07, research R7): polls every 30 s while the tab is visible and right after it becomes visible.
 * Cleared as soon as the session is gone (FR-01-A06).
 */
@Injectable({ providedIn: "root" })
export class NotificationsManagement {
  private readonly api = inject(ApiClient);
  private readonly auth = inject(AuthManagement);
  readonly inbox = signal<NotificationInbox>(EMPTY);
  readonly error = signal("");

  constructor() {
    effect((onCleanup) => {
      if (this.auth.state().status !== "authenticated") {
        this.inbox.set(EMPTY);
        this.error.set("");
        return;
      }
      void this.refresh();
      const timer = setInterval(() => {
        if (document.visibilityState === "visible") void this.refresh();
      }, POLL_MS);
      const visible = () => {
        if (document.visibilityState === "visible") void this.refresh();
      };
      document.addEventListener("visibilitychange", visible);
      // push-sw.js posts {type:'push'} instead of a system notification while a tab is visible (FR-COM-13).
      const pushed = (event: MessageEvent) => {
        if (event.data?.type === "push") void this.refresh();
      };
      navigator.serviceWorker?.addEventListener("message", pushed);
      onCleanup(() => {
        clearInterval(timer);
        document.removeEventListener("visibilitychange", visible);
        navigator.serviceWorker?.removeEventListener("message", pushed);
      });
    });
  }

  async refresh(): Promise<void> {
    try {
      const inbox = await this.api.get<NotificationInbox>("/api/notifications");
      if (this.auth.state().status === "authenticated") {
        this.inbox.set(inbox);
        this.error.set("");
      }
    } catch (error) {
      if ((error as ApiError).kind !== "unauthorized")
        this.error.set("Không tải được thông báo.");
    }
  }

  async markRead(item: NotificationItem): Promise<void> {
    if (item.read) return;
    try {
      await this.api.post(
        `/api/notifications/${encodeURIComponent(item.id)}/read`,
      );
      this.inbox.update((i) => ({
        unreadCount: Math.max(0, i.unreadCount - 1),
        items: i.items.map((n) =>
          n.id === item.id ? { ...n, read: true } : n,
        ),
      }));
    } catch {
      this.error.set("Không đánh dấu được thông báo.");
    }
  }

  async markAllRead(): Promise<void> {
    try {
      await this.api.post("/api/notifications/read-all");
      this.inbox.update((i) => ({
        unreadCount: 0,
        items: i.items.map((n) => ({ ...n, read: true })),
      }));
    } catch {
      this.error.set("Không đánh dấu được thông báo.");
    }
  }
}
