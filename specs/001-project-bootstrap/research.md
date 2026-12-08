# Research

- Decision: Angular21.2.0 + Nebular17.0.0 + CDK21.0.0. Rationale: `npm view @nebular/theme version peerDependencies --json` xác nhận Angular/CDK ^21.0.0; [release chính thức](https://github.com/akveo/nebular/releases). Build thực tế phát hiện CDK21.2 bỏ export nội bộ _VIEW_REPEATER_STRATEGY mà Nebular sử dụng, nên ghim CDK21.0.0. Alternatives: Angular mới hơn không thỏa peerDependencies; không dùng --legacy-peer-deps hoặc sửa node_modules. Các Angular package dùng cùng bản21.2.0 được registry cung cấp đầy đủ.
- Decision: Boot3.5.16, Java17. Rationale: [system requirements](https://docs.spring.io/spring-boot/3.5/system-requirements.html) hỗ trợ Java17–25 và Maven>=3.6.3; POM Maven Central trả200. Alternatives: Boot4 không cần thiết cho khung ban đầu.
- Decision: PostgreSQL/Flyway trong profile riêng. Rationale: khung chạy ngay, chưa tạo schema nghiệp vụ giả. Alternatives: H2 không đại diện PostgreSQL; bắt buộc DB ở lần chạy đầu không cần thiết.
- Decision: Chưa thêm Security/JWT/FCM vì chưa có tài nguyên tài khoản/API và nghiệp vụ cần chốt. Endpoint riêng sau này phải có bảo vệ máy chủ và OpenAPI.
- Decision: Roboto từ @fontsource/roboto để không cần Google Fonts lúc chạy.
