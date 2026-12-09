# Implementation Plan: Thông tin hàng ngày, push Firebase, Telegram và cài đặt thông báo (FR-17, FR-02-R08–R09, FR-COM-12–15)

**Branch**: `main` (không tạo/chuyển nhánh; setup-plan trả `BRANCH=006-daily-info-push` theo tên thư mục) | **Date**: 2026-12-08 | **Spec**: [spec.md](spec.md)
**Input**: `specs/006-daily-info-push/spec.md`. Quy tắc nghiệp vụ và nghiệm thu nằm trong spec; plan chỉ ghi cách làm và cách kiểm tra.
**Status**: Implemented — chờ kiểm tra thủ công T015

## Summary

Backend thêm package `channel` (cài đặt thông báo, liên kết Telegram bằng mã một lần + bot hỏi định kỳ, đăng ký trình duyệt push, gửi qua Telegram Bot API và FCM HTTP v1, tin thử), `daily` (cài đặt bản tin, lịch gửi đúng một lần, ghép nội dung: lịch âm tính tại chỗ, RSS, Open-Meteo, nhắc/ghi chú hôm nay) và nối job nhắc nhở với kênh ngoài qua cờ `notification.delivery_pending`. Frontend thêm trang `/settings/notifications`, trang FR-17 `/tools/daily-info`, service worker `push-sw.js`, gỡ push khi đăng xuất; catalog 17/0. Tài liệu `docs/NOTIFICATION-CHANNELS-SETUP.md`.

## Technical Context

**Language/Version**: Java 17, Spring Boot 3.5.x; TypeScript 5.9 strict, Angular 21.2 standalone/OnPush.
**Primary Dependencies**: Backend thêm `com.google.auth:google-auth-library-oauth2-http` (token OAuth2 cho FCM). Telegram/RSS/Open-Meteo dùng `RestClient` + JDK XML/Jackson có sẵn. Frontend thêm `firebase` 13.x, chỉ `import()` động trong trang cài đặt (R2). Lý do/phương án loại: [research.md](research.md).
**Storage**: PostgreSQL, migration V2 (3 bảng mới + 1 cột, [data-model.md](data-model.md)). Frontend: localStorage `pt-push-token`.
**Testing**: JUnit 5 + MockMvc + PostgreSQL nhúng với cổng Telegram/Push/News/Weather giả (R7) và `MutableClock`; unit test lịch âm, parser RSS/thời tiết, tính lịch gửi. Vitest cho management/service frontend. Thủ công: bot và Firebase thật, quyền push, bàn phím, 360 px.
**Target Platform**: JVM + PostgreSQL một instance; Chrome/Edge/Firefox desktop có service worker (push cần HTTPS hoặc localhost).
**Project Type**: Web app monorepo (`backend/` + `frontend/`).
**Performance Goals**: Tin nhắc qua kênh ngoài ≤ 60 s sau hạn (job 15 s); bản tin ≤ 60 s sau giờ hẹn (job 30 s); một bản tin ghép xong < 10 s kể cả khi nguồn ngoài timeout (5 s mỗi nguồn, có cache 10 phút).
**Constraints**: Không log token bot, khóa dịch vụ, token push, mã liên kết, nội dung tin (FR-COM-14); máy chủ khởi động khi thiếu cấu hình kênh (FR-COM-15); bundle ban đầu không tăng đáng kể (firebase chỉ ở lazy chunk).
**Scale/Scope**: 11 operation mới; 2 route frontend mới; 1 service worker.

## Constitution Check

Gate trước Phase 0: PASS. Kênh FCM/Telegram do chủ dự án yêu cầu trực tiếp (không phải tự chọn web vs FCM); username không liên quan. SRS (FR-02-R08–R09, FR-17-*, FR-COM-12–15) và CODING-PRINCIPLES §6 đã cập nhật trước khi triển khai. Gate sau Phase 1: PASS (thiết kế, chưa phải kết quả chạy).

| Nguyên tắc | Áp dụng |
|---|---|
| I — URL/danh mục | `/tools/daily-info` là mục FR-17 `Ready` + `Authenticated` trong catalog (sidebar/home/search tự cập nhật); `/settings/notifications` có URL riêng, guard nhớ returnUrl; không thêm mục sidebar thứ 18. |
| II — Cục bộ / dữ liệu gửi đi | Tiện ích cục bộ không đổi. FR-COM-14 nêu dữ liệu gửi (tiêu đề + giờ nhắc, nội dung bản tin, tin thử), lý do (thông báo khi web đóng) và hành động cho phép (liên kết + chọn kênh). Máy chủ gửi tọa độ thành phố tới dịch vụ thời tiết, không gửi dữ liệu người dùng. |
| III — Quyền sở hữu | Mọi operation lấy owner từ JWT; cài đặt/thiết bị/bản tin lọc theo owner; gỡ token chỉ của chính owner. Đăng xuất gỡ liên kết push trình duyệt này trước khi kết thúc phiên (R8). Test hai tài khoản. |
| IV — Bàn phím | Form dùng input/checkbox/select gốc có nhãn, lỗi gắn trường; nút Liên kết/Bật push/Gửi thử; kiểm tra thủ công. |
| V — Nghiệm thu | Mỗi AC có test tự động hoặc mục thủ công trong [quickstart.md](quickstart.md); kênh thật ghi NOT RUN nếu không có bot/Firebase. |
| VI — FR/SRS | Mã FR mới đã vào SRS; task và validation dẫn mã. |

Technical Constraints: package theo tính năng (`channel`, `daily`), controller DTO record, service, repository; migration V2; OpenAPI cập nhật cùng thay đổi; thông tin xác thực push chỉ phía máy chủ (biến môi trường). Không ngoại lệ.

## Project Structure

### Documentation (this feature)

```text
specs/006-daily-info-push/
  spec.md, checklists/requirements.md, plan.md, research.md, data-model.md, quickstart.md
  contracts/README.md                 # trỏ docs/openapi.yaml + tin gửi ra ngoài + route
docs/openapi.yaml                     # + 11 operation
docs/NOTIFICATION-CHANNELS-SETUP.md   # MỚI: hướng dẫn Telegram + Firebase
```

### Source Code — phần cần đổi

```text
backend/
  pom.xml                                         # + google-auth-library-oauth2-http
  src/main/resources/application.yaml             # app.telegram.*, app.firebase.*, app.digest.*, app.daily.news.*
  src/main/resources/db/migration/V2__notification_channels_daily_digest.sql
  src/main/java/com/personaltoolbox/
    channel/   NotificationSettings(+Repository), PushDevice(+Repository), ChannelSettingsService, ChannelController,
               PushController, ChannelDtos, TelegramGateway + TelegramBotApi + TelegramPoller, PushGateway + FcmPushApi,
               ChannelSender (gửi theo owner, dọn liên kết hỏng, kết quả từng kênh)
    reminder/  ReminderRepository (chèn delivery_pending), ReminderScheduler (tx rồi dispatch), ReminderDelivery
    daily/     DailyDigest(+Repository), DailyDigestService, DailyDigestController, DailyDigestDtos, DailyDigestScheduler,
               DigestSchedule (tính lần kế tiếp), DigestComposer, LunarCalendar, NewsSource + RssNewsSource,
               WeatherSource + OpenMeteoWeatherSource, City, NewsTopic
    note/      NoteRepository (+ tiêu đề sửa trong khoảng thời gian)
  src/test/java/com/personaltoolbox/
    support/ApiTestSupport (cổng giả @Primary), support/FakeChannels
    channel/ChannelApiTests, reminder/ReminderDeliveryTests, daily/DailyDigestApiTests,
    daily/LunarCalendarTests, daily/DigestScheduleTests, daily/NewsAndWeatherParserTests
frontend/
  package.json                                    # + firebase
  public/push-sw.js                               # service worker
  src/app/
    app.routes.ts                                 # /tools/daily-info, /settings/notifications
    core/auth/auth.management.ts, auth.guard.ts   # gỡ push khi đăng xuất; PRIVATE_PREFIXES
    core/catalog/tool-catalog.ts                  # FR-17 Ready (17/0)
    layout/header-account.component.ts            # liên kết Cài đặt thông báo
    features/notification-settings/  page, management, service, push-registration.ts (import firebase động)
    features/daily-info/             page, management, service
    features/notifications/notifications.management.ts   # làm mới khi service worker báo push
    features/reminders/reminders-page.component.ts       # hiển thị kênh + liên kết cài đặt
  scripts/ tools-browser.mjs, utilities-browser.mjs, browser-smoke.mjs, accounts-browser.mjs   # 17/0, không còn popup FR-17
```

**Structure Decision**: Theo feature 005: backend `controller → service → repository`, frontend `component → management → service → core/api`. Tái sử dụng `app-tool-page`, `app-error-message`, `timeZones()`/`deviceTimeZone()` của nhắc nhở, `formatDateTime`, `ApiTestSupport`, `MutableClock`.

## Phase 0 — Research

[research.md](research.md) R1–R8. Không còn NEEDS CLARIFICATION.

## Phase 1 — Design & Contracts

- [data-model.md](data-model.md); [contracts/README.md](contracts/README.md) + `docs/openapi.yaml`; [quickstart.md](quickstart.md).

### Trình tự để bước tasks phân rã

1. Nền: phụ thuộc, migration V2, cấu hình, cổng gateway + bản giả trong test support.
2. US1 backend (settings, Telegram link/poller, push devices, sender, reminder delivery) → frontend (settings page, push SW, logout, reminders link).
3. US2 backend (lịch âm, nguồn tin/thời tiết, composer, schedule, API, job) → frontend (daily page, catalog 17/0).
4. US3 tài liệu; OpenAPI; sửa browser suite cũ; build/test; validation.md.

Không có `.specify/extensions.yml`, nên không có hook.
