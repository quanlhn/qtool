# Personal Toolbox

Khung dự án Angular/Nebular và Spring Boot/PostgreSQL. Lần khởi tạo này chuẩn bị phần công khai FR-01; chưa triển khai công cụ, tài khoản, đồng bộ hay push.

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

## Backend

```powershell
cd backend
./mvnw.cmd verify
./mvnw.cmd spring-boot:run
```

Linux/macOS dùng `sh ./mvnw`. Backend chạy cổng8080, chưa có endpoint nghiệp vụ nên truy cập URL sẽ trả404. Xem [backend/README.md](backend/README.md) để bật PostgreSQL/Flyway.

## Quy ước mở rộng

- Đọc [CODING-PRINCIPLES](docs/CODING-PRINCIPLES.md), hiến chương và SRS trước mỗi tính năng.
- Frontend: dùng app-tool-page, app-error-message, theme chung; đăng ký metadata danh mục cùng route lazy của công cụ. Chưa có công cụ thì giữ danh mục rỗng.
- Backend: package theo tính năng, controller dùng DTO → service → repository, migration có phiên bản; cập nhật [OpenAPI](docs/openapi.yaml) khi thêm endpoint.
- Chốt email/username và web notification/FCM trước tính năng tài khoản/nhắc nhở. Chưa có auth bootstrap hoặc JWT trong lần khởi tạo.
- Production hosting cần fallback các route frontend về index.html và reverse proxy `/api` cùng origin; `proxy.conf.json` chỉ dành cho dev.

[Spec/plan/tasks](specs/001-project-bootstrap/spec.md) và [kết quả kiểm chứng](specs/001-project-bootstrap/validation.md).
