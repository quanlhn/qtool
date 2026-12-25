# Personal Toolbox

Personal Toolbox dùng Angular/Nebular và Spring Boot/PostgreSQL. Trang chủ có danh mục/tìm kiếm công cụ (FR-01); Thư viện SVG cục bộ tại `/tools/svg-library` hỗ trợ nhập, lọc, khôi phục, đổi tên bộ và bỏ mục (FR-06). Đợt 4 thêm tài khoản username/mật khẩu, Ghi chú, Nhắc nhở có thông báo trong web và lưu bộ SVG vào tài khoản để mở trên thiết bị khác (FR-01, FR-02, FR-03, FR-06). Đợt 5 (feature 006) thêm Cài đặt thông báo `/settings/notifications` (liên kết Telegram, bật push Firebase trên trình duyệt, chọn kênh cho Nhắc nhở) và Thông tin hàng ngày `/tools/daily-info` (lịch âm/dương, thời tiết, tin tức, nhắc/ghi chú hôm nay gửi theo lịch) (FR-02-R08–R09, FR-17, FR-COM-12–15).

Sidebar có 31 chức năng chia 5 nhóm, gập được từng nhóm; chức năng chưa phát triển mở thông báo và giữ nguyên trang. Ô tìm chức năng nằm bên phải header chung. Có thêm Chỉnh SVG đơn giản, Mẫu HTML/CSS, Ký tự HTML, Thư viện regex và Regex tester (FR-07–FR-11). SVG mở từ thư viện bằng nút Chỉnh sửa, lưu bản chỉnh thành mục mới. Regex chạy trong worker có thể hủy, dữ liệu ở lại trình duyệt. Đợt3 thêm7 tiện ích cục bộ: Bấm giờ và báo thức, BMI, Tra epoch, Ảnh sang Base64, Sinh địa chỉ mẫu, Máy tính, Tính ngày (FR-04, FR-05, FR-12–FR-16). Từ đợt 5 mọi mục sidebar đều là trang hoạt động (Nhắc nhở, Ghi chú, Thông tin hàng ngày có nhãn "Yêu cầu đăng nhập"). Đợt 6 (feature 007) thêm 12 công cụ chạy hoàn toàn trên trình duyệt: JSON, Giải mã JWT, Mã hóa văn bản, So sánh văn bản, Giải thích cron, Màu sắc, Gradient và bóng đổ, Nén và đổi cỡ ảnh; nhóm Văn phòng gồm Xử lý văn bản, Đọc số tiền thành chữ, CSV và JSON, Ngày làm việc (FR-18–FR-29). Đợt 7 (feature 008) sửa giao diện theo bản đánh giá 25/12/2026 và thêm Mã QR (văn bản, liên kết, Wi-Fi, danh thiếp, chuyển khoản VietQR) và Lịch âm dương (FR-30, FR-31).

## Điều kiện

- Node.js 22.12 trở lên trong nhánh22 (đã dùng22.17.1), npm10.
- JDK17 trở lên và JAVA_HOME trỏ đúng JDK. Maven3.9.16 được cố định qua wrapper; lần chạy đầu cần mạng.
- PostgreSQL cho backend (profile postgres), hoặc `spring-boot:test-run` dùng PostgreSQL nhúng để dev/kiểm thử. Công cụ cục bộ của frontend vẫn chạy khi không có backend.

## Frontend

```powershell
cd frontend
npm ci
npm start
```

Mở http://localhost:4200. Dev proxy chuyển `/api` tới http://localhost:8080; frontend gọi API cho phiên, ghi chú, nhắc nhở, thông báo và bộ SVG trong tài khoản. Angular21 standalone, TypeScript strict, Nebular17 và font Be Vietnam Pro cục bộ.

```powershell
npm run build
npm test -- --watch=false
```

Dữ liệu SVG lưu trong IndexedDB theo origin và browser profile; giữ nguyên host/port khi mở lại. Không cần backend để dùng thư viện. Production/deep link và các lệnh Chrome/fixtures/đo hiệu năng được hướng dẫn tại [frontend/README.md](frontend/README.md); kết quả và giới hạn nghiệm thu tại [validation.md](specs/002-local-svg-library/validation.md).

Hướng dẫn và bằng chứng cho nhóm công cụ mới: [quickstart003](specs/003-grouped-sidebar-tools/quickstart.md), [validation003](specs/003-grouped-sidebar-tools/validation.md).

## Backend

```powershell
cd backend
./mvnw.cmd verify                 # test tích hợp trên PostgreSQL nhúng
./mvnw.cmd spring-boot:test-run   # API :8080 + PostgreSQL nhúng (dữ liệu mất khi dừng)
```

Linux/macOS dùng `sh ./mvnw`. Chạy với CSDL thật, biến `JWT_SECRET`, `COOKIE_SECURE`: xem [backend/README.md](backend/README.md). Hợp đồng API: [docs/openapi.yaml](docs/openapi.yaml). Hướng dẫn và kết quả đợt 4: [quickstart005](specs/005-accounts-sync/quickstart.md), [validation005](specs/005-accounts-sync/validation.md). Đợt 5: cấu hình Telegram/Firebase ở [docs/NOTIFICATION-CHANNELS-SETUP.md](docs/NOTIFICATION-CHANNELS-SETUP.md) (thiếu biến thì kênh hiện "Máy chủ chưa cấu hình", phần còn lại vẫn chạy), [quickstart006](specs/006-daily-info-push/quickstart.md), [validation006](specs/006-daily-info-push/validation.md).

## Quy ước mở rộng

- Đọc [CODING-PRINCIPLES](docs/CODING-PRINCIPLES.md), hiến chương và SRS trước mỗi tính năng.
- Frontend: dùng app-tool-page, app-error-message, theme chung; đăng ký metadata danh mục cùng route lazy của công cụ.
- Backend: package theo tính năng, controller dùng DTO → service → repository, migration có phiên bản; cập nhật [OpenAPI](docs/openapi.yaml) khi thêm endpoint.
- Đã chốt: username + mật khẩu; thông báo trong web ở đợt 4, push FCM và Telegram ở đợt 5 (bổ sung, thông báo trong web vẫn luôn có). Phiên là JWT trong cookie HttpOnly `PT_SESSION` + CSRF `XSRF-TOKEN`.
- Production hosting cần fallback các route frontend về index.html và reverse proxy `/api` cùng origin; `proxy.conf.json` chỉ dành cho dev. Hướng dẫn chạy local và triển khai lên máy ảo Linux qua Cloudflare Tunnel (tách biệt với project khác): [docs/DEPLOY-LOCAL-VM.md](docs/DEPLOY-LOCAL-VM.md). Triển khai bằng gói miễn phí (Cloudflare Pages + Pages Function proxy `/api` + Render + Neon, domain `tool.quanlhn.com`): [docs/DEPLOY-FREE-CLOUD.md](docs/DEPLOY-FREE-CLOUD.md).

[Spec/plan/tasks](specs/001-project-bootstrap/spec.md) và [kết quả kiểm chứng](specs/001-project-bootstrap/validation.md).
