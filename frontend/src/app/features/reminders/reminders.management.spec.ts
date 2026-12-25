import { TestBed } from "@angular/core/testing";
import { ApiError } from "../../core/api/api-client.service";
import { deviceTimeZone } from "../../shared/time-zones";
import { RemindersManagement } from "./reminders.management";
import { Reminder, RemindersService } from "./reminders.service";
import { NotificationSettingsService } from "../notification-settings/notification-settings.service";

const r = (
  id: string,
  status: Reminder["status"],
  dueAt: string,
  completedAt: string | null = null,
): Reminder => ({
  id,
  title: id,
  content: "",
  localDueAt: "2030-01-01T09:00",
  timeZone: "UTC",
  dueAt,
  status,
  scheduleVersion: 0,
  completedAt,
});

describe("FR-02 reminders management", () => {
  let service: { [K in keyof RemindersService]: ReturnType<typeof vi.fn> };
  beforeEach(() => {
    service = {
      list: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      complete: vi.fn(),
      delete: vi.fn(),
    };
    TestBed.configureTestingModule({
      providers: [
        RemindersManagement,
        { provide: RemindersService, useValue: service },
        {
          provide: NotificationSettingsService,
          useValue: {
            get: vi.fn().mockResolvedValue({
              reminderPush: true,
              reminderTelegram: false,
            }),
          },
        },
      ],
    });
  });

  it("R02: two sections — upcoming by due time, completed newest first", async () => {
    const state = TestBed.inject(RemindersManagement);
    service.list.mockResolvedValue([
      r("b", "PENDING", "2030-01-02T00:00:00Z"),
      r("done1", "COMPLETED", "2030-01-01T00:00:00Z", "2030-01-01T01:00:00Z"),
      r("a", "DUE", "2030-01-01T00:00:00Z"),
      r("done2", "COMPLETED", "2030-01-03T00:00:00Z", "2030-01-02T01:00:00Z"),
    ]);
    await state.load();
    expect(state.upcoming().map((x) => x.id)).toEqual(["a", "b"]);
    expect(state.completed().map((x) => x.id)).toEqual(["done2", "done1"]);
    await Promise.resolve();
    expect(state.channels()).toBe("Trong web + Push"); // FR-02-R08
  });

  it("R01: defaults to the device time zone and maps server field errors to fields", async () => {
    const state = TestBed.inject(RemindersManagement);
    expect(state.form().timeZone).toBe(deviceTimeZone());
    expect(await state.save()).toBe(false);
    expect(state.fieldErrors()).toEqual({
      title: "Nhập tiêu đề.",
      localDueAt: expect.stringContaining("Nhập đủ ngày"),
    });
    state.patch({ title: "Gọi", localDueAt: "2020-01-01T09:00" });
    service.create.mockRejectedValueOnce(
      new ApiError("validation", 400, "VALIDATION_FAILED", "x", [
        { field: "localDueAt", message: "Chọn thời điểm trong tương lai." },
      ]),
    );
    expect(await state.save()).toBe(false);
    expect(state.fieldErrors().localDueAt).toBe(
      "Chọn thời điểm trong tương lai.",
    );
    expect(state.form().title).toBe("Gọi");
  });

  it("R05/R06: edit, complete and delete update the list from server responses", async () => {
    const state = TestBed.inject(RemindersManagement);
    service.list.mockResolvedValue([r("a", "PENDING", "2030-01-01T00:00:00Z")]);
    await state.load();
    state.edit(state.items()[0]);
    state.patch({ localDueAt: "2030-01-05T09:00" });
    service.update.mockResolvedValueOnce({
      ...r("a", "PENDING", "2030-01-05T09:00:00Z"),
      scheduleVersion: 1,
    });
    expect(await state.save()).toBe(true);
    expect(state.editing()).toBeNull();
    expect(state.items()[0].scheduleVersion).toBe(1);
    service.complete.mockResolvedValueOnce(
      r("a", "COMPLETED", "2030-01-05T09:00:00Z", "2030-01-01T00:00:00Z"),
    );
    await state.complete(state.items()[0]);
    expect(state.completed().map((x) => x.id)).toEqual(["a"]);
    service.delete.mockResolvedValueOnce(undefined);
    await state.remove(state.items()[0]);
    expect(state.items()).toEqual([]);
  });
});
