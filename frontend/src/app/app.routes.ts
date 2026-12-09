import { Routes } from "@angular/router";
import { authGuard } from "./core/auth/auth.guard";

const canLeave = (component: { canLeave(): Promise<boolean> }) =>
  component.canLeave();

export const routes: Routes = [
  {
    path: "",
    pathMatch: "full",
    title: "Trang chủ | Personal Toolbox",
    loadComponent: () =>
      import("./features/home/home.component").then((m) => m.HomeComponent),
  },
  {
    path: "tools/svg-library",
    title: "Thư viện SVG | Personal Toolbox",
    loadComponent: () =>
      import("./features/svg-library/svg-library-page.component").then(
        (m) => m.SvgLibraryPageComponent,
      ),
  },
  {
    path: "tools/svg-editor",
    title: "Chỉnh SVG đơn giản | Personal Toolbox",
    loadComponent: () =>
      import("./features/svg-editor/svg-editor-page.component").then(
        (m) => m.SvgEditorPageComponent,
      ),
    canDeactivate: [
      (component: { canLeave(): Promise<boolean> }) => component.canLeave(),
    ],
  },
  {
    path: "tools/regex-tester",
    title: "Regex tester | Personal Toolbox",
    loadComponent: () =>
      import("./features/regex-tester/regex-tester-page.component").then(
        (m) => m.RegexTesterPageComponent,
      ),
  },
  {
    path: "tools/html-css-samples",
    title: "Mẫu HTML/CSS | Personal Toolbox",
    loadComponent: () =>
      import("./features/html-css-samples/html-css-samples-page.component").then(
        (m) => m.HtmlCssSamplesPageComponent,
      ),
  },
  {
    path: "tools/html-entities",
    title: "Ký tự HTML | Personal Toolbox",
    loadComponent: () =>
      import("./features/html-entities/html-entities-page.component").then(
        (m) => m.HtmlEntitiesPageComponent,
      ),
  },
  {
    path: "tools/regex-library",
    title: "Thư viện regex | Personal Toolbox",
    loadComponent: () =>
      import("./features/regex-library/regex-library-page.component").then(
        (m) => m.RegexLibraryPageComponent,
      ),
  },
  {
    path: "tools/stopwatch-alarm",
    title: "Bấm giờ và báo thức | Personal Toolbox",
    loadComponent: () =>
      import("./features/stopwatch-alarm/stopwatch-alarm-page.component").then(
        (m) => m.StopwatchAlarmPageComponent,
      ),
    canDeactivate: [
      (component: { canLeave(): Promise<boolean> }) => component.canLeave(),
    ],
  },
  {
    path: "tools/bmi",
    title: "BMI | Personal Toolbox",
    loadComponent: () =>
      import("./features/bmi/bmi-page.component").then(
        (m) => m.BmiPageComponent,
      ),
  },
  {
    path: "tools/epoch",
    title: "Tra epoch | Personal Toolbox",
    loadComponent: () =>
      import("./features/epoch/epoch-page.component").then(
        (m) => m.EpochPageComponent,
      ),
  },
  {
    path: "tools/image-base64",
    title: "Ảnh sang Base64 | Personal Toolbox",
    loadComponent: () =>
      import("./features/image-base64/image-base64-page.component").then(
        (m) => m.ImageBase64PageComponent,
      ),
  },
  {
    path: "tools/address-generator",
    title: "Sinh địa chỉ mẫu | Personal Toolbox",
    loadComponent: () =>
      import("./features/address-generator/address-generator-page.component").then(
        (m) => m.AddressGeneratorPageComponent,
      ),
  },
  {
    path: "tools/calculator",
    title: "Máy tính | Personal Toolbox",
    loadComponent: () =>
      import("./features/calculator/calculator-page.component").then(
        (m) => m.CalculatorPageComponent,
      ),
  },
  {
    path: "tools/date-calculator",
    title: "Tính ngày | Personal Toolbox",
    loadComponent: () =>
      import("./features/date-calculator/date-calculator-page.component").then(
        (m) => m.DateCalculatorPageComponent,
      ),
  },
  {
    path: "login",
    title: "Đăng nhập | Personal Toolbox",
    data: { mode: "login" },
    loadComponent: () =>
      import("./features/auth/auth-page.component").then(
        (m) => m.AuthPageComponent,
      ),
  },
  {
    path: "register",
    title: "Đăng ký | Personal Toolbox",
    data: { mode: "register" },
    loadComponent: () =>
      import("./features/auth/auth-page.component").then(
        (m) => m.AuthPageComponent,
      ),
  },
  {
    path: "tools/notes",
    title: "Ghi chú | Personal Toolbox",
    canActivate: [authGuard],
    loadComponent: () =>
      import("./features/notes/notes-page.component").then(
        (m) => m.NotesPageComponent,
      ),
  },
  {
    path: "tools/notes/new",
    title: "Ghi chú mới | Personal Toolbox",
    canActivate: [authGuard],
    canDeactivate: [canLeave],
    loadComponent: () =>
      import("./features/notes/note-editor-page.component").then(
        (m) => m.NoteEditorPageComponent,
      ),
  },
  {
    path: "tools/notes/:id",
    title: "Ghi chú | Personal Toolbox",
    canActivate: [authGuard],
    canDeactivate: [canLeave],
    loadComponent: () =>
      import("./features/notes/note-editor-page.component").then(
        (m) => m.NoteEditorPageComponent,
      ),
  },
  {
    path: "tools/reminders",
    title: "Nhắc nhở | Personal Toolbox",
    canActivate: [authGuard],
    loadComponent: () =>
      import("./features/reminders/reminders-page.component").then(
        (m) => m.RemindersPageComponent,
      ),
  },
  {
    path: "tools/reminders/:id",
    title: "Nhắc nhở | Personal Toolbox",
    canActivate: [authGuard],
    loadComponent: () =>
      import("./features/reminders/reminders-page.component").then(
        (m) => m.RemindersPageComponent,
      ),
  },
  {
    path: "tools/daily-info",
    title: "Thông tin hàng ngày | Personal Toolbox",
    canActivate: [authGuard],
    loadComponent: () =>
      import("./features/daily-info/daily-info-page.component").then(
        (m) => m.DailyInfoPageComponent,
      ),
  },
  {
    path: "settings/notifications",
    title: "Cài đặt thông báo | Personal Toolbox",
    canActivate: [authGuard],
    loadComponent: () =>
      import("./features/notification-settings/notification-settings-page.component").then(
        (m) => m.NotificationSettingsPageComponent,
      ),
  },
  {
    path: "tools/svg-library/account/:collectionId",
    title: "Bộ SVG trong tài khoản | Personal Toolbox",
    canActivate: [authGuard],
    loadComponent: () =>
      import("./features/svg-library/account/svg-account-collection-page.component").then(
        (m) => m.SvgAccountCollectionPageComponent,
      ),
  },
  {
    path: "**",
    title: "Không tìm thấy trang | Personal Toolbox",
    loadComponent: () =>
      import("./features/not-found/not-found.component").then(
        (m) => m.NotFoundComponent,
      ),
  },
];
