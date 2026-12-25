# Frontend

Angular21 standalone/TypeScript strict, Nebular17, font Be Vietnam Pro được đóng gói cục bộ. Trang chủ tìm công cụ theo tên/từ khóa không dấu (FR-01). Thư viện SVG tại `/tools/svg-library` hỗ trợ nhập, tìm tên, khôi phục sau reload, đổi tên bộ và bỏ mục theo ID (FR-06). Tài khoản chưa triển khai.

Ô tìm chức năng ở bên phải header trên mọi trang; sidebar 31 mục/5 nhóm, mọi mục là trang hoạt động; nhóm gập được, trạng thái gập lưu ở localStorage `pt-nav-folded`. Đợt 4: `/login`, `/register`, `/tools/notes`, `/tools/reminders`, `/tools/svg-library/account/:id` (trang riêng cần đăng nhập). Đợt 5: `/settings/notifications` (liên kết Telegram, bật/tắt push trình duyệt, kênh Nhắc nhở, Gửi tin thử) và `/tools/daily-info`, đều cần đăng nhập. Push dùng `firebase` (chỉ tải ở trang cài đặt) và service worker riêng `public/push-sw.js`; token push của trình duyệt lưu ở localStorage `pt-push-token`, bị gỡ khỏi tài khoản khi đăng xuất. Cấu hình Firebase web lấy từ `GET /api/push/config`, không đặt trong mã frontend. Trang đợt003: `/tools/svg-editor`, `/tools/html-css-samples`, `/tools/html-entities`, `/tools/regex-library`, `/tools/regex-tester`. Trang đợt004: `/tools/stopwatch-alarm`, `/tools/bmi`, `/tools/epoch`, `/tools/image-base64`, `/tools/address-generator`, `/tools/calculator`, `/tools/date-calculator`; mọi tính toán chạy trên trình duyệt, không lưu sau khi rời trang. Trang đợt007: `/tools/json-formatter`, `/tools/jwt-decoder`, `/tools/text-encoder`, `/tools/text-diff`, `/tools/cron-explainer`, `/tools/color-tools`, `/tools/css-gradient-shadow`, `/tools/image-compressor`, `/tools/text-cleaner`, `/tools/money-to-words`, `/tools/csv-json`, `/tools/working-days`; chỉ danh sách ngày lễ được lưu (`pt-workdays-holidays`) khi người dùng chọn Nhớ. Trang đợt008: `/tools/qr-code` (thư viện `qrcode-generator`, MIT; test đọc lại mã bằng `jsqr`, Apache-2.0, chỉ dùng khi phát triển) và `/tools/lunar-calendar` (ngày tự đặt lưu ở localStorage `pt-lunar-events`). Trang có ô chọn ngày nhập `shared/dmy-datepicker.module.ts` thay cho `NbDatepickerModule`. Editor nhận `?item=<ID cục bộ>` từ card thư viện, giữ bản gốc, xuất hoặc lưu mục mới. Không truyền nội dung SVG/regex lên URL hoặc API.

`npm run test:tools:browser` chạy Chrome với profile riêng tại APP_URL (mặc định production `http://127.0.0.1:14200`). Suite kiểm tra sidebar/header bằng chuột và bàn phím, worker timeout/Dừng/offline, clipboard, mẫu UI và editor download/reopen/source integrity. Đặt APP_URL=`http://127.0.0.1:14201` trên browser-test build để có thêm native save-abort/read-retry/counters. Đầu ra ở `.cache/grouped-tools/`; xem [validation003](../specs/003-grouped-sidebar-tools/validation.md). Kiểm thử tự động không thay thế gate kiểm tra bằng tay.

`npm run test:office-tools:browser` mở 12 trang đợt 007 ở 1280 và 360 px, kiểm tra tràn ngang, kết quả mẫu, bàn phím sidebar và việc nội dung nhập không nằm trong URL, request hay console; xem [validation007](../specs/007-office-dev-design-tools/validation.md).

`npm run test:accounts:browser` chạy kịch bản đợt 4 với backend thật: chạy `./mvnw.cmd spring-boot:test-run` trong backend/, `$env:API_ORIGIN='http://localhost:8080'; npm run serve:dist`, rồi script (APP_URL mặc định :14200; đặt thêm NO_API_URL tới một `serve:dist` không có API_ORIGIN để kiểm tra lỗi kết nối). Không đặt `API_ORIGIN` thì `serve:dist` trả 503 cho `/api/*`. Đầu ra `.cache/accounts-sync/`; xem [validation005](../specs/005-accounts-sync/validation.md).

`npm run test:utilities:browser` (mặc định APP_URL production `http://127.0.0.1:14200`) kiểm tra7 tiện ích đợt004: sidebar16/1 và mở bằng bàn phím, reload/360px, báo thức với đồng hồ giả lập (reo, bỏ lỡ, âm thanh bị chặn), cảnh báo rời trang, máy tính bằng phím và nút, ảnh→Data URL so SHA-256, sao chép, sinh100 MAC/IPv6 và dò dữ liệu nhập không lọt ra request/console. Đầu ra ở `.cache/standalone-utilities/`; xem [validation004](../specs/004-standalone-utilities/validation.md).

Worker tải khi Chạy lần đầu. Sau khi asset đã tải/còn trong cache, tester có thể chạy lại khi offline; static server cache JS có hash và revalidate HTML. Không fallback chạy regex trên main thread. Không hứa first-load offline/PWA. Browser không hỗ trợ Worker/clipboard sẽ báo rõ hoặc cho chọn mã thủ công.

```powershell
npm ci
npm start
npm run build
npm test -- --watch=false
```

Sau khi npm start đang chạy, dùng `npm run test:browser` để kiểm tra bằng Chrome cài sẵn (không tải thêm trình duyệt). Tùy chỉnh CHROME_PATH và APP_URL khi cần. Script kiểm tra Enter/Space/Tab, skip link, focus, chiều rộng sidebar, 360px, deep-link/reload và font cục bộ; ảnh tại `.cache/browser-smoke/` ở gốc repository.

CDK ghim21.0.0: Nebular17 dùng export nội bộ `_VIEW_REPEATER_STRATEGY` đã bị bỏ trong CDK21.2. Không tăng CDK chỉ dựa trên peerDependencies; cần chạy build và smoke test. Budget ban đầu1.1MB cảnh báo/1.5MB lỗi bao gồm theme Nebular; nội dung công cụ tải theo route.

Dev server http://localhost:4200; `/api/**` proxy về8080. Khi mở website, frontend gọi `GET /api/auth/me` để khôi phục phiên từ cookie. Production cần fallback deep link về index.html và proxy `/api` ở hosting.

## Cấu trúc

- `src/app/core/catalog/tool-catalog.ts`: nguồn metadata chung cho danh mục và tìm kiếm; `catalog-search.ts` chuẩn hóa tiếng Việt. Các enum có giá trị tường minh.
- `src/app/layout/`: sidebar Nebular và main/router-outlet; mở/thu gọn bằng bàn phím.
- `src/app/shared/`: app-tool-page (title, pageActions, nội dung), app-error-message (message, retryable, retry output).
- `src/app/features/`: mỗi trang standalone; khai báo loadComponent trong app.routes.ts. Thư viện chuyên biệt chỉ import ở route công cụ tương ứng.
- `src/styles.scss`: token thiết kế (`--pt-*`) và theme Nebular, typography Be Vietnam Pro 15px/400, spacing, focus và breakpoint dùng chung. Vùng bảng/mã sau này dùng `.scroll-region` và tên truy cập phù hợp.

Trước khi thêm package, kiểm tra Nebular và peerDependencies. Không dùng --force/--legacy-peer-deps để bỏ qua tương thích. Không gọi hàm tính lọc/sắp xếp/format trong template. Dữ liệu công cụ cục bộ không gửi API/telemetry.

## Kiểm chứng Thư viện SVG

Giữ nguyên host/port khi nhập và mở lại: dữ liệu IndexedDB thuộc từng origin và browser profile. Xóa dữ liệu website sẽ xóa bộ cục bộ. Không cần chạy backend. SVG được kiểm tra rồi chuyển thành PNG preview; original giữ nguyên bytes trong store riêng.

```powershell
npm run fixtures:svg
node node_modules/@angular/cli/bin/ng.js build --configuration=browser-test
$env:DIST_DIR = 'browser-test/browser'
$env:PORT = '14201'
npm run serve:dist
```

Terminal khác, từ `frontend/`: `npm run test:svg:browser` (mặc định `http://127.0.0.1:14201`). Suite dùng Chrome cài sẵn, profile/DB riêng, kiểm tra home/search, picker/drop500+1, bytes/PNG, rollback, reload, filter, offline, viewport, rename/remove/retry/focus và network. Đây là kiểm thử tự động; kiểm tra bằng tay vẫn là cổng riêng. Bản `browser-test` có fault bridge, chỉ dùng kiểm thử.

Production: `npm run build`, mở terminal mới chạy `npm run serve:dist` (không đặt DIST_DIR, PORT mặc định14200), rồi terminal khác chạy `npm run measure:svg`. Script nhập500 SVG và đo5 lượt, ghi `.cache/svg-library/performance.json`. Chỉ chứng nhận SC-003/SC-004 trên máy4 lõi vật lý/8GB theo SRS. APP_URL/CHROME_PATH tùy chỉnh được cho các script Chrome.

Trạng thái nghiệm thu và vấn đề còn chờ chốt: [validation.md](../specs/002-local-svg-library/validation.md). Không coi build thành công là đã hoàn tất MVP.
