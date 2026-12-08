# Implementation Plan: Khởi tạo project

**Branch**: checkout hiện tại | **Date**: 2026-12-07 | **Spec**: [spec.md](spec.md)

## Summary

Khởi tạo hai ứng dụng độc lập và khung công khai FR-01. Không triển khai tài khoản, push hoặc công cụ. Danh mục rỗng có kiểu dữ liệu để các spec sau đăng ký công cụ và route tải theo nhu cầu.

## Technical Context

**Language/Version**: Java17; TypeScript strict; Node22.17.1.
**Primary Dependencies**: Spring Boot3.5.16, Maven wrapper; Angular21, Nebular17, CDK21, RxJS7, Roboto đóng gói bằng fontsource.
**Storage**: Profile `postgres` bật JPA, PostgreSQL và Flyway; mặc định tắt auto-configuration lưu trữ để khung không cần DB. Chưa có entity/schema nghiệp vụ.
**Testing**: Spring Boot context smoke; Angular unit tests; Playwright kiểm tra khung trang, bàn phím và 360px khi môi trường hỗ trợ.
**Target Platform**: Trình duyệt desktop/mobile, backend JVM.
**Project Type**: Web application.
**Performance Goals**: Lazy route; production bundle trong budget Angular. Không áp dụng phép đo 500 SVG cho lần khởi tạo.
**Constraints**: Không HTTP call giả, không auth flow trước khi chốt nghiệp vụ. Same-origin `/api` qua dev proxy.
**Scale/Scope**: Trang chủ rỗng và 404; backend chưa có controller nghiệp vụ.

## Constitution Check

Trước và sau thiết kế: I đạt với schema danh mục và lazy route; II đạt vì không nhận/gửi dữ liệu công cụ; III chưa áp dụng dữ liệu tài khoản, không thêm auth; IV có skip link, focus, sidebar có nhãn và kiểm tra360px; V build/unit/browser smoke, ghi rõ kiểm tra còn thiếu; VI truy vết khung về FR-01, không đổi SRS nghiệp vụ. Không ngoại lệ hiến chương.

## Project Structure

### Documentation (this feature)

`specs/001-project-bootstrap/`: spec, plan, research, data-model, contracts, quickstart, tasks và validation.

### Source Code (repository root)

```text
frontend/src/app/
  core/catalog/       # enums, ToolDefinition, TOOL_CATALOG
  layout/             # sidebar và main/router-outlet
  shared/             # app-tool-page, app-error-message
  features/           # home, not-found, lazy routes
frontend/src/styles.scss
backend/pom.xml, mvnw, mvnw.cmd
backend/src/main/java/com/personaltoolbox/ToolboxApplication.java
backend/src/main/resources/application*.yaml
backend/src/main/resources/db/migration/README.md
backend/src/test/java/com/personaltoolbox/ToolboxApplicationTests.java
```

**Structure Decision**: Backend theo tính năng khi thêm nghiệp vụ; chưa tạo controller/service/repository rỗng. Angular standalone/OnPush. Profile postgres thay cấu hình loại trừ bằng danh sách rỗng. Flyway và `ddl-auto=validate` quản lý schema. Không thêm API nên `docs/openapi.yaml` có `paths: {}`.
