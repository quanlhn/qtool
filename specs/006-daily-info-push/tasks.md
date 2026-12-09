# Tasks: Thông tin hàng ngày, push Firebase, Telegram và cài đặt thông báo

Input: [plan.md](plan.md), [spec.md](spec.md), [data-model.md](data-model.md), [research.md](research.md), [contracts/README.md](contracts/README.md), [quickstart.md](quickstart.md). Kỳ vọng cụ thể ở AC trong spec; task chỉ dẫn mã. Không có `.specify/extensions.yml`.

Quy ước chung (không nhắc lại): backend truy vấn lọc owner theo phiên, lỗi `ApiError`, không log token/mã/nội dung tin (FR-COM-08/14); frontend dùng `app-tool-page`, nhãn, lỗi `aria-invalid` + `aria-describedby` + `role="alert"`, `app-error-message` + Thử lại, trạng thái đang tải (FR-COM-10).

## Phase 1: Setup

- [X] T001 backend/pom.xml + `google-auth-library-oauth2-http`; frontend/package.json + `firebase` (npm install, lockfile). Phụ thuộc: không.

## Phase 2: Foundation

- [X] T002 backend/src/main/resources/db/migration/V2__notification_channels_daily_digest.sql theo data-model.md; application.yaml `app.telegram.*`, `app.firebase.*`, `app.digest.poll-ms`, `app.daily.news.*`. Phụ thuộc: T001.
- [X] T003 backend `channel/` cổng `TelegramGateway`, `PushGateway` + cài đặt thật `TelegramBotApi`, `FcmPushApi` (thiếu cấu hình → `configured()=false`); `daily/` cổng `NewsSource`, `WeatherSource`. Test support: bản giả @Primary trong `support/FakeChannels.java`, nối vào `ApiTestSupport`. Phụ thuộc: T002.

## Phase 3: US1 (P1) — Kênh Telegram/push và kênh cho Nhắc nhở 🎯 MVP

- [X] T004 [US1] Test trước: backend/src/test/java/com/personaltoolbox/channel/ChannelApiTests.java (FR-COM-12/13/15, FR-02-R08, hai tài khoản) và reminder/ReminderDeliveryTests.java (FR-02-R09). Phụ thuộc: T003.
- [X] T005 [US1] backend `channel/` entity/repository/service/controller (settings, link, unlink, test, push config, devices), `TelegramPoller`, `ChannelSender`. Phụ thuộc: T004.
- [X] T006 [US1] backend `reminder/`: `markDueAndNotify` chèn `delivery_pending`, `ReminderDelivery` nhận + gửi, `ReminderScheduler` commit rồi dispatch. Phụ thuộc: T005.
- [X] T007 [US1] frontend `features/notification-settings/` (service, management + spec, page, `push-registration.ts`), `public/push-sw.js`, route `/settings/notifications` + `PRIVATE_PREFIXES`, liên kết ở header-account, `AuthManagement.logout` gỡ token (+ spec), `NotificationsManagement` làm mới khi SW báo, trang Nhắc nhở hiển thị kênh + liên kết. Phụ thuộc: T005.

## Phase 4: US2 (P1) — Thông tin hàng ngày

- [X] T008 [US2] Test trước: daily/LunarCalendarTests, DigestScheduleTests, NewsAndWeatherParserTests (unit); DailyDigestApiTests (D01–D06, T01, nguồn lỗi, 7 ngày Clock giả, trễ 30/90 phút, hai tài khoản). Phụ thuộc: T003.
- [X] T009 [US2] backend `daily/`: `LunarCalendar`, `DigestSchedule`, `RssNewsSource`, `OpenMeteoWeatherSource` (cache 10 phút, timeout 5 s), `DigestComposer`, `DailyDigest` + repository/service/controller/scheduler; `NoteRepository` thêm truy vấn tiêu đề theo khoảng. Phụ thuộc: T008, T005.
- [X] T010 [US2] frontend `features/daily-info/` (service, management + spec, page), route `/tools/daily-info`, catalog FR-17 Ready/Authenticated tên "Thông tin hàng ngày"; catalog-search.spec + header search spec 17/0. Phụ thuộc: T009, T007.

## Phase 5: US3 (P2) — Tài liệu kết nối

- [X] T011 [US3] docs/NOTIFICATION-CHANNELS-SETUP.md (BotFather, biến môi trường, Firebase dự án/tài khoản dịch vụ/web app/VAPID, HTTPS, kiểm tra Gửi thử, lỗi thường gặp). Phụ thuộc: T005.

## Phase 6: Polish & kiểm chứng

- [X] T012 docs/openapi.yaml: 11 operation, schema, ví dụ, `CHANNEL_NOT_CONFIGURED`. Phụ thuộc: T005, T009.
- [X] T013 frontend/scripts browser suites (tools-browser, utilities-browser, browser-smoke, accounts-browser): 17 liên kết / 0 popup, bỏ kiểm tra popup FR-17. Phụ thuộc: T010.
- [X] T014 Chạy `./mvnw.cmd verify`, `npm run build`, `npm test -- --watch=false`, browser suite nếu chạy được; ghi specs/006-daily-info-push/validation.md (PASS/FAIL/NOT RUN + kiểm tra thủ công); cập nhật README.md, backend/README.md, frontend/README.md, CLAUDE.md. Phụ thuộc: T011–T013.
- [ ] T015 Kiểm tra thủ công (người dùng): bot và Firebase thật, quyền push cho phép/từ chối, đăng xuất trên máy dùng chung, bàn phím, 360 px, trạng thái rỗng/đang tải/lỗi. Ghi validation.md. Phụ thuộc: T014.

## Trạng thái triển khai (08/12/2026)

T001–T014 và T016–T018 (convergence) xong; T015 chờ người dùng kiểm tra thủ công (danh sách trong [validation.md](validation.md)).

Sai khác so với plan:

- Repository của `channel/` gom vào một tệp `ChannelRepositories.java` (package-private) thay vì một tệp mỗi repository.
- `ReminderScheduler.markDueAndNotify` chạy trong `TransactionTemplate` rồi mới gọi `ReminderDelivery.dispatch()`, để tin ngoài chỉ gửi sau khi thông báo trong web đã commit (giữ "tối đa một lần" của FR-02-R09).
- `ChannelRepositories.unlinkChatFromOthers` loại trừ chính chủ, để liên kết lại cùng cuộc trò chuyện vào cùng tài khoản không tự gỡ.
- T013: `accounts-browser.mjs` không có kiểm tra 16/1 hay popup FR-17 nên không phải sửa.

## Phase 7: Convergence

- [X] T016 Bỏ lần gửi bản tin khi không kênh **đã chọn** nào sẵn sàng (hiện `DailyDigestService.runDue` chỉ kiểm tra có kênh nào liên kết, nên có thể đặt `lastSentAt` dù không gửi được gì); thêm test trong DailyDigestApiTests per spec Edge Cases (Bản tin), FR-17-D05 (partial)
- [X] T017 Trang Thông tin hàng ngày báo cần liên kết kênh khi bản tin bật mà kênh đã chọn không còn liên kết (đọc trạng thái từ `NotificationSettingsService`), kèm unit test per spec Edge Cases (Bản tin), FR-17-D01 (partial)
- [X] T018 Khi mở Cài đặt thông báo với push đang bật và đã có quyền, lấy lại token FCM; token đổi thì đăng ký token mới và gỡ token cũ, cập nhật `pt-push-token`, kèm unit test per spec Edge Cases (Push: token push đổi), FR-COM-13 (partial)
