import { Component, importProvidersFrom } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideNoopAnimations } from "@angular/platform-browser/animations";
import { provideRouter } from "@angular/router";
import {
  NbDateTimePickerComponent,
  NbDatepickerModule,
  NbDialogModule,
  NbLayoutModule,
  NbThemeModule,
  NbTimepickerModule,
} from "@nebular/theme";
import { By } from "@angular/platform-browser";
import { NotificationSettingsService } from "../notification-settings/notification-settings.service";
import { RemindersPageComponent } from "./reminders-page.component";
import { Reminder, RemindersService } from "./reminders.service";

const reminder: Reminder = {
  id: "r1",
  title: "Gọi điện",
  content: "",
  localDueAt: "2031-03-05T23:40",
  timeZone: "UTC",
  dueAt: "2031-03-05T23:40:00Z",
  status: "PENDING",
  scheduleVersion: 0,
  completedAt: null,
};

// Nebular overlays need a layout around the page.
@Component({
  imports: [NbLayoutModule, RemindersPageComponent],
  template: `<nb-layout
    ><nb-layout-column><app-reminders-page /></nb-layout-column
  ></nb-layout>`,
})
class HostComponent {}

describe("FR-02-R05 date picker while editing a reminder", () => {
  it("starts from the date and time of the reminder, not from today at 00:00", async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideNoopAnimations(),
        importProvidersFrom(
          NbThemeModule.forRoot({ name: "default" }),
          NbDialogModule.forRoot(),
          NbDatepickerModule.forRoot(),
          NbTimepickerModule.forRoot({ twelveHoursFormat: false }),
        ),
        {
          provide: RemindersService,
          useValue: { list: () => Promise.resolve([reminder]) },
        },
        {
          provide: NotificationSettingsService,
          useValue: { get: () => Promise.reject(new Error("off")) },
        },
      ],
    });
    vi.spyOn(window, "scrollTo").mockImplementation(() => undefined);
    const fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
    const page = fixture.debugElement.query(By.directive(RemindersPageComponent))
        .componentInstance as RemindersPageComponent,
      picker = fixture.debugElement.query(By.directive(NbDateTimePickerComponent))
        .componentInstance as NbDateTimePickerComponent<Date>,
      opened = () => {
        picker.show();
        const value = picker.value;
        picker.hide();
        return value;
      };

    page.edit(reminder);
    await fixture.whenStable();
    expect(page.dueText()).toBe("05/03/2031 23:40");
    expect(opened()).toEqual(new Date(2031, 2, 5, 23, 40));
    expect(picker.visibleDate).toEqual(new Date(2031, 2, 5, 23, 40));

    // Another reminder, then a new one: nothing of the previous date stays behind.
    page.edit({ ...reminder, id: "r2", localDueAt: "2032-12-24T07:05" });
    await fixture.whenStable();
    expect(opened()).toEqual(new Date(2032, 11, 24, 7, 5));
    page.state.cancelEdit();
    await fixture.whenStable();
    expect(page.dueText()).toBe("");
    expect(opened()?.getFullYear()).not.toBe(2032);

    picker.show();
    page.closePicker();
    expect(picker.isShown).toBe(false);
    fixture.destroy();
  });
});
