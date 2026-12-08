# Research — Sidebar/header và FR-07–FR-11

Date:2026-12-08. Research/design, chưa phải kết quả kiểm thử. Stack lấy từ frontend/package.json và code hiện tại; giữ lockfile. Không đề xuất cài package mới.

## R1 — Shell nhẹ, catalog trạng thái, search header (FR-01-N01–N07)

- Decision: mở rộng ToolDefinition thành union ready(route bắt buộc)/unavailable(không có route). Một catalog17 nhóm theo spec, ready7 sau hoàn thiện. Shell đọc metadata thuần; home và header chỉ ready, sidebar đủ17. Signal/computed cho groups/results; normalize Vietnamese hiện có. Di chuyển input tìm công cụ từ home lên header phải mọi trang, giữ filter SVG độc lập. Quyền Telegram chưa chốt dùng Planned chỉ ở unavailable metadata, không suy ra Public/Authenticated hoặc cấp quyền.
- Rationale: cùng tên/quyền/group không bị lệch; unavailable không biến thành404/đăng nhập. Gõ không navigate, kết quả là list links thường với Tab/Enter/click; tránh thêm combobox keyboard phức tạp khi không cần.
- Alternatives considered:17 routes placeholder làm thay trang trái yêu cầu; hai catalog dễ lệch; đặt search trong home không đáp ứng user. Không chọn backend search cho17 records.
- Sources: code tool-catalog.ts/catalog-search.ts/home/layout; [Angular lazy routing](https://angular.dev/guide/routing/loading-strategies), [Angular signals](https://angular.dev/guide/signals).

## R2 — Dialog/focus và dirty navigation (FR-01-N04/N05, FR-07-E09)

- Decision: NbDialogService từ Nebular hiện có, một dialog unavailable tại một thời điểm, closeOnEsc/autoFocus, CDK focus trap trong content nếu service không bảo đảm. Capture trigger và restore focus sau close. Link ready dùng Router; unavailable button không gọi Router. Editor CanDeactivateFn + confirmation trước same-route source replacement; beforeunload chỉ gắn lúc dirty và khi browser hỗ trợ.
- Rationale: dùng thành phần có sẵn, hỗ trợ click/keyboard cùng semantics. CanDeactivate không đủ cho chọn file mới/đổi query trong cùng instance. Popup không thay URL nên không kích hoạt cảnh báo mất nháp.
- Alternatives considered: alert() không đủ kiểm soát nội dung/focus; tự dựng modal toàn bộ tăng trách nhiệm accessibility. Không dùng guard làm kiểm tra quyền tài khoản.
- Sources: [Nebular Dialog API](https://akveo.github.io/nebular/docs/components/dialog/api/), [WAI modal dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/), [Angular guards](https://angular.dev/guide/routing/route-guards), [MDN beforeunload](https://developer.mozilla.org/en-US/docs/Web/API/Window/beforeunload_event). Xác minh config/type với Nebular17 khi implement, không tăng CDK21.0 chỉ để làm dialog.

## R3 — Source read và reuse storage không phá002 (FR-06-E01–E03)

- Decision: giữ IndexedDBv1/schema4 stores. Thêm port editor-only readSource(itemId) đọc metadata+original bằng get trong cùng readonly transaction; cùng không có→missing, chỉ thiếu một→corrupt/read-failed, transaction lỗi→read-failed. Không dùng loadSnapshot để tìm source, không sửa semantics readOriginal oracle hiện có. Commit bản mới qua adapter hiện có.
- Rationale: readOriginal hiện tại abort cả not-found nên không phân biệt US2/AC8; tách port giúp grid/management không vô tình đọc originals. Read-only source không ensureDefaultCollection, không ghi bộ trống vì lỗi.
- Alternatives considered: đưa Blob lên URL/history state hoặc scan500 originals sai privacy/performance; DB upgrade không cần vì dữ liệu đã đủ; chung full repository cho card mở rộng quyền đọc không cần thiết.
- Sources: code svg-storage.tokens.ts/svg-indexeddb.repository.ts; [002 local-storage contract](../002-local-svg-library/contracts/local-storage.md).

## R4 — Chỉnh SVG có kiểm soát, giữ bản nguồn (FR-07-E02–E06)

- Decision: giữ original Blob bất biến; XML DOM detached clone + node path làm khóa session, không thêm ID vào nguồn. Chỉ shapes trực tiếp không trong defs/symbol/clip/mask/pattern/marker, cũng không trong subtree là target của use; các shape này readonly. Patch riêng fill/stroke/stroke-width qua inline CSS với priority important để thắng stylesheet/presentation attr, giữ declaration/priority khác, không sửa class/stylesheets/gradient/transform. css-tree hiện có để parse/generate declaration có kiểm soát; không lấy computed style của detached tree như style đã render.
- Rationale: chỉ sửa presentation attribute có thể không đổi hình khi CSS thắng. Patch property local không đổi phần tử khác; references/use có thể chia sẻ hình nên không cho chỉnh nguồn gây tác động nhiều instance. Các selector thuộc tính đã ngoài safety profilev1 nên thêm inline property không làm thay selector hợp lệ kiểu [style].
- Alternatives considered: dựng lại SVG từ danh sách path mất defs/attrs; inline user SVG trong app tạo bề mặt thực thi; sửa CSS rule chung thay nhiều hình; normalize toàn tài liệu trái preservation.
- Sources: [MDN XMLSerializer](https://developer.mozilla.org/en-US/docs/Web/API/XMLSerializer/serializeToString), [MDN CSS setProperty](https://developer.mozilla.org/en-US/docs/Web/API/CSSStyleDeclaration/setProperty), code safety profilev1 và [safety contract002](../002-local-svg-library/contracts/svg-safety.md).

## R5 — Revision/PNG/undo/save (FR-07-E05–E09)

- Decision: undo lưu snapshot serialized + selection/dimensions trước mỗi command hợp lệ, không giới hạn số bước mới ngoài spec. Mỗi candidate serialize UTF-8→gatev1→raster PNG trước publish XML/history/preview nhất quán; khóa command xung đột lúc chờ, giữ bản hiện tại khi lỗi. Preview editor contain512×512, thumbnail lưu128×128/version1. Chỉ kết quả cùng documentId/revision mới áp dụng; revoke URLs khi đổi/destroy. Save khóa command/double-save, chuẩn bị tất cả trước atomic commit ID mới; exportedStateId/savedStateId riêng và content stateId phục hồi khi undo để nhận đúng clean checkpoint dù revision tăng.
- Rationale: generation tokens tránh preview/save cũ đè tài liệu mới; SVG xuất có thể đổi serialization nhưng giữ semantic attrs/nodes ngoài property chỉnh; original bytes vẫn bất biến. Tải xuống chỉ xác nhận đã giao tệp cho browser, không tuyên bố OS đã lưu.
- Alternatives considered: undo bằng sanitize output thay nguồn sai invariant; lưu đè source trái FR07; báo saved trước complete sai storage contract. Không yêu cầu khôi phục nháp qua reload.

## R6 — Nội dung UI/entity và clipboard (FR-08/FR-09)

- Decision: dữ liệu versioned lazy:9 UI samples từ cùng html/css pair cho preview và export. Preview iframe srcdoc sandbox không script/same-origin, chỉ nội dung developer-owned; không đưa bất kỳ user text vào srcdoc. CSS selector scope riêng từng sample. Entity16 records dùng text binding và string literal cho copy, không entity decoding. Shared copy block chờ navigator.clipboard.writeText, lỗi cho readonly text selection/manual copy.
- Rationale: preview không chịu CSS app, code export cùng nguồn tránh hai mẫu lệch; sandbox giảm rủi ro mẫu có link/form trong tương lai. Không cần highlighter/runtime HTML editor.
- Alternatives considered: preview từ template khác với code mẫu dễ sai colspan/rowspan; trust user HTML hoặc dùng innerHTML cho entity làm mất chuỗi nguồn; API clipboard từ xa không cần thiết.
- Sources: [MDN iframe sandbox](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/iframe#sandbox), [MDN Clipboard writeText](https://developer.mozilla.org/en-US/docs/Web/API/Clipboard/writeText). CSP phải cho local srcdoc/style cần thiết; kiểm tra hosting thực tế, không thêm allow-scripts/allow-same-origin.
- Trust boundary: không dùng binding HTML tùy ý có thể làm mất style của sample hoặc dịch vụ bypass nhận chuỗi người dùng. Preview component nhận sampleId enum, tự lấy markup/CSS từ dataset bất biến rồi gán srcdoc qua một DOM adapter nội bộ được kiểm tra; iframe có sandbox tĩnh rỗng. Không expose adapter nhận free-form HTML, không dùng adapter này cho SVG hoặc input của tester. Xem [Angular security](https://angular.dev/best-practices/security).

## R7 — Regex execution thực sự có thể ngắt (FR-11-X01–X04)

- Decision: dedicated module Worker mới mỗi run; main-owned timeout1000ms từ thao tác Chạy, terminate khi quá hạn/cancel/input edit/new run/route destroy. Không fallback regex main thread khi Worker thiếu. Không tự thêm flags; compile flags bằng regex rỗng trước rồi compile pattern để phân loại đúng field. g quyết định vòng exec; gy vẫn sticky; match rỗng dùng AdvanceStringIndex theo u/v, vị trí báo UTF-16. Group absent={matched:false,value:null}, empty={matched:true,value:''}, named groups là entries array.
- Rationale: cancel message không ngắt exec đồng bộ mắc kẹt; main timer vẫn chạy khi worker bận. Không cần thêm d chỉ để báo vị trí full match. Token runId/inputVersion chống stale. Worker config tách WebWorker lib khỏi DOM app.
- Alternatives considered: setTimeout quanh regex ở main vẫn khóa UI; Promise.race không hủy CPU task; thêm server/API hoặc thư viện regex engine đổi cú pháp ngoài scope. Không truncate kết quả thành công; trình bày theo cửa sổ và chỉ công bố success khi đầy đủ.
- Offline readiness: chỉ thử offline sau worker module đã tải/còn trong cache (native warm-up run thành công), không suy ra mở route là asset đã có. Static server/hosting cache JS có hash bằng fresh/immutable policy, HTML vẫn revalidate; kiểm tra worker mới sau hủy vẫn tạo được offline. Nếu asset bị xóa/không có, worker-unavailable giữ input, không fallback main/server. Điều kiện tài nguyên cần thiết đã tải được ghi rõ trong spec/SRS.
- Sources: [Angular Workers](https://angular.dev/ecosystem/web-workers), [MDN Worker terminate](https://developer.mozilla.org/en-US/docs/Web/API/Worker/terminate), [RegExp exec](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/RegExp/exec), [ECMAScript AdvanceStringIndex](https://tc39.es/ecma262/multipage/text-processing.html#sec-advancestringindex).

## R8 — Preset/draft handoff, tests và điều kiện đo

- Decision: preset data lazy shared bởi library/tester; root-provided store nhưng chỉ imported từ lazy regex routes, không app.config import implementation. Pending handoff chứa sampleId trong RAM, không pattern/text trên URL/history/localStorage. Giữ tester draft trong phiên; replace decision một lần, cập nhật đồng thời3 trường. Header selection dùng guard bình thường. Mở lại sau reload không hứa phục hồi draft.
- Rationale: đáp ứng Thử ngay và giữ nháp mà không truyền input vào request/log. Một nguồn presets giữ Copy và Tester cùng pattern/flags/example.
- Alternatives considered: query chứa regex/text gây exposure; store nội dung trong catalog shell làm eager; confirm ở cả library và tester gây double prompt.
- Validation decision: unit engine có fake Worker chỉ chứng minh lifecycle, native Chrome phải chạy catastrophic input `(a+)+$` với a-lặp +`!`, UI sidebar/header tương tác, timeout≤2s và chạy tốt sau hủy. Unit empty-match thêm emoji g/gu/gv. Đo timeout ở desktop Chrome cùng môi trường report;500 SVG cần máy4 lõi/8GB riêng theo SRS. Không chọn giới hạn file/text/match mới để tránh thay nghiệp vụ.

## Kết luận

Các unknown về CSS cascade, shared use, missing-source, worker cancellation và header search đã có quyết định và test oracle. Không còn câu hỏi chặn Phase1. Giữ nguyên ranh giới nghiệp vụ và dependency stack; các nguồn web là tài liệu thiết kế, chưa chứng minh implementation003 hoạt động.
