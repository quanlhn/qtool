# Personal Toolbox

Personal Toolbox dùng Angular/Nebular và Spring Boot/PostgreSQL. Trang chủ có danh mục/tìm kiếm công cụ (FR-01); Thư viện SVG cục bộ tại `/tools/svg-library` hỗ trợ nhập, lọc, khôi phục, đổi tên bộ và bỏ mục (FR-06). Tài khoản, đồng bộ và push chưa triển khai.

Sidebar có17 chức năng chia4 nhóm; chức năng chưa phát triển mở thông báo và giữ nguyên trang. Ô tìm chức năng nằm bên phải header chung. Có thêm Chỉnh SVG đơn giản, Mẫu HTML/CSS, Ký tự HTML, Thư viện regex và Regex tester (FR-07–FR-11). SVG mở từ thư viện bằng nút Chỉnh sửa, lưu bản chỉnh thành mục mới. Regex chạy trong worker có thể hủy, dữ liệu ở lại trình duyệt. Đợt3 thêm7 tiện ích cục bộ: Bấm giờ và báo thức, BMI, Tra epoch, Ảnh sang Base64, Sinh địa chỉ mẫu, Máy tính, Tính ngày (FR-04, FR-05, FR-12–FR-16). Sidebar còn3 mục chưa phát triển: Nhắc nhở, Ghi chú, Thông tin hàng ngày qua Telegram.

## Điều kiện

- Node.js 22.12 trở lên trong nhánh22 (đã dùng22.17.1), npm10.
- JDK17 trở lên và JAVA_HOME trỏ đúng JDK. Maven3.9.16 được cố định qua wrapper; lần chạy đầu cần mạng.
- PostgreSQL khi chạy profile postgres; frontend và backend mặc định không cần CSDL.

## Frontend

```powershell
cd frontend
npm ci
npm start
```

Mở http://localhost:4200. Dev proxy chuyển `/api` tới http://localhost:8080; frontend hiện không gọi API. Angular21 standalone, TypeScript strict, Nebular17 và font Roboto cục bộ.

```powershell
npm run build
npm test -- --watch=false
```

Dữ liệu SVG lưu trong IndexedDB theo origin và browser profile; giữ nguyên host/port khi mở lại. Không cần backend để dùng thư viện. Production/deep link và các lệnh Chrome/fixtures/đo hiệu năng được hướng dẫn tại [frontend/README.md](frontend/README.md); kết quả và giới hạn nghiệm thu tại [validation.md](specs/002-local-svg-library/validation.md).

Hướng dẫn và bằng chứng cho nhóm công cụ mới: [quickstart003](specs/003-grouped-sidebar-tools/quickstart.md), [validation003](specs/003-grouped-sidebar-tools/validation.md).

## Backend

```powershell
cd backend
./mvnw.cmd verify
./mvnw.cmd spring-boot:run
```

Linux/macOS dùng `sh ./mvnw`. Backend chạy cổng8080, chưa có endpoint nghiệp vụ nên truy cập URL sẽ trả404. Xem [backend/README.md](backend/README.md) để bật PostgreSQL/Flyway.

## Quy ước mở rộng

- Đọc [CODING-PRINCIPLES](docs/CODING-PRINCIPLES.md), hiến chương và SRS trước mỗi tính năng.
- Frontend: dùng app-tool-page, app-error-message, theme chung; đăng ký metadata danh mục cùng route lazy của công cụ.
- Backend: package theo tính năng, controller dùng DTO → service → repository, migration có phiên bản; cập nhật [OpenAPI](docs/openapi.yaml) khi thêm endpoint.
- Chốt email/username và web notification/FCM trước tính năng tài khoản/nhắc nhở. Chưa có auth bootstrap hoặc JWT trong lần khởi tạo.
- Production hosting cần fallback các route frontend về index.html và reverse proxy `/api` cùng origin; `proxy.conf.json` chỉ dành cho dev.

[Spec/plan/tasks](specs/001-project-bootstrap/spec.md) và [kết quả kiểm chứng](specs/001-project-bootstrap/validation.md).
