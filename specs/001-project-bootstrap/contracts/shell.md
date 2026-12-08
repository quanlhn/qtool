# UI contract — FR-01 subset

- `/`: lazy home, app-tool-page có h1 và trạng thái danh mục chưa có công cụ.
- URL không tồn tại: lazy not-found, cùng khung trang và liên kết về `/`.
- Layout sở hữu sidebar, nút mở/thu gọn có aria-label/aria-expanded, main có router-outlet và skip link.
- app-tool-page: input title, vùng [pageActions], vùng nội dung; sở hữu spacing và h1.
- app-error-message: input message/retryable, output retry, alert có ngữ nghĩa.
- Chưa công bố HTTP API. OpenAPI có paths rỗng, không khai báo scheme auth giả.
