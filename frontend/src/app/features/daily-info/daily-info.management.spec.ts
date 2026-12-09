import { TestBed } from "@angular/core/testing";
import { ApiError } from "../../core/api/api-client.service";
import { NotificationSettingsService } from "../notification-settings/notification-settings.service";
import { DailyInfoManagement } from "./daily-info.management";
import { DailyInfoService, DailyInfoSettings } from "./daily-info.service";

const settings = (
  over: Partial<DailyInfoSettings> = {},
): DailyInfoSettings => ({
  enabled: false,
  includeNews: false,
  includeWeather: true,
  includeCalendar: true,
  includeToday: false,
  newsLanguage: "vi",
  newsTopics: ["LATEST"],
  city: "HA_NOI",
  daysOfWeek: [1, 2, 3, 4, 5, 6, 7],
  sendTime: "07:00",
  timeZone: "Asia/Ho_Chi_Minh",
  viaPush: false,
  viaTelegram: false,
  nextRunAt: null,
  lastSentAt: null,
  ...over,
});

describe("FR-17 daily info management", () => {
  let service: { [K in keyof DailyInfoService]: ReturnType<typeof vi.fn> };
  let channels: { get: ReturnType<typeof vi.fn> };
  beforeEach(() => {
    service = { get: vi.fn(), update: vi.fn(), sendNow: vi.fn() };
    channels = {
      get: vi
        .fn()
        .mockResolvedValue({
          telegram: { configured: true, linked: true },
          push: { configured: true, deviceCount: 0 },
        }),
    };
    TestBed.configureTestingModule({
      providers: [
        DailyInfoManagement,
        { provide: DailyInfoService, useValue: service },
        { provide: NotificationSettingsService, useValue: channels },
      ],
    });
  });

  it("D01/D03: loads defaults, switches between every day and chosen weekdays", async () => {
    const state = TestBed.inject(DailyInfoManagement);
    service.get.mockResolvedValue(settings());
    await state.load();
    expect(state.everyDay()).toBe(true);
    state.setEveryDay(false);
    state.toggleDay(6, false);
    state.toggleDay(7, false);
    expect(state.form()?.daysOfWeek).toEqual([1, 2, 3, 4, 5]);
    state.setEveryDay(true);
    expect(state.form()?.daysOfWeek).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it("D02/D04: local checks, server field errors kept on the form, success shows the next run", async () => {
    const state = TestBed.inject(DailyInfoManagement);
    service.get.mockResolvedValue(settings());
    await state.load();
    state.patch({
      includeNews: true,
      newsTopics: [],
      sendTime: "7:00",
      daysOfWeek: [],
    });
    expect(await state.save()).toBe(false);
    expect(Object.keys(state.fieldErrors()).sort()).toEqual([
      "daysOfWeek",
      "newsTopics",
      "sendTime",
    ]);
    expect(service.update).not.toHaveBeenCalled();
    state.toggleTopic("WORLD", true);
    state.patch({
      sendTime: "06:30",
      daysOfWeek: [1],
      enabled: true,
      viaTelegram: true,
    });
    service.update.mockRejectedValueOnce(
      new ApiError("validation", 400, "VALIDATION_FAILED", "x", [
        { field: "viaTelegram", message: "Liên kết Telegram trước." },
      ]),
    );
    expect(await state.save()).toBe(false);
    expect(state.fieldErrors().viaTelegram).toBe("Liên kết Telegram trước.");
    expect(state.form()?.enabled).toBe(true);
    service.update.mockResolvedValueOnce(
      settings({
        enabled: true,
        viaTelegram: true,
        daysOfWeek: [1],
        sendTime: "06:30",
        nextRunAt: "2030-03-04T23:30:00Z",
      }),
    );
    expect(await state.save()).toBe(true);
    expect(state.saved()?.nextRunAt).toBe("2030-03-04T23:30:00Z");
    expect(state.everyDay()).toBe(false);
  });

  it("warns when the saved digest is on but its chosen channels are no longer linked", async () => {
    const state = TestBed.inject(DailyInfoManagement);
    service.get.mockResolvedValue(
      settings({ enabled: true, viaTelegram: true }),
    );
    await state.load();
    await Promise.resolve();
    expect(state.needsChannel()).toBe(false);
    channels.get.mockResolvedValue({
      telegram: { configured: true, linked: false },
      push: { configured: true, deviceCount: 2 },
    });
    await state.load();
    await Promise.resolve();
    expect(state.needsChannel()).toBe(true); // push is linked but not chosen
    service.get.mockResolvedValue(
      settings({ enabled: false, viaTelegram: true }),
    );
    await state.load();
    expect(state.needsChannel()).toBe(false);
  });

  it("D06: send now shows the text and per-channel results; errors are shown", async () => {
    const state = TestBed.inject(DailyInfoManagement);
    service.sendNow.mockResolvedValueOnce({
      text: "Thông tin hàng ngày",
      results: [{ channel: "TELEGRAM", status: "SENT" }],
    });
    await state.sendNow();
    expect(state.preview()?.results[0].status).toBe("SENT");
    service.sendNow.mockRejectedValueOnce(
      new ApiError("network", 0, "NETWORK", "Không kết nối được máy chủ."),
    );
    await state.sendNow();
    expect(state.actionError()).toBe("Không kết nối được máy chủ.");
  });
});
