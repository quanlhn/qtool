# UI / Route Contract — FR-01-P01–P04, FR-06-L01–L10

## Routes và danh mục

- /: HomeComponent lazy hiện có, bổ sung ô tìm công cụ có label và nút xóa bộ lọc.
- /tools/svg-library: route public loadComponent riêng, nằm trước wildcard; feature providers chỉ tạo khi mở route. Title Thư viện SVG | Personal Toolbox.
- Sidebar có liên kết Thư viện SVG đến /tools/svg-library, đánh dấu trang đang mở, giữ aria-label/title khi thu gọn và mở được bằng Tab/Enter (FR-01-P03/P04, FR-06-L10; yêu cầu bổ sung sau Phase1–4).
- Wildcard404 giữ nguyên. Hosting fallback URL frontend về index.html để reload/deep link hoạt động.
- TOOL_CATALOG giữ nguồn duy nhất, thêm ToolDefinition svg-library theo data-model; cả default list/search dùng cùng object. Home chỉ import metadata, không import storage/sanitizer/feature component.
- Quy tắc tìm công cụ normalize NFD + bỏ combining marks + đ/Đ→d + lowercase. Filter tên hoặc từng keyword; query trống hiển thị toàn bộ, không khớp có nút xóa.
- Group labels dùng bốn enum hiện có; hiển thị các nhóm có công cụ. Không tạo link công cụ riêng/editor/cloud chưa có.

## Component và quản lý state

Trang dùng app-tool-page hiện có, action Chọn tệp SVG qua pageActions. AppLayout sở hữu sidebar/main/router-outlet như bootstrap; không tạo layout/h1/padding riêng. Giữ theme Nebular, Roboto14px/400 và focus-visible.

| Thành phần dự kiến | Input / output / trách nhiệm |
|---|---|
| SvgLibraryPageComponent | Controller UI; gọi SvgLibraryManagement, giữ wiring/template; không parse XML/đọc DB hoặc gọi filter formatter trong binding. |
| SvgLibraryManagement | Feature-scoped service; signal cho load/batch/query/draft/mutation; computed danh sách lọc/counts; điều phối validation→thumbnail→transaction. Không HttpClient. |
| SvgImportZoneComponent | input busy; output filesSelected(readonly File[]); native input type=file multiple accept SVG và drag/drop hội tụ cùng luồng. accept chỉ gợi ý, không thay validator. |
| SvgImportResultsComponent | input batch snapshot; render theo entry.id, progress/số thành công/lỗi và từng tên/kết quả; không lưu business state riêng. |
| SvgGridComponent | input readonly filtered metadata/view models; output removeRequested(itemId), viewportChanged(ids); một IntersectionObserver chung, thẻ track item.id; có empty-filter UI. |
| SvgThumbnailComponent | input itemId/name/active; chỉ gọi thumbnail read port khi active trong viewport/overscan, placeholder/lỗi/thử lại; không inject original reader. |
| app-error-message | Tái sử dụng cho load/transaction/preview lỗi với message/retryable và retry output; field errors đặt sát input. |

Khớp hướng controller→management→service của dự án ở tầng điều phối; service ở đây là local IndexedDB/validation/thumbnail, không tạo service-core hoặc request/response DTO API giả.

## Tương tác và accessibility

- Tab tới Chọn tệp SVG, Enter/Space mở picker, chọn nhiều tệp; drop zone có văn bản hướng dẫn và cùng output. Không bắt buộc màn hình dùng kéo thả.
- Ô lọc tên có label, nút xóa bộ lọc; lọc tên toàn bộ metadata, không phân biệt hoa thường, literal includes (không Regex, không gọi normalize trong template).
- Thanh tiến độ có nhãn, aria-valuenow/min/max; aria-live polite thông báo tổng kết và lỗi lưu, không đọc500 kết quả cùng lúc. Không dùng màu làm thông tin duy nhất.
- Kết quả lô và card có tên tệp text, trạng thái text và kích thước bytes hiển thị qua pure pipe/view model. Thumbnail có alt/name phù hợp, không inline SVG.
- Đổi tên bộ: input label, nonempty sau trim, field error có aria-describedby; draft không mất khi ghi lỗi.
- Nút bỏ mục có tên truy cập gồm tên tệp; danh sách track ID giúp bỏ đúng mục trùng tên. Sau commit và card bị bỏ, focus tới thao tác mục kế tiếp/trước đó hoặc vùng bộ trống; không rơi về body.
- Retry lỗi giữ filter/draft và dữ liệu committed. Đang import không cho mở batch mới/rename/remove; lọc, cuộn và các trang khác vẫn dùng được.
- Ở360px, controls wrap, tên dài overflow-wrap, vùng kết quả lô nếu cần cuộn có tên truy cập; không tràn ngang body. Sidebar thu gọn vẫn giữ accessible name và main dùng phần rộng được giải phóng.
- Không hiển thị các thuật ngữ store/index/transaction/sanitizer cho người dùng cuối; thông báo lỗi nêu hành động có thể làm lại.

## Nghiệm thu

Home/search: US3/AC1–AC4. Import/picker/drop/quota: US1/AC1–AC7. Restore/filter/read error: US2/AC1–AC5. Rename/remove/failure/focus: US4/AC1–AC3. Kiểm tra thủ công keyboard/picker/drop/360px theo SC-005, ngoài kiểm thử tự động.
