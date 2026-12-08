# Implementation Plan: Danh mục công khai và Thư viện SVG cục bộ

**Branch**: `main` (Git hiện tại, không tạo nhánh) | **Date**: 2026-12-08 | **Spec**: [spec.md](spec.md)
**Feature context**: `specs/002-local-svg-library` (setup-plan trả BRANCH=002-local-svg-library là tên feature context, không phải nhánh Git thực tế).
**Status**: Phase 0 research và Phase 1 design hoàn tất; spec/plan/tasks đã đồng bộ lựa chọn A/B ngày 08/12/2026, sẵn sàng rà soát trước implement.

## Summary

Triển khai phần công khai **FR-01-P01–P04** và SVG cục bộ **FR-06-L01–L10** theo spec: tìm/mở công cụ từ danh mục chung, chọn/thả SVG có kết quả từng tệp, giữ tên trùng, khôi phục/lọc500 icon sau reload, đổi tên bộ và bỏ đúng mục.

MVP đã chốt gồm **US1+US2**, tương ứng Phase 1–4 của tasks.md: nhập → lọc → reload → tìm lại icon, gồm cả offline và bằng chứng hiệu năng500 theo SC-003/SC-004. Phase 3 chỉ là checkpoint phần nhập, không đóng MVP; mốc MVP cần hoàn tất tới T032. US3/US4 vẫn phải làm để hoàn thành toàn feature.

Toàn bộ xử lý trong trình duyệt. IndexedDB tách metadata/thumbnail/original; restore/search không có quyền đọc original. Mỗi tệp qua XML/CSS/safety gate, raster PNG rồi commit nguyên tử. Thành công chỉ sau transaction complete. Giữ original Blob nguyên byte; preview không đưa SVG vào DOM. Không triển khai backend/auth/cloud/editor hoặc tự giải quyết mâu thuẫn tài khoản/push của SRS.

## Technical Context

**Language/Version**: TypeScript5.9.3 strict, Angular21.2.0 standalone/OnPush, Node22.12+ nhánh22 hoặc Node24, npm10+. Giữ lockfile và strictTemplates hiện có.

**Primary Dependencies**: Nebular17.0.0, CDK21.0.0, RxJS7.8.2, Roboto5.3.1 đã có. Dự kiến thêm DOMPurify3.5.1 và css-tree3.2.1 runtime chỉ trong lazy feature; @types/css-tree3.2.0 và fake-indexeddb6.2.9 dev. Phiên bản đã xác minh bằng npm metadata, chưa cài ở bước plan. Không tăng CDK vì Nebular phụ thuộc export đã bỏ ở21.2.

**Storage**: IndexedDB native personal-toolbox-svg v1, stores collections/itemMetadata/thumbnails/originals; Blob gốc và PNG riêng; một bộ mặc định. Không dùng localStorage để lưu SVG hoặc làm căn cứ quyền truy cập.

**Testing**: Vitest4/jsdom27 đã có; fake-indexeddb cho rollback/logic; Chrome CDP E2E dựa harness hiện có. Kiểm tra thủ công keyboard/picker/drop/360px; production benchmark5 lượt theo SRS. [testing.md](testing.md) là ma trận và protocol.

**Target Platform**: Trình duyệt hiện đại có IndexedDB, Blob, DOMParser, Canvas, IntersectionObserver; Chrome desktop là môi trường nghiệm thu hiệu năng; localhost/HTTPS. Storage/parser không khả dụng phải báo rõ, không âm thầm bỏ safety gate.

**Project Type**: Web frontend-only feature trong monorepo đã có backend; không đổi endpoint/schema hoặc docs/openapi.yaml.

**Performance Goals**: Bộ500 SVG trung bình10KB, Chrome desktop máy4 lõi/8GB; trung vị5 lượt reload: lưới đầu dùng được<=2giây, lọc<=200ms từ lần gõ cuối. All500 metadata để lọc; PNG chỉ viewport+overscan một hàng;0 original reads trong restore/search. Không có SLA thời gian nhập toàn lô được tự đặt thêm.

**Constraints**: Không mạng/log/telemetry với dữ liệu người dùng, không inline SVG hoặc bypass trust, không ghi đè tên trùng, không optimistic save. Tái sử dụng khung/theme/error; pure pipe/computed cho hiển thị; input/output rõ; lỗi giữ draft và focus. Không giả định offline first load/PWA: offline sau khi route đã tải.

**Scale/Scope**: Một bộ local-default,500 icon trong profile SVG tĩnh v1 +1 tệp lỗi, corpus security/unsupported riêng; rename/remove thuộc phần cục bộ FR-06. Profile A đã chốt ngày 08/12/2026 trong spec và FR-06/SRS; CSS transform/PNG nhúng ngoài profile báo chưa hỗ trợ, phân biệt invalid/unsafe và ưu tiên nguy cơ đã phát hiện. Chưa làm nhiều bộ, tài khoản hay editor.

## Constitution Check

**Gate trước research**: PASS về phạm vi; không còn câu hỏi nghiệp vụ. **Gate sau Phase 1 design**: PASS ở mức thiết kế; các bằng chứng runtime vẫn phải thực hiện khi implement.

| Nguyên tắc / ràng buộc | Trước research | Sau thiết kế / bằng chứng dự kiến |
|---|---|---|
| I. URL và danh mục chung | FR-01-P01–P03 nằm trong scope | /tools/svg-library lazy, TOOL_CATALOG dùng cho home/search; contract UI và test US3/AC1–AC4. |
| II. Dữ liệu cục bộ | Không có yêu cầu xử lý từ xa | Native IDB + PNG raster, không HttpClient/backend/telemetry; offline/network tests US1/AC7. |
| III. Danh tính/quyền sở hữu máy chủ | Không có dữ liệu tài khoản | Không thêm userId/auth/API giả; kiểm tra hai tài khoản chưa áp dụng, dành cho spec tài khoản. |
| IV. Bàn phím/focus/360px | Kế thừa khung có sẵn | Native file input, label/aria-live, focus sau delete, sidebar/theme giữ chung; SC-005 có kiểm tra thủ công. |
| V. Ví dụ nghiệm thu và bằng chứng |500+1, tên trùng, reload là cổng bắt buộc | Ma trận tất cả US/AC; fake+native tests,5 samples/median, read counters riêng; chưa chạy không báo đạt. |
| VI. Truy vết FR/SRS | Chỉ FR-01 công khai và FR-06 cục bộ | Data model/contracts/testing dẫn đúng các khoản spec; không bổ sung nghiệp vụ hoặc sửa SRS ngầm. |
| SVG safety trước preview/lưu | Bắt buộc dù editor ngoài scope | Policy XML/CSS/DOMPurify, original byte-preserving, PNG-only grid; corpus no-execution/no-external-request. |
| Công nghệ/tái sử dụng/API | Angular strict/Nebular sẵn có | app-tool-page/app-error-message và layout/theme chung; frontend-only không cần API/OpenAPI mới. |

Các mâu thuẫn email/username và thông báo web/FCM vẫn ngoài phần bị ảnh hưởng. Không có ngoại lệ cần phê duyệt.

## Project Structure

### Documentation (this feature)

~~~text
specs/002-local-svg-library/
  spec.md                       # đã có; giữ nguyên ý định
  checklists/requirements.md    #16/16; không chỉnh marker trong plan
  plan.md                       # tài liệu này
  research.md                   # decisions/rationale/alternatives/sources
  data-model.md                 # canonical constraints và state
  contracts/
    ui.md
    local-storage.md
    svg-safety.md
  testing.md                    # traceability và protocol đo
  quickstart.md                 # chạy từ checkout mới, phân biệt lệnh có sẵn/dự kiến
~~~

tasks.md đã được tạo và được đồng bộ với các quyết định clarification; giữ ID/phụ thuộc khi sửa cổng nghiệm thu.

### Source Code (repository root)

Các đường dẫn dưới đây là thiết kế cho implement, chưa tạo mã trong bước plan.

~~~text
frontend/
  package.json, package-lock.json       # thêm gói đã chọn và scripts test/fixtures/measure
  angular.json                         # browser-test entry riêng, không bridge production
  src/app/
    app.routes.ts                      # SVG lazy route trước wildcard
    core/catalog/
      tool-catalog.ts                  # thêm metadata SVG, giữ enums
      catalog-search.ts
      catalog-search.spec.ts
    features/home/home.component.ts   # search/group/card dùng cùng catalog
    features/svg-library/
      svg-library-page.component.ts
      svg-library-page.component.html
      svg-library-page.component.scss # chỉ nội dung SVG, không layout/padding chung
      svg-library.management.ts
      models/
        svg-library.models.ts
        svg-library.enums.ts
      storage/
        svg-storage.tokens.ts          # index repo tách original reader
        svg-indexeddb.repository.ts
        svg-indexeddb.repository.spec.ts
      services/
        svg-import.service.ts
        svg-safety.service.ts
        svg-safety.service.spec.ts
        svg-thumbnail.service.ts
      components/
        svg-import-zone.component.ts
        svg-import-results.component.ts
        svg-grid.component.ts
        svg-thumbnail.component.ts
      svg-library.management.spec.ts
    shared/tool-page.component.ts      # tái sử dụng
    shared/error-message.component.ts  # tái sử dụng
    layout/                            # tái sử dụng sidebar/main
  src/testing/
    main.browser-test.ts
    svg-library-test.providers.ts
  test-fixtures/svg-library/           # corpus/manifest, không build vào public
  scripts/
    browser-smoke.mjs                   # cập nhật expectation home
    lib/chrome-cdp.mjs
    generate-svg-fixtures.mjs
    svg-library-browser.mjs
    serve-dist.mjs
    measure-svg-library.mjs
  README.md                            # cập nhật cách dùng/chạy kiểm tra
~~~

backend/ và docs/openapi.yaml không có thay đổi theo feature này. README gốc chỉ cập nhật đường chạy/bằng chứng liên quan khi implement.

**Structure Decision**: Tổ chức theo feature, Angular standalone + feature-scoped management. Controller UI→management→local services/repository; không tạo API service-core hoặc HTTP DTO khi không có API. Data model không trộn IDB records với display-only state.

## Phase 0 — Research completed

[research.md](research.md) chốt stack, IndexedDB native, transaction từng tệp, viewport PNG, DOMPurify+CSS parser, các quy tắc tìm kiếm và harness test. Đã kiểm tra component/theme có sẵn trước đề xuất thêm thư viện. Dependency mới không có peer dependency Angular và chỉ tải theo SVG route; runtime size phải kiểm tra production chunk khi implement. Không còn mục cần làm rõ.

## Phase 1 — Design

### Danh mục và home (FR-01-P01–P04)

Đăng ký một ToolDefinition cho SVG trong nguồn chung. Home/search cùng dùng object, group labels theo enums tường minh. Normalize tên/keyword NFD/bỏ dấu/đ→d/lowercase; query rỗng hiển thị tất cả. Pure/computed view models, không filter/sort/format function trong binding. Route loadComponent, feature providers không khởi tạo khi chỉ mở home.

### Import / commit (FR-06-L01–L04/L09)

1. Picker/drop hội tụ readonly File[]; một lô/tab, entry có ID riêng, không key bằng tên.
2. Xử lý tuần tự, đọc một tệp, validate XML/CSS/DOMPurify theo contract, decode và raster PNG; giữ File/Blob original nguyên byte.
   Người dùng chốt A khi implement: DOMPurify bổ sung riêng use sau kiểm tra fragment nội bộ và chu trình; giữ SANITIZE_DOM và canonical equivalence, không mở rộng tag khác.
3. Prepare records trước transaction; readwrite atomically add metadata+PNG+original và update bộ. Chỉ transaction complete mới tăng saved/hiện card committed.
4. File/parse/preview/storage lỗi làm failed cho đúng entry; tiếp tục tệp khác, nhường event loop giữa tệp. Quota/read lỗi có thông điệp riêng; không log payload.
5. Rời route/destroy ngừng khởi chạy tệp kế tiếp, revoke URL tạm; reload chỉ có committed items, không đợi beforeunload flush.

### Restore / search / PNG (FR-06-L05–L07)

Readonly snapshot chỉ collection+metadata; ready/error phân biệt, không tạo rỗng khi lỗi. computed lọc500 metadata không RegExp; không phụ thuộc thumbnail đã cuộn tới. Grid500 card nhẹ track ID, chung một IntersectionObserver để lấy viewport/overscan; thumbnail queue<=4. View models có active flag để template chỉ binding, không gọi Set.has/filter/format trong binding.

Card chỉ đọc thumbnails qua read port; production management/grid không inject SvgOriginalReader. Cache PNG URL trong cửa sổ active, revoke khi không dùng/destroy và bỏ kết quả cũ bằng generation token. Không virtual scroll ở bản đầu; thêm chỉ khi đo có vấn đề, vẫn giữ navigation accessibility.

### Rename / remove / lỗi (FR-06-L08/L10)

Một bộ local-default; tên trim/nonempty, giữ draft nếu write fail. Bỏ theo ID xóa3 record trong transaction; chỉ update UI khi complete, focus sang mục phù hợp. Khi batch đang chạy, khóa batch mới/rename/remove nhưng cho lọc/cuộn/điều hướng. Shared error component và errors cạnh trường/region, không thêm h1/layout/theme riêng.

### Contracts / model / quickstart

- [data-model.md](data-model.md): canonical fields/stores/enum/invariants, dùng cho task references.
- [UI contract](contracts/ui.md), [local storage contract](contracts/local-storage.md), [safety contract](contracts/svg-safety.md): đủ ranh giới input/output/failure để triển khai.
- [testing.md](testing.md): toàn bộ US/AC/SC, corpus500+1, fault injection, native storage, security và protocol5 lượt.
- [quickstart.md](quickstart.md): Node/npm/Chrome, npm ci/start/build/test từ checkout mới; script chưa tồn tại được đánh dấu dự kiến.

### Validation và tiêu chí chuyển bước

Ở bước plan chỉ kiểm tra artifact/links/traceability/constitution; không chạy build/test/benchmark cho tính năng chưa triển khai. Sau implement bắt buộc production build, tests phù hợp, Chrome correctness/security/network, kiểm tra thủ công và5 lượt hiệu năng đúng điều kiện SRS. Báo cáo validation.md ghi cả kiểm tra chưa chạy; không dùng số bootstrap thay số feature.

Gate sau thiết kế: không vi phạm hiến chương, các quyết định profile/MVP đã được chấp thuận và đồng bộ, không endpoint/schema mới. Tasks giữ canonical Entity.field và dependency safety gate→thumbnail→atomic commit trước restore/search/benchmark. Rà soát lại spec/plan/tasks trước implement; không cần tạo lại task hoặc thay đổi ID chỉ để phản ánh clarification.

## Complexity Tracking

Không có ngoại lệ hiến chương. Các dependency an toàn SVG đáp ứng cổng bắt buộc, không tạo backend, worker, PWA, virtual scroll hoặc cơ chế sync chưa được yêu cầu.
