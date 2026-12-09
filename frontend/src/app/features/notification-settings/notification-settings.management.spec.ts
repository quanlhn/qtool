import { TestBed } from "@angular/core/testing";
import { ApiError } from "../../core/api/api-client.service";
import { PUSH_TOKEN_KEY } from "../../core/auth/auth.management";
import { NotificationSettingsManagement } from "./notification-settings.management";
import {
  NotificationSettings,
  NotificationSettingsService,
} from "./notification-settings.service";
import { PushPermissionDenied, PushRegistration } from "./push-registration";

const settings = (
  over: Partial<NotificationSettings> = {},
): NotificationSettings => ({
  reminderPush: false,
  reminderTelegram: false,
  telegram: { configured: true, linked: false, botUsername: "bot" },
  push: { configured: true, deviceCount: 0 },
  ...over,
});
const config = {
  configured: true,
  apiKey: "k",
  projectId: "p",
  messagingSenderId: "s",
  appId: "a",
  vapidKey: "v",
};

describe("FR-COM-12/13, FR-02-R08 notification settings management", () => {
  let service: {
    [K in keyof NotificationSettingsService]: ReturnType<typeof vi.fn>;
  };
  let push: {
    supported: ReturnType<typeof vi.fn>;
    permission: ReturnType<typeof vi.fn>;
    obtainToken: ReturnType<typeof vi.fn>;
  };
  beforeEach(() => {
    localStorage.clear();
    service = {
      get: vi.fn(),
      update: vi.fn(),
      createTelegramLink: vi.fn(),
      unlinkTelegram: vi.fn(),
      test: vi.fn(),
      pushConfig: vi.fn(),
      registerDevice: vi.fn(),
      unregisterDevice: vi.fn(),
    };
    push = {
      supported: vi.fn(() => true),
      permission: vi.fn(() => "default"),
      obtainToken: vi.fn(),
    };
    TestBed.configureTestingModule({
      providers: [
        NotificationSettingsManagement,
        { provide: NotificationSettingsService, useValue: service },
        { provide: PushRegistration, useValue: push },
      ],
    });
  });

  it("R08: loads channels into the form and maps field errors from the server", async () => {
    const state = TestBed.inject(NotificationSettingsManagement);
    service.get.mockResolvedValue(settings({ reminderTelegram: true }));
    await state.load();
    expect(state.form()).toEqual({
      reminderPush: false,
      reminderTelegram: true,
    });
    state.patch({ reminderPush: true });
    service.update.mockRejectedValueOnce(
      new ApiError("validation", 400, "VALIDATION_FAILED", "x", [
        { field: "reminderPush", message: "Bật push trước." },
      ]),
    );
    expect(await state.save()).toBe(false);
    expect(state.fieldErrors().reminderPush).toBe("Bật push trước.");
    expect(state.actionError()).toBe("");
    expect(state.form().reminderPush).toBe(true);
  });

  it("COM-13: enabling push registers the token; denial and disable are handled", async () => {
    const state = TestBed.inject(NotificationSettingsManagement);
    expect(state.pushState()).toBe("off");
    service.get.mockResolvedValue(
      settings({ push: { configured: true, deviceCount: 1 } }),
    );
    service.pushConfig.mockResolvedValue(config);
    push.obtainToken.mockResolvedValueOnce("fcm-token");
    await state.enablePush();
    expect(service.registerDevice).toHaveBeenCalledWith("fcm-token");
    expect(localStorage.getItem(PUSH_TOKEN_KEY)).toBe("fcm-token");
    expect(state.pushState()).toBe("on");
    await state.disablePush();
    expect(service.unregisterDevice).toHaveBeenCalledWith("fcm-token");
    expect(localStorage.getItem(PUSH_TOKEN_KEY)).toBeNull();
    expect(state.pushState()).toBe("off");
    push.obtainToken.mockRejectedValueOnce(new PushPermissionDenied());
    await state.enablePush();
    expect(state.pushState()).toBe("denied");
    expect(state.actionError()).toContain("từ chối");
    expect(service.registerDevice).toHaveBeenCalledTimes(1);
  });

  it("COM-13: a rotated token is registered and the old one removed when the page opens", async () => {
    localStorage.setItem(PUSH_TOKEN_KEY, "old-token");
    push.permission.mockReturnValue("granted");
    service.get.mockResolvedValue(
      settings({ push: { configured: true, deviceCount: 1 } }),
    );
    service.pushConfig.mockResolvedValue(config);
    service.registerDevice.mockResolvedValue(undefined);
    service.unregisterDevice.mockResolvedValue(undefined);
    push.obtainToken.mockResolvedValue("new-token");
    const state = TestBed.inject(NotificationSettingsManagement);
    await state.syncPush();
    expect(service.registerDevice).toHaveBeenCalledWith("new-token");
    expect(service.unregisterDevice).toHaveBeenCalledWith("old-token");
    expect(localStorage.getItem(PUSH_TOKEN_KEY)).toBe("new-token");
    push.obtainToken.mockResolvedValue("new-token");
    await state.syncPush(); // same token: registered again (server may have dropped it), nothing to remove
    expect(service.unregisterDevice).toHaveBeenCalledTimes(1);
    localStorage.removeItem(PUSH_TOKEN_KEY);
    await state.syncPush();
    expect(push.obtainToken).toHaveBeenCalledTimes(2);
  });

  it("COM-12: link, refresh after Telegram, unsupported browsers", async () => {
    const state = TestBed.inject(NotificationSettingsManagement);
    service.createTelegramLink.mockResolvedValue({
      url: "https://t.me/bot?start=abc",
      expiresAt: "2030-01-01T00:10:00Z",
    });
    await state.createLink();
    expect(state.link()?.url).toContain("start=abc");
    service.get.mockResolvedValue(
      settings({
        telegram: { configured: true, linked: true, botUsername: "bot" },
      }),
    );
    await state.refreshStatus();
    expect(state.settings()?.telegram.linked).toBe(true);
    expect(state.link()).toBeNull();
    push.supported.mockReturnValue(false);
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        NotificationSettingsManagement,
        { provide: NotificationSettingsService, useValue: service },
        { provide: PushRegistration, useValue: push },
      ],
    });
    expect(TestBed.inject(NotificationSettingsManagement).pushState()).toBe(
      "unsupported",
    );
  });
});
