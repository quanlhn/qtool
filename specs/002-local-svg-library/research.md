# Research: FR-01 công khai và FR-06 cục bộ

**Date**: 2026-12-08 | **Input**: [spec.md](spec.md)
**Outcome**: Các lựa chọn thiết kế đã chốt; không còn câu hỏi nghiệp vụ hoặc kỹ thuật chặn Phase 1. Đây là nghiên cứu/thiết kế, chưa phải kết quả build hay benchmark.

## R1 — Stack và phạm vi

- **Decision**: Giữ Angular21.2.0 standalone, TypeScript5.9.3 strict, Nebular17.0.0, CDK21.0.0, RxJS7.8.2 đang khóa trong frontend/package-lock.json. Route loadComponent, OnPush, signal/computed; không import feature SVG từ trang chủ.
- **Rationale**: Tận dụng scaffold và tránh lỗi CDK21.2 đã được ghi nhận ở đợt bootstrap. computed giữ dữ liệu hiển thị ngoài template; các thao tác DOM dùng directive/component khi cần.
- **Alternatives considered**: Nâng framework hoặc CDK không phục vụ yêu cầu này. Không thêm backend/API/auth hay service-core: mục 7 CODING-PRINCIPLES áp dụng cho luồng API, feature này chỉ gọi lưu trữ trình duyệt.
- **Sources**: [Angular lazy routes](https://angular.dev/guide/routing/loading-strategies), [signals](https://angular.dev/guide/signals), frontend/package.json và frontend/README.md.

## R2 — Lưu trữ và ranh giới đọc

- **Decision**: IndexedDB native database personal-toolbox-svg, version1; bốn stores collections, itemMetadata, thumbnails, originals. Promise adapter gọn, không thêm wrapper runtime.
- **Rationale**: Đọc danh mục chỉ materialize metadata nhẹ; tách Blob gốc tránh đọc dữ liệu lớn khi restore/search. Dùng index theo collectionId; tìm substring trong 500 metadata ở bộ nhớ, không cố biến IndexedDB thành full-text engine.
- **Alternatives considered**: localStorage đồng bộ/chỉ chuỗi không phù hợp Blob; store gộp đưa Blob vào đường đọc lưới; Dexie/idb tăng dependency khi chưa cần.
- **Sources**: [MDN IndexedDB terminology](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Basic_Terminology), [Using IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB).

## R3 — Atomic từng mục và xác nhận lưu

- **Decision**: Đọc/kiểm tra SVG và tạo PNG trước transaction. Sau đó transaction readwrite ngắn ghi metadata + PNG + original Blob và cập nhật bộ; dùng add cho ID mới. Chỉ transition saved khi transaction complete.
- **Rationale**: Request onsuccess có thể xảy ra trước abort. Nếu một tệp lỗi, rollback trọn mục đó, các tệp đã commit không bị mất. Không await xử lý canvas/File/timer giữa các request trong transaction.
- **Alternatives considered**: Một transaction cho 501 tệp khiến lỗi một tệp hủy cả lô; UI optimistic success làm sai số đã lưu. Không dựa beforeunload để bắt đầu ghi.
- **Sources**: [MDN transaction complete](https://developer.mozilla.org/en-US/docs/Web/API/IDBTransaction/complete_event), [IDBTransaction](https://developer.mozilla.org/en-US/docs/Web/API/IDBTransaction). complete là commit trình duyệt, không phải bảo đảm chống mất điện/OS crash.

## R4 — Bộ mặc định, tên trùng và lifecycle

- **Decision**: Bộ local-default, tên ban đầu Bộ SVG của tôi. ID mục crypto.randomUUID(); tên/checksum không unique. Version upgrade tạo store/index có phiên bản; blocked có lỗi hướng dẫn đóng tab cũ/thử lại; versionchange đóng connection. Không xóa database để chữa lỗi đọc.
- **Rationale**: Tên là dữ liệu hiển thị; định danh riêng bảo toàn mục trùng tên. Read error không được diễn giải thành bộ rỗng.
- **Alternatives considered**: Deduplicate theo tên/nội dung trái spec; lưu itemCount riêng dễ lệch, đếm metadata thay thế.
- **Sources**: [MDN randomUUID](https://developer.mozilla.org/en-US/docs/Web/API/Crypto/randomUUID), [storage quotas/eviction](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria). Yêu cầu localhost/HTTPS cho môi trường chuẩn.

## R5 — Kiểm tra an toàn, không sửa bản gốc

- **Decision**: Người dùng chọn profile A ngày 08/12/2026: giữ tập SVG tĩnh v1 trong spec/FR-06 SRS, CSS transform/PNG nhúng ngoài profile báo unsupported-svg thay vì unsafe-svg nếu không có nguy cơ khác. Script/handler/tài nguyên ngoài luôn ưu tiên unsafe-svg. Dùng DOMParser XML detached + DOMPurify3.5.1 trên clone và so sánh cây DOM; css-tree3.2.1 parse/lexer CSS. Giữ nguyên original File/Blob chỉ khi toàn bộ kiểm tra đạt. Các thư viện chỉ nằm trong lazy feature.
- **Rationale**: DOMPurify hỗ trợ SVG nhưng không thay thế kiểm tra mọi URL/CSS. So sánh cấu trúc namespace, thuộc tính và nội dung bảo đảm không âm thầm sửa tệp rồi coi là original. Không dùng riêng DOMPurify.removed làm quyết định bảo mật; không dùng regex làm parser CSS. Xem policy cụ thể tại [contracts/svg-safety.md](contracts/svg-safety.md).
- **Implementation clarification approved**: Người dùng chọn A cho mâu thuẫn use: bổ sung riêng `ADD_TAGS: ['use']` sau kiểm tra fragment tồn tại/namespace/thuộc tính/chu trình. Đây là phần tử đã thuộc profile nghiệp vụ; không thêm tag khác, không bỏ SANITIZE_DOM hoặc canonical equivalence. Unit và Chrome native dùng fixtures defs/use, xlink/symbol/use, missing/external/cycle để kiểm chứng.
- **Alternatives considered**: InnerHTML hoặc bypassSecurityTrustHtml không phù hợp preview; DOMPurify rồi lưu kết quả đã sửa trái yêu cầu bảo toàn; validator chỉ regex không xử lý được namespace/escape/CSS.
- **Sources**: [DOMPurify](https://github.com/cure53/DOMPurify), [CSS Tree](https://github.com/csstree/csstree). Không tuyên bố hỗ trợ mọi cấu trúc SVG; construct chưa kiểm chứng phải báo unsupported-svg.

## R6 — Preview raster và tài nguyên

- **Decision**: Sau khi validate, decode Blob URL SVG bằng HTMLImageElement, vẽ contain lên canvas128×128, lưu PNG thumbnail; revoke URL tạm sau decode/raster và khi lỗi. Lưới chỉ hiển thị PNG, không nhúng original SVG trong DOM.
- **Rationale**: Không cần parse lại SVG gốc khi restore. Mọi đường render đều sau safety gate; chế độ SVG image là lớp bảo vệ thêm.
- **Alternatives considered**: object/embed/iframe hoặc inline SVG tạo thêm bề mặt thực thi; lưu SVG original như thumbnail khiến kiểm tra lưới lại đọc/parse original.
- **Sources**: [MDN SVG as image](https://developer.mozilla.org/en-US/docs/Web/SVG/Guides/SVG_as_an_image), [revokeObjectURL](https://developer.mozilla.org/en-US/docs/Web/API/URL/revokeObjectURL_static).

## R7 — Lưới và lọc tên

- **Decision**: Load hết metadata nhẹ, computed lọc toàn bộ theo lowercase/includes. Render thẻ theo ID; IntersectionObserver chỉ yêu cầu PNG trong viewport với lề một hàng, queue thumbnail tối đa4 yêu cầu. Không thêm virtual scroll ở quy mô500.
- **Rationale**: Tìm được mục chưa cuộn tới mà không cần đọc original; DOM500 card nhẹ vẫn đơn giản và giữ thứ tự Tab tự nhiên. Dừng kết quả thumbnail cũ bằng generation token khi filter/route đổi; revoke URL khi card ra khỏi cửa sổ cache.
- **Alternatives considered**: Paging metadata chỉ lọc trang hiện tại sai spec; dựng đủ PNG ngay làm phí I/O. Virtual scroll chỉ cân nhắc khi có bằng chứng mục tiêu không đạt.
- **Sources**: [IntersectionObserver](https://developer.mozilla.org/en-US/docs/Web/API/Intersection_Observer_API). Các con số queue/raster là lựa chọn kỹ thuật, phải kiểm chứng bằng đo.

## R8 — Kiểm thử và đo

- **Decision**: Vitest/jsdom có sẵn, thêm fake-indexeddb6.2.9 chỉ dev cho kiểm tra transaction. Mở rộng Chrome CDP harness hiện có cho E2E, file input/drop, offline/network/log; thêm harness production để đo. Không thêm Playwright/download browser.
- **Rationale**: Fake storage kiểm chứng logic/abort nhanh, Chrome thật xác minh persistence và preview; không dùng jsdom hoặc fake storage làm bằng chứng2 giây/200ms.
- **Alternatives considered**: Chỉ unit tests bỏ sót browser behavior; chỉ screenshot không chứng minh nội dung gốc chưa bị đọc.
- **Sources**: [fake-indexeddb](https://github.com/dumbmatter/fakeIndexedDB), [Chrome Performance](https://developer.chrome.com/docs/devtools/performance/reference). Dependency metadata npm đã xác minh: DOMPurify3.5.1 có types; css-tree3.2.1; @types/css-tree3.2.0; fake-indexeddb6.2.9 yêu cầu Node>=18, phù hợp Node22 của project. Chưa cài gói trong bước plan.

## R9 — Hai quy tắc tìm kiếm và quyền riêng tư

- **Decision**: Danh mục: normalize Unicode NFD, bỏ combining marks, đ/Đ→d, lowercase; tìm tên hoặc từng keyword. SVG: lowercase tên gốc, literal includes; không bỏ dấu, không RegExp. Không lưu truy vấn vào log/URL/telemetry.
- **Rationale**: Hai FR có quy tắc khác nhau, không mở rộng tìm nội dung SVG. Metadata công cụ và URL thuần cấu hình dùng chung với trang chủ.
- **Alternatives considered**: Hai danh sách công cụ riêng dễ lệch; một bộ chuẩn hóa cho cả hai làm thay nghiệp vụ.
- **Sources**: FR-01/FR-06 trong SRS và các US2/US3 của spec.

## Kết luận nghiên cứu

Các quyết định khớp SRS/spec sau khi đồng bộ profile A được chấp thuận; không có ngoại lệ hiến chương. Dữ liệu không rời trình duyệt, không cần thay backend/docs/openapi.yaml. Chuyển sang mô hình dữ liệu, hợp đồng UI/storage/safety và hướng dẫn kiểm chứng.
