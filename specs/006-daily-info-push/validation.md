# Validation: Thông tin hàng ngày, push Firebase, Telegram và cài đặt thông báo

Ngày chạy: 08/12/2026. Máy: Windows 10 Pro, Node 22.17.1, npm 10.9.2, JDK 17, Chrome headless cài sẵn.
CSDL trong test: PostgreSQL nhúng (zonky), Flyway chạy V1 + V2 thật, Hibernate validate.
Telegram, FCM, RSS và Open-Meteo trong test tự động là bản giả `@Primary` (`support/FakeChannels.java`);
**chưa** gửi qua bot hay dự án Firebase thật.

## Lệnh và kết quả tự động

| Lệnh | Kết quả |
|---|---|
| `backend/: ./mvnw.cmd verify` | BUILD SUCCESS, 47 test, 0 lỗi, 0 bỏ qua: AuthApiTests 8, NoteApiTests 5, ReminderApiTests 6, SvgSyncApiTests 5, OwnershipApiTests 1, TextNormalizerTests 2 (cũ, vẫn đạt); mới: ChannelApiTests 6, ReminderDeliveryTests 2, DailyDigestApiTests 6, LunarCalendarTests 2, DigestScheduleTests 2, NewsAndWeatherParserTests 2. |
| `frontend/: npm test -- --watch=false` | 40 file, 154 test đạt (mới: notification-settings.management 4, daily-info.management 4, auth logout gỡ push 1; catalog/header search đổi sang 17 sẵn sàng / 0 chưa phát triển). |
| `frontend/: npm run build` | Exit 0. Initial 1,10 MB, không đổi so với đợt 5; `daily-info`, `notification-settings` và `firebase` là lazy chunk (chỉ tải khi mở trang cài đặt). `/push-sw.js` có trong bản build. Cảnh báo CommonJS css-tree và selector `0%` có từ trước. |
| `npm run test:browser`, `test:tools:browser`, `test:utilities:browser` (`PORT=14220 npm run serve:dist`, `APP_URL=http://localhost:14220`) | PASS với kỳ vọng mới: sidebar 17 liên kết / 0 popup, header search 17, bỏ kiểm tra popup FR-17. Chạy lại sau convergence (T016–T018): `test:browser`, `test:tools:browser` PASS; `test:utilities:browser` lần đầu FAIL ở bước báo thức (`armInTwoMinutes`/`jumpToAlarm`, dòng 83 — phần Bấm giờ/báo thức, không thuộc đợt này), chạy lại ngay PASS toàn bộ. Có thể là kiểm thử chập chờn về thời gian; chưa điều tra thêm. |
| `docs/openapi.yaml` | Đọc bằng SnakeYAML: 27 path, 36 operation, mọi `$ref` tới components đều tồn tại. Tên trường schema đối chiếu với record DTO trong `channel/ChannelDtos.java`, `daily/DailyDigestDtos.java`. |

## Chưa chạy (NOT RUN)

| Kiểm tra | Lý do |
|---|---|
| `npm run test:accounts:browser` | Cần backend `spring-boot:test-run` chạy song song; lượt này không chạy. Script không đổi trong đợt 6, nhưng logout giờ gọi thêm `/api/push/devices/unregister` khi có token push. |
| Gửi thật qua Telegram Bot API và FCM HTTP v1 | Không có token bot / dự án Firebase trên máy này. Chỉ kiểm bằng bản giả và kiểm mã (`TelegramBotApi`, `FcmPushApi`). |
| Nguồn thật VnExpress/BBC RSS, Open-Meteo | Test dùng mẫu dữ liệu tĩnh cho bộ phân tích và bản giả cho API; chưa gọi mạng thật. |
| Service worker `push-sw.js` (hiện thông báo hệ thống / chuyển tin vào tab đang mở) | Không có unit test cho SW; cần trình duyệt có push thật. |
| PostgreSQL thật (profile `postgres`) | Không có thông tin đăng nhập CSDL local; migration V2 chỉ chạy trên PostgreSQL nhúng. |

## Ánh xạ nghiệm thu

| AC / SC | Bằng chứng | Kết quả |
|---|---|---|
| US1/AC1, FR-COM-12, SC-002 | ChannelApiTests `telegramLinkCodeIsOneTimeAndExpires`: URL `https://t.me/<bot>?start=<mã>`, `/start <mã>` liên kết và bot xác nhận; mã đã dùng, thiếu mã, mã quá 10 phút → bot báo không hợp lệ, không liên kết. Unit frontend COM-12: tạo liên kết, Kiểm tra lại. | PASS (bot giả) |
| US1/AC2, FR-COM-12 | ChannelApiTests `chatMovesToTheLatestAccountAndUnlinkStopsSending`, `blockedBotUnlinksAndGoneTokenIsRemoved`: hủy liên kết → Gửi thử trả NOT_LINKED, không gửi nữa; bot bị chặn → kết quả FAILED và tự gỡ liên kết; token FCM bị thu hồi → xóa thiết bị, thiết bị còn lại vẫn nhận. | PASS (bot giả) |
| US1/AC3, FR-COM-13 | Unit frontend COM-13: bật push đăng ký token; từ chối quyền và trình duyệt không hỗ trợ hiện lý do. Hộp xin quyền thật của trình duyệt: thủ công. | PASS (unit); thủ công |
| US1/AC4, FR-COM-13, SC-002 | ChannelApiTests `sameBrowserSwitchingAccountsMovesTheDeviceAndUnregisterIsOwnerOnly`: cùng token đăng ký bởi B chuyển khỏi A; A không gỡ được thiết bị của B. Unit auth: logout gọi unregister trước `/api/auth/logout`. | PASS; đăng xuất trên máy dùng chung thật: thủ công |
| US1/AC5, FR-02-R08 | ChannelApiTests `reminderChannelsRequireLinkedChannels`: chọn Telegram/Push chưa liên kết → 400 tại `reminderTelegram`/`reminderPush`. Unit frontend R08: lỗi trường hiển thị trên form. | PASS |
| US1/AC6, FR-02-R09, SC-001 | ReminderDeliveryTests `bothChannelsSendOnceEvenWhenTheJobRunsAgain`: 1 thông báo trong web, 1 tin Telegram (tiêu đề + giờ hạn), 1 push kèm link `/tools/reminders/<id>`; chạy job lại không gửi thêm. `webOnlyByDefaultAndOtherAccountsUnaffected`: mặc định chỉ trong web. | PASS (kênh giả); 60 giây trên kênh thật: thủ công |
| US1/AC7, FR-02-R09 | `push-sw.js` chuyển tin vào tab đang hiển thị (`postMessage`), `NotificationsManagement` làm mới chuông. | Chưa kiểm tự động; thủ công |
| US1/AC8, FR-COM-08, SC-006 | ChannelApiTests (unregister chỉ của chính mình, liên kết theo phiên), DailyDigestApiTests `settingsAreOwnerScoped`, ReminderDeliveryTests (tài khoản khác không nhận). | PASS |
| US2/AC1, FR-17-D01 | DailyDigestApiTests `defaultsAndValidation`: mặc định tắt, Lịch + Thời tiết, 7 ngày, 07:00, múi giờ từ `?timeZone`; khách → 401. Route `/tools/daily-info` sau `authGuard` (PRIVATE_PREFIXES). | PASS |
| US2/AC2, FR-17-D02–D04 | `defaultsAndValidation`: lỗi tại `sections`, `newsTopics` (> 3), `city`, `daysOfWeek`, `sendTime`, `timeZone`, `viaTelegram`. Unit frontend D02/D04: lỗi giữ trên form, lưu xong hiện lần gửi kế tiếp. | PASS |
| US2/AC3, FR-17-D05, SC-003 | `weekdaysSendFiveDigestsInSevenDaysExactlyOnce`: Clock giả 7 ngày, mỗi 30 phút chạy job 2 lần → đúng 5 bản tin Thứ Hai–Thứ Sáu. DigestScheduleTests: bỏ cuối tuần, giờ DST không tồn tại/lặp. | PASS |
| US2/AC4, FR-17-C01, SC-004 | LunarCalendarTests: Tết 17/02/2026 = Mùng 1/1 Bính Ngọ, 16/02/2026 = 29/12 Ất Tỵ, Tết 2024, tháng 2 nhuận 2023, tháng 6 nhuận 2025, 01/01/2000 = 25/11 Kỷ Mão ngày Mậu Ngọ; giờ hoàng đạo, nạp âm, Nguyệt kỵ, Tam nương. | PASS |
| US2/AC5, FR-17-N01/W01 | NewsAndWeatherParserTests (RSS lấy bài mới nhất, từ chối XXE; Open-Meteo daily). `sendNowComposesAllSections…`: nguồn lỗi → "chưa lấy được", phần còn lại vẫn gửi. | PASS (dữ liệu mẫu) |
| US2/AC6, FR-17-T01 | `sendNowComposesAllSections…`: có "20:00 Chúc Tết" và tiêu đề ghi chú, không có nội dung nhắc/ghi chú. | PASS |
| US2/AC7, FR-17-D06 | `sendNowComposesAllSections…`: trả nội dung + kết quả từng kênh, `nextRunAt` không đổi, `lastSentAt` không đặt. Unit frontend D06. | PASS |
| Edge Cases (Bản tin), FR-17-D05/D01 — T016/T017 | DailyDigestApiTests `runIsSkippedWhenTheChosenChannelWasUnlinked`: kênh đã chọn bị hủy liên kết (kênh khác còn liên kết nhưng không chọn) → không gửi, `lastSentAt` không đặt, lịch vẫn tiến. Unit daily-info: trang báo "kênh đã chọn chưa liên kết" khi bản tin bật. | PASS |
| Edge Cases (Push: token đổi), FR-COM-13 — T018 | Unit notification-settings: mở trang khi push bật + đã có quyền → lấy lại token, đăng ký token mới, gỡ token cũ, cập nhật `pt-push-token`; token không đổi thì chỉ đăng ký lại. Token xoay vòng thật của FCM: thủ công. | PASS (unit) |
| US2/AC8, FR-17-D05, SC-003 | `lateRunsCatchUpWithinAnHourOnly`: trễ 30 phút gửi bù 1, trễ 90 phút gửi 0, lần kế tiếp đúng lịch; tắt → không gửi. | PASS |
| US3/AC1, FR-COM-15 | `docs/NOTIFICATION-CHANNELS-SETUP.md`: BotFather, biến môi trường, Firebase (dự án, tài khoản dịch vụ, web app, VAPID), HTTPS/iOS, kiểm tra, lỗi thường gặp; chỉ có giá trị giữ chỗ. | PASS (rà tài liệu); làm theo trên dự án thật: thủ công |
| US3/AC2, FR-COM-15, SC-005 | ChannelApiTests `unconfiguredChannelsAreReportedAndRefused`: thiếu cấu hình → `configured=false`, tạo liên kết/đăng ký push → 409 `CHANNEL_NOT_CONFIGURED`. Mọi suite khác chạy không có cấu hình kênh → máy chủ khởi động bình thường. | PASS |
| US3/AC3, FR-COM-15 | ChannelApiTests: Gửi thử trả kết quả từng kênh (SENT / NOT_LINKED / FAILED / NOT_CONFIGURED). | PASS (kênh giả) |
| SC-005, FR-COM-14 | ChannelApiTests `telegramLinkCodeIsOneTimeAndExpires` bắt log (`CapturedOutput`): không chứa mã liên kết (đã dùng và hết hạn) hay nội dung tin bot. Token bot/FCM: rà mã — `TelegramBotApi`, `FcmPushApi`, `TelegramPoller` chỉ log mã trạng thái hoặc tên lớp exception (URL Telegram chứa token nên không log message). | PASS (log test + rà mã) |
| FR-01-A09 / FR-01-N01–N06 | Catalog 17 sẵn sàng / 0 chưa phát triển; sidebar 17 liên kết trong browser suite. | PASS |

## Kiểm tra thủ công còn lại (T015, người dùng thực hiện)

Ghi kết quả vào bảng này khi chạy.

| # | Kiểm tra | Kết quả |
|---|---|---|
| 1 | Bot thật: đặt `TELEGRAM_BOT_TOKEN`/`TELEGRAM_BOT_USERNAME`, Tạo liên kết Telegram → Start → Kiểm tra lại hiện "Đã liên kết"; Gửi tin thử nhận tin; Hủy liên kết rồi gửi thử → không nhận. | Chưa chạy |
| 2 | Firebase thật (5 biến `FIREBASE_*`), trên `http://localhost` hoặc HTTPS: Bật push → cho phép → "Gửi tin thử" hiện thông báo hệ thống khi tab ẩn; khi tab đang hiển thị chỉ chuông cập nhật (US1/AC7). | Chưa chạy |
| 3 | Từ chối quyền thông báo: trang hiện lý do, các chức năng khác vẫn dùng được. | Chưa chạy |
| 4 | Máy dùng chung: A bật push, đăng xuất; B đăng nhập, bật push; nhắc của A đến hạn → trình duyệt không hiện push của A. | Chưa chạy |
| 5 | Nhắc nhở kênh "cả hai", đóng web, chờ đến hạn: trong 60 giây có 1 tin Telegram + 1 push; bấm push mở đúng `/tools/reminders/<id>`. | Chưa chạy |
| 6 | Thông tin hàng ngày: Gửi thử ngay với nguồn thật (RSS, Open-Meteo) — nội dung và liên kết bài đọc được. | Chưa chạy |
| 7 | Bàn phím: Tab qua toàn bộ `/settings/notifications` và `/tools/daily-info` (checkbox, chọn thứ, giờ, múi giờ, nút Lưu/Gửi thử), focus luôn thấy rõ; lỗi trường được đọc nhờ `aria-describedby`. | Chưa chạy |
| 8 | 360 px: hai trang mới không tràn ngang; sidebar thu gọn có tên truy cập "Thông tin hàng ngày". | Chưa chạy |
| 9 | Trạng thái đang tải (mạng chậm), lỗi (tắt backend → thông báo lỗi + Thử lại), rỗng (máy chủ chưa cấu hình kênh → "Máy chủ chưa cấu hình", không có nút bật; bản tin chưa có nhắc/ghi chú → "Không có"). | Chưa chạy |

## Giới hạn đã biết

- Nếu phiên đã hết hạn lúc đăng xuất, máy chủ không xóa được bản ghi trình duyệt push (401 bị bỏ qua, chỉ xóa token cục bộ). Bản ghi còn lại sẽ bị gỡ khi FCM báo token không còn, hoặc chuyển sang tài khoản kế tiếp bật push trên trình duyệt đó.
- Telegram dùng polling, vị trí đọc tin giữ trong bộ nhớ: chỉ chạy một tiến trình backend cho mỗi bot.
