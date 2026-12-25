import { Component, importProvidersFrom } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideNoopAnimations } from "@angular/platform-browser/animations";
import { provideRouter } from "@angular/router";
import {
  NbDatepickerComponent,
  NbDatepickerModule,
  NbDialogModule,
  NbLayoutModule,
  NbThemeModule,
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
  it("starts from the date of the reminder and keeps its time and zone", async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideNoopAnimations(),
        importProvidersFrom(
          NbThemeModule.forRoot({ name: "default" }),
          NbDialogModule.forRoot(),
          NbDatepickerModule.forRoot(),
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
    const page = fixture.debugElement.query(
        By.directive(RemindersPageComponent),
      ).componentInstance as RemindersPageComponent,
      picker = fixture.debugElement.query(By.directive(NbDatepickerComponent))
        .componentInstance as NbDatepickerComponent<Date>,
      opened = () => {
        picker.show();
        const value = picker.value;
        picker.hide();
        return value;
      };

    page.edit(reminder);
    await fixture.whenStable();
    expect([page.dateText(), page.timeText()]).toEqual(["05/03/2031", "23:40"]);
    expect(opened()?.toDateString()).toBe(new Date(2031, 2, 5).toDateString());
    expect(picker.visibleDate.getMonth()).toBe(2);
    // Picking another day keeps the time.
    page.pickDate(new Date(2031, 2, 20));
    expect(page.state.form().localDueAt).toBe("2031-03-20T23:40");

    // Another reminder, then a new one: nothing of the previous date stays behind.
    page.edit({ ...reminder, id: "r2", localDueAt: "2032-12-24T07:05" });
    await fixture.whenStable();
    expect(opened()?.toDateString()).toBe(
      new Date(2032, 11, 24).toDateString(),
    );
    page.state.cancelEdit();
    await fixture.whenStable();
    expect([page.dateText(), page.timeText()]).toEqual(["", ""]);
    expect(opened()?.getFullYear()).not.toBe(2032);

    // TB-01: a zone this browser does not list is still shown instead of an empty select.
    page.edit({ ...reminder, id: "r3", timeZone: "Etc/GMT-7" });
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector("#reminder-zone").value).toBe(
      "Etc/GMT-7",
    );

    picker.show();
    page.closePicker();
    expect(picker.isShown).toBe(false);
    fixture.destroy();
  });
});
