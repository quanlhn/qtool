# Tasks: Khởi tạo project

**Input**: spec.md, plan.md, research.md, data-model.md, contracts/shell.md.
**Traceability**: FR-01 subset và hạ tầng; chưa hoàn tất FR-01 nghiệp vụ.

## Phase 1: Setup

- [x] T001 Khởi tạo Angular CLI standalone/strict trong frontend/ và Maven Boot trong backend/pom.xml; hoàn thành khi dependency resolve được.
- [x] T002 Thêm .gitignore, .editorconfig và cấu hình môi trường tái lập; không đưa output/secret vào Git.

## Phase 2: Foundational

- [x] T003 Cài Nebular/CDK/Roboto, theme chung frontend/src/styles.scss và dev proxy frontend/proxy.conf.json theo FR-01 foundation.
- [x] T004 [P] Chuẩn bị backend/src/main/resources/application*.yaml, db/migration/README.md và docs/openapi.yaml; không tạo endpoint/schema nghiệp vụ.

## Phase 3: User Story 1 — Nền tảng chạy được

**Goal**: Build/run hai project; **Independent test**: Maven verify và Angular build.

- [x] T005 [US1] Thêm smoke test trong backend/src/test/java/com/personaltoolbox/ToolboxApplicationTests.java, Maven wrapper và hướng dẫn backend/README.md; xác minh mặc định không cần DB.
- [x] T006 [US1] Thêm hướng dẫn PostgreSQL/Flyway trong backend/README.md và chạy kiểm tra profile khi có môi trường; ghi giới hạn trong specs/001-project-bootstrap/validation.md.

## Phase 4: User Story 2 — Khung công khai FR-01

**Goal**: Khung dùng chung thao tác bàn phím; **Independent test**: home/404, toggle, reload,360px.

- [x] T007 [US2] Tạo frontend/src/app/core/catalog/tool-catalog.ts theo data-model.md: ToolDefinition.id, ToolDefinition.name, ToolDefinition.description, ToolDefinition.keywords, ToolDefinition.group, ToolDefinition.access, ToolDefinition.route; danh mục rỗng, FR-01.
- [x] T008 [US2] Tạo frontend/src/app/shared/tool-page.component.ts, error-message.component.ts và frontend/src/app/layout/ theo contracts/shell.md, FR-01.
- [x] T009 [US2] Tạo lazy home/not-found trong frontend/src/app/features/ và frontend/src/app/app.routes.ts; dùng khung chung, không công cụ giả, FR-01.
- [x] T010 [US2] Chạy Angular tests/build và kiểm tra trình duyệt/bàn phím cho FR-01; lưu bằng chứng trong specs/001-project-bootstrap/validation.md.

## Phase 5: Polish

- [x] T011 Viết README.md, cập nhật AGENTS.md đúng cấu trúc mới, ghi kết quả build/test và đối chiếu spec/plan/tasks trong specs/001-project-bootstrap/validation.md.

## Dependencies & Execution Order

T001→T002→T003/T004; T005/T006 sau T004; T007→T008→T009→T010 sau T003. T011 sau hai story. MVP là US1. Các bước backend và frontend độc lập có thể chạy song song; ví dụ Maven verify và Angular build sau khi có cấu hình. Thực hiện từng story rồi xác minh, không triển khai tính năng công cụ/tài khoản.

