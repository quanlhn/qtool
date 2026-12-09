import { TestBed } from "@angular/core/testing";
import { signal } from "@angular/core";
import { ApiClient } from "../../core/api/api-client.service";
import { AuthManagement, AuthState } from "../../core/auth/auth.management";
import { NotificationsManagement, POLL_MS } from "./notifications.management";

const item = {
  id: "n1",
  reminderId: "r1",
  reminderTitle: "Gọi",
  dueAt: "",
  timeZone: "UTC",
  createdAt: "",
  read: false,
};

describe("FR-02-R07 in-web inbox", () => {
  it("polls while signed in and visible, refreshes on tab return, clears on logout", async () => {
    vi.useFakeTimers();
    const state = signal<AuthState>({
      status: "authenticated",
      user: { userId: "u", username: "an", expiresAt: "" },
    });
    const api = {
      get: vi.fn().mockResolvedValue({ unreadCount: 1, items: [item] }),
      post: vi.fn().mockResolvedValue(undefined),
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: ApiClient, useValue: api },
        { provide: AuthManagement, useValue: { state } },
      ],
    });
    const inbox = TestBed.inject(NotificationsManagement);
    TestBed.tick();
    await vi.advanceTimersByTimeAsync(0);
    expect(api.get).toHaveBeenCalledTimes(1);
    expect(inbox.inbox().unreadCount).toBe(1);
    await vi.advanceTimersByTimeAsync(POLL_MS);
    expect(api.get).toHaveBeenCalledTimes(2);
    document.dispatchEvent(new Event("visibilitychange"));
    await vi.advanceTimersByTimeAsync(0);
    expect(api.get).toHaveBeenCalledTimes(3);
    await inbox.markRead(inbox.inbox().items[0]);
    expect(api.post).toHaveBeenCalledWith("/api/notifications/n1/read");
    expect(inbox.inbox()).toEqual({
      unreadCount: 0,
      items: [{ ...item, read: true }],
    });
    state.set({ status: "guest" });
    TestBed.tick();
    expect(inbox.inbox()).toEqual({ unreadCount: 0, items: [] });
    await vi.advanceTimersByTimeAsync(POLL_MS * 2);
    expect(api.get).toHaveBeenCalledTimes(3);
    vi.useRealTimers();
  });
});
