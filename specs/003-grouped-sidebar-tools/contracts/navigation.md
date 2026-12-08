# Navigation & Header Contract — FR-01-N01–N07

## Catalog và routes

Bảng17 mục/thứ tự/nhóm ở [spec](../spec.md) là canonical. ToolAvailability union/data fields theo [data-model](../data-model.md). Trong quá trình implement, chỉ chuyển một mục sang ready khi route thật có; trạng thái đích7/10 không được quảng bá trước. Không thêm đăng nhập hoặc route placeholder.

| Tool ID | URL | Tải / quyền |
|---|---|---|
| home | `/` | lazy Home, public |
| svg-library | `/tools/svg-library` | lazy library hiện có, public |
| svg-editor | `/tools/svg-editor` và `?item=<ID>` | lazy editor + guard, public |
| html-css-samples | `/tools/html-css-samples` | lazy samples, public |
| html-entities | `/tools/html-entities` | lazy entities, public |
| regex-library | `/tools/regex-library` | lazy presets library, public |
| regex-tester | `/tools/regex-tester` | lazy tester/worker, public |

ID10 unavailable còn lại: reminders, notes, stopwatch-alarm, bmi, epoch, image-base64, address-generator, calculator, date-calculator, telegram-daily. Wildcard giữ404, hosting SPA fallback. `item` là opaque local ID (không markup/path/filename); route không có item là empty editor. Catalog route không mang query nguồn.

Ready dùng anchor RouterLink/RouterLinkActive/aria-current, khớp chính xác với home. Unavailable dùng button không disabled để còn mở popup, có nhãn “Chưa phát triển”; không href/Router.navigate và không thay history. Nhắc nhở/Ghi chú có nhãn quyền khi có, khác nhãn availability; Telegram quyền chưa chốt dùng planned metadata không cấp quyền.

## Sidebar/popup

- Component nhận readonly grouped view model từ catalog, track tool.id. Nhóm theo Thiết kế/Lập trình/Thời gian/Cá nhân. Một mục Trang chủ trong nhóm Cá nhân, không thêm link Trang chủ thứ18.
- Giữ toggle hiện có; menu overflow-y:auto trong chiều cao khả dụng. Expanded có heading nhóm; compact có tên nhóm hỗ trợ truy cập, icon/tooltip/name cho mọi action. Nhóm có thể vẫn hiển thị dấu phân cách, không yêu cầu thêm collapse từng nhóm.
- Popup có role=dialog, aria-modal=true, labelledby tiêu đề chứa tool.name, text “<Tên> chưa được phát triển”, Đóng và Escape. Focus bắt đầu ở Đóng, Tab/Shift+Tab trong dialog, close trả trigger còn kết nối; nếu trigger không còn dùng được trả toggle sidebar. Một dialog tại một thời điểm; kích hoạt lặp không stack.
- Không dùng dialog này cho dirty navigation. Unavailable action không thay document state, URL, query search, selection hoặc dirty checkpoint.
- Kiểm tra riêng mouse và keyboard: anchor Tab→Enter; button Enter/Space; compact/expanded cùng hành vi.

## Header search theo yêu cầu mới

HeaderToolSearchComponent nằm ở bên phải `nb-layout-header`, sau brand/toggle về DOM order, wrapper margin-inline-start:auto. Desktop input và panel căn mép phải; search có label “Tìm chức năng”, không dùng placeholder thay label. 360px header có thể wrap thành hàng thứ2 căn phải, input/max-width không vượt viewport; panel có max-height/scroll. Header height phải tham gia layout, không đè nội dung/anchor focus; kiểm tra cùng sidebar expanded/compact. Không biến input thành icon-only.

- Root CatalogSearchManagement giữ query/open và computed results từ ready tools. Không import feature page, SVG/IDB/safety, preset text hoặc worker.
- Dùng cùng normalize search tên/keyword hiện có; `THU VIEN SVG`, `icon`, `BIEU TUONG` tìm SVG library. Literal query, không RegExp; query không URL/sessionStorage/localStorage/log.
- Focus input mở panel, query rỗng có7 ready. Gõ cập nhật panel tại chỗ, không tự Router.navigate, không lọc/mất dữ liệu tool hiện tại. Không có kết quả thì thông báo và Xóa tìm kiếm.
- Panel là vùng có label với danh sách anchor thông thường, không role=combobox/listbox nếu chưa triển khai toàn bộ keyboard pattern. Tab/Shift+Tab tới link/clear, Enter/click mở route; input Enter không tự chọn mục đầu hoặc submit đổi trang.
- Escape đóng panel và giữ focus input/query; click ngoài đóng panel. Clear đặtquery='' rồi focus input; giữ panel7 results.
- Chọn kết quả điều hướng qua Router/guard. Navigation thành công đóng panel/xóa query; guard từ chối giữ trang/nháp/query, không báo đã mở. Không bypass editor guard hoặc same-route source confirmation.
- Home bỏ input tìm riêng; card group ready7 vẫn đọc cùng catalog. SVG filter và entity filter riêng không liên kết global query.

## Contracts component/state

AppLayout sở hữu sidebar, header, main/router-outlet; tool pages chỉ dùng app-tool-page. Header input/output là query/open/results và selection event, business navigation do controller/service quyết định. Dialog component nhận toolName, không route/storage input. Các computation/filter/group formatting ở computed hoặc pure function, không trong binding. Mutation/copy/errors dùng component chung.

US1/AC1–AC6, SC-001/SC-007: test17/4/7/10; test search trên7 pages, mouse+keyboard,360px và desktop; header results/clear/empty, dirty cancel; menu scroll/focus, no eager feature code/no auth/network query.
