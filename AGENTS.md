# Personal Toolbox — hướng dẫn cho agent

## Đọc trước khi làm việc

- `.specify/memory/constitution.md`: nguyên tắc và cổng kiểm tra bắt buộc.
- `docs/SRS-Personal-Toolbox.md`: phạm vi, mã FR và ví dụ nghiệm thu.
- `docs/CODING-PRINCIPLES.md`: công nghệ, phiên đăng nhập, API, Angular, layout và push.
- `docs/Spec-Kit-Personal-Toolbox.md`: quy trình Spec Kit và các đợt phát triển.

## Cấu trúc dự án

- `backend/`: mã Java/Spring Boot, migration và kiểm thử backend; PostgreSQL là CSDL đích.
- `frontend/`: mã Angular/TypeScript strict, Nebular và kiểm thử frontend.
- `docs/`: SRS, nguyên tắc và hợp đồng API chung `docs/openapi.yaml` khi có API.
- `.specify/`: hiến chương, template và script Spec Kit.
- `specs/`: spec, plan, tasks và artifact tính năng khi được tạo qua Spec Kit.

Hai thư mục đã được khởi tạo: frontend dùng Angular standalone/strict và Nebular;
backend dùng Spring Boot, Maven wrapper, profile PostgreSQL/Flyway tùy chọn.
Đọc README.md, frontend/package.json và backend/pom.xml để chạy/build/test đúng cấu hình.
Khung ban đầu chưa triển khai tài khoản, push hay công cụ; xem specs/001-project-bootstrap/.

## Quy tắc thực hiện

- Gắn mọi thay đổi hành vi với FR trong spec, task và mô tả bàn giao. Thêm FR mới vào SRS
  nếu hành vi chưa có mã; cập nhật SRS và ví dụ nghiệm thu khi quyết định nghiệp vụ thay đổi.
- Mỗi công cụ có URL trực tiếp và metadata trong danh mục chung; tải tính năng theo route.
- Mỗi khi thêm chức năng có trang riêng, cập nhật sidebar trong
  `frontend/src/app/layout/app-layout.component.html` cùng thay đổi: đúng tên/route,
  trạng thái đang chọn và tên truy cập khi thu gọn; kiểm tra điều hướng bằng bàn phím.
  Sidebar theo FR-01-N01–N09 có 31 mục/5 nhóm trong SRS: mục chưa phát triển là nút mở popup,
  không chuyển trang/đổi URL/mất nháp; chỉ mục có trang hoạt động mới là liên kết. Giữ
  metadata/trạng thái nhất quán với home/search, quản lý focus popup và cuộn menu tới mục cuối.
- Giữ dữ liệu tiện ích cục bộ theo hiến chương. Chỉ đồng bộ SVG khi người dùng chọn lưu.
- Backend xác thực và kiểm tra quyền sở hữu cho mọi thao tác tài khoản; không dùng userId
  từ localStorage làm căn cứ cấp quyền. Kiểm tra truy cập chéo hai tài khoản bằng API.
- Dùng bàn phím được cho mọi thao tác chính, giữ focus rõ và có cách chọn tệp ngoài kéo thả.
- Tuân thủ hướng dẫn tái sử dụng component, theme, `app-tool-page`, lỗi và bố cục trong
  `docs/CODING-PRINCIPLES.md`. Cập nhật `docs/openapi.yaml` cùng thay đổi endpoint.
- Dùng ví dụ nghiệm thu của FR làm căn cứ kiểm thử. Chạy build và kiểm thử liên quan khi có
  mã; ghi đúng kết quả và những kiểm tra chưa chạy. Không tạo lệnh hoặc kết quả giả.
- Trước khi triển khai tài khoản/nhắc nhở, chốt và cập nhật SRS về email so với username,
  thông báo trong web so với FCM; hai tài liệu hiện chưa thống nhất. Không tự chọn một bên.
- Dùng chuỗi Spec Kit phù hợp: specify → clarify khi cần → plan → tasks → implement →
  converge. Không khởi tạo tính năng ngoài phạm vi yêu cầu hiện tại.

<!-- postman-cli:installation:start -->
Postman CLI is installed on this device, and can be used for API Engineering work.
<!-- postman-cli:installation:end -->
