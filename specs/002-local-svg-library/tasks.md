# Tasks: Danh mục công khai và Thư viện SVG cục bộ

**Created**: 2026-12-08
**Input**: [spec.md](spec.md), [plan.md](plan.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [testing.md](testing.md), [quickstart.md](quickstart.md).
**Scope**: FR-01-P01–P04, FR-06-L01–L10; frontend-only. Không thêm tài khoản, cloud, editor, API, migration hoặc framework ngoài plan.
**Tests**: Có task kiểm thử vì spec yêu cầu các nghiệm thu tự động, native Chrome, thủ công và hiệu năng. Checklist yêu cầu16/16 là chất lượng đặc tả, không phải bằng chứng đã triển khai.
**Status**: Mã Phase 5–6 và hồi quy/tài liệu Phase 7 đã triển khai; xem [validation.md](validation.md). T033–T036, T038–T042, T044–T045 có bằng chứng. T037/T043 còn phần manual mới; T046/T047 chờ đủ manual và hardware. Chưa chứng nhận hoàn tất toàn feature/MVP.

**Ngoại lệ thực thi 08/12/2026**: Người dùng xác nhận “xác nhận ngoại lệ, đã tự kiểm tra test rồi”, cho phép triển khai/kiểm thử Phase 5–7 trước các gate phụ thuộc còn mở. Giữ trạng thái bằng chứng của từng task; không coi xác nhận chung là số liệu benchmark đúng máy hoặc kiểm tra bằng tay UI mới. Ngoại lệ này cũng cho phép hồi quy/tài liệu trong khi T037/T043/T046 chưa đóng.

## Format và đường dẫn

Mỗi task theo `- [ ] Tnnn [P?] [USn?] ...`; **[P]** chỉ là cơ hội làm song song khi toàn bộ phụ thuộc đã xong, không phải yêu cầu tạo thêm agent. Đường dẫn là tương đối với gốc repository; [data-model.md](data-model.md) là nguồn canonical cho Entity.field. Danh sách phụ thuộc là bắt buộc; không diễn giải thứ tự dòng là quyền bỏ qua một phụ thuộc.

Các task đầu pha viết test trước code tương ứng. Chỉ đánh dấu hoàn thành khi điều kiện “Đạt khi” và cổng kiểm tra của phần đó đã có bằng chứng; trường hợp thiếu môi trường ghi NOT RUN, để mở task liên quan. Giữ nguyên checklist, spec và plan khi thực hiện trừ thay đổi nghiệp vụ được cho phép.

## Phase 1: Setup

Chuẩn bị dependency và bộ công cụ kiểm chứng. Chưa thêm nghiệp vụ hoặc công cụ giả.

- [X] T001 Cài pin runtime DOMPurify3.5.1/css-tree3.2.1 và dev @types/css-tree3.2.0/fake-indexeddb6.2.9 trong `frontend/package.json`, cập nhật `frontend/package-lock.json` theo research.md/R1,R5,R8 (FR-01-P03, FR-06-L03/L04). Đạt khi npm ci resolve được với stack hiện có, không đổi Angular/CDK và không dùng --legacy-peer-deps. **Phụ thuộc**: không.

- [X] T002 [P] Tạo `frontend/scripts/generate-svg-fixtures.mjs` và `frontend/test-fixtures/svg-library/manifest.json` theo testing.md/§2 (FR-06-L02/L03, SC-001, SC-007): generator deterministic cho valid500 trung bình10KB, hai thư mục có arrow.svg khác bytes/hình, broken.svg và corpus security riêng; fixtures không vào public/assets. Đạt khi manifest/byte count/seed có thể tái lập. **Phụ thuộc**: T001.

- [X] T003 [P] Tách utility Chrome CDP hiện có sang `frontend/scripts/lib/chrome-cdp.mjs`, giữ `frontend/scripts/browser-smoke.mjs` hoạt động; tạo `frontend/scripts/serve-dist.mjs` loopback với SPA fallback theo quickstart.md (FR-01-P03, FR-06-L09). Đạt khi dùng Chrome cài sẵn, profile test riêng, static dist deep link trả index.html và harness dọn process do nó tạo; không tải thêm browser. **Phụ thuộc**: T001.

## Phase 2: Foundational

Nền tảng dùng chung phải hoàn thành trước các story: model, cổng truy cập riêng, IndexedDB và test provider. Tests repository được viết trước adapter; không tạo API/backend.

- [X] T004 Khai báo typed records bốn stores trong `frontend/src/app/features/svg-library/models/svg-library.models.ts` theo [data-model.md](data-model.md): `SvgCollection.id`, `SvgCollection.name`, `SvgCollection.updatedAt`, `SvgItemMetadata.id`, `SvgItemMetadata.collectionId`, `SvgItemMetadata.originalName`, `SvgItemMetadata.normalizedName`, `SvgItemMetadata.sizeBytes`, `SvgItemMetadata.createdAt`, `SvgItemMetadata.policyVersion`, `SvgItemMetadata.thumbnailVersion`, `SvgThumbnail.itemId`, `SvgThumbnail.blob`, `SvgThumbnail.mimeType`, `SvgThumbnail.width`, `SvgThumbnail.height`, `SvgThumbnail.version`, `SvgOriginal.itemId`, `SvgOriginal.blob`. FR-06-L02/L04/L07. Đạt khi quan hệ1:1 và record metadata không chứa Blob được biểu diễn bằng TypeScript strict. **Phụ thuộc**: T002, T003.

- [X] T005 Bổ sung runtime state vào `frontend/src/app/features/svg-library/models/svg-library.models.ts`, enums ImportStatus/SvgErrorCode và trạng thái tải/mutation tường minh vào `frontend/src/app/features/svg-library/models/svg-library.enums.ts` theo [data-model.md](data-model.md): `ImportBatch.id`, `ImportBatch.entries`, `ImportBatch.total`, `ImportBatch.processed`, `ImportBatch.succeeded`, `ImportBatch.failed`, `ImportEntry.id`, `ImportEntry.fileName`, `ImportEntry.status`, `ImportEntry.itemId`, `ImportEntry.errorCode`, `SvgLibraryState.loadStatus`, `SvgLibraryState.metadata`, `SvgLibraryState.query`, `SvgLibraryState.visibleItems`, `SvgLibraryState.collectionNameDraft`, `SvgLibraryState.mutationStatus`, `SvgLibraryState.viewportItemIds`. Dùng thêm data-model.md/§7 cho enum/error mapping. FR-06-L01/L04/L05/L06/L08. Đạt khi không any, không đưa payload vào error/log và phân biệt committed với draft. **Phụ thuộc**: T004.

- [X] T006 Tạo `frontend/src/app/features/svg-library/storage/svg-storage.tokens.ts`: index/metadata+thumbnail+commit port tách SvgOriginalReader, DB-name token và diagnostic/fault seam mặc định noop theo contracts/local-storage.md (FR-06-L04/L07/L09). Định nghĩa contract nội bộ AcceptedSvg/prepared payload dùng chung trong `frontend/src/app/features/svg-library/models/svg-library.models.ts` trước khi safety/thumbnail được triển khai độc lập. Giới hạn quản lý/card vào index port; chữ ký rename/remove được bổ sung ở task mutation sau. Đạt khi không barrel UI nào export original reader và test provider có thể thay seam mà production không có switch query/endpoint. **Phụ thuộc**: T005.

- [X] T007 Viết test RED trong `frontend/src/app/features/svg-library/storage/svg-indexeddb.repository.spec.ts` bằng fake-indexeddb theo data-model.md/§9 và contracts/local-storage.md (FR-06-L02/L04/L05/L07): schema/index, khởi tạo bộ chỉ sau read thành công, duplicate/name collision, snapshot không materialize Blob, request-success rồi abort rollback và complete mới resolve. Đạt khi test mô tả được kết quả cần có trước adapter. **Phụ thuộc**: T006.

- [X] T008 Triển khai open/upgradeneeded v1, loadSnapshot và ensureDefaultCollection trong `frontend/src/app/features/svg-library/storage/svg-indexeddb.repository.ts` theo data-model.md/§2–3,§9 và contracts/local-storage.md/§1,§4 (FR-06-L05/L07). Đạt khi snapshot chỉ đọc collection+metadata, read error không []/ghi đè; blocked/versionchange xử lý đúng, hai tab khởi tạo không ghi đè, không deleteDatabase chữa lỗi. **Phụ thuộc**: T007.

- [X] T009 Thêm commitItem, getThumbnail và original-reader implementation riêng trong `frontend/src/app/features/svg-library/storage/svg-indexeddb.repository.ts` theo data-model.md/§3–5,§9 và contracts/local-storage.md (FR-06-L02/L04/L07). Đạt khi mỗi mục ghi nguyên tử bốn-store transaction bằng add, reject/resolve một lần ở abort/complete, thiếu PNG báo lỗi không đọc original chữa; tests repository ở task trước đạt. Chưa thêm rename/remove ngoài story tương ứng. **Phụ thuộc**: T008.

- [X] T010 Tạo `frontend/src/testing/main.browser-test.ts`, `frontend/src/testing/svg-library-test.providers.ts` và cấu hình browser-test trong `frontend/angular.json` theo testing.md/§3 (FR-06-L04/L05/L07/L09). Đạt khi có namespace/profile DB riêng, counter chỉ store/operation/count, fault quota/read/abort sau request success, bridge chỉ entry test; production entry không import test providers và tests foundation đạt. **Phụ thuộc**: T009, T003.

## Phase 3: User Story 1 — Nhập nhiều SVG và biết kết quả từng tệp (P1, phần nhập của MVP)

**Goal**: Mở URL trực tiếp, chọn/thả501 tệp, lưu đúng500 SVG an toàn và báo1 lỗi; bảo toàn hai tên trùng.

**Independent Test**: Bộ trống → picker/drop500 valid + broken.svg →500 committed/1 failed; bytes gốc giữ nguyên; quota/abort không tạo mục mồ côi; reload giữa lô giữ mục committed. Đây là checkpoint phần nhập, chưa hoàn tất MVP. AC7 phần lọc được hoàn tất cùng US2 trong cùng MVP; không chứng nhận toàn bộ US1 hoặc MVP chỉ từ kiểm tra import offline.

**Tests first**: Viết các test mới trước phần triển khai tương ứng và ghi nhận trường hợp chưa có hành vi bị FAIL; không tạo lỗi giả cho hành vi đã đạt.

- [X] T011 [P] [US1] Viết test RED `frontend/src/app/features/svg-library/services/svg-safety.service.spec.ts` dùng corpus từ task fixtures, phủ toàn contracts/svg-safety.md/§2–5,§7 (FR-06-L03, US1/AC4, SC-007). Đạt khi profile v1/gradient/use/transform attribute giữ bytes, CSS transform/PNG nhúng không nguy hiểm báo unsupported-svg, ngoài profile kèm script ưu tiên unsafe-svg; XML/CSS/namespace/escape/cycle/sanitizer-mutation input bị reject trước mọi preview/write, isSupported=false không bỏ gate. **Phụ thuộc**: T010.

- [X] T012 [P] [US1] Viết test RED `frontend/src/app/features/svg-library/services/svg-thumbnail.service.spec.ts` cho PNG/contain, original-byte-preserving, decode/toBlob/null/timeout và revoke URL theo contracts/svg-safety.md/§6 (FR-06-L02/L03). Đạt khi các đường lỗi không commit record và URL được giải phóng; raster thực tế được xác minh thêm bằng Chrome. **Phụ thuộc**: T010.

- [X] T013 [P] [US1] Viết test RED trong `frontend/src/app/features/svg-library/svg-library.management.spec.ts`, `frontend/src/app/features/svg-library/services/svg-import.service.spec.ts` và `frontend/src/app/features/svg-library/components/svg-import-zone.component.spec.ts` theo contracts/ui.md, contracts/local-storage.md/§3, data-model.md/§6–8 (FR-06-L01/L04/L09/L10, US1/AC1–AC6 và phần import offline của AC7). Phủ batch/entry state, progress, picker/drop/cancel, tên trùng, file/quota error, không saved trước complete, destroy ngừng tệp kế tiếp. Test phần filter của AC7 được viết/chạy ở T024/T029 để checkpoint nhập không phụ thuộc code US2 chưa có. Đạt khi các hành vi thiếu trong phạm vi task có kỳ vọng thất bại trước code. **Phụ thuộc**: T010.

- [X] T014 [P] [US1] Triển khai `frontend/src/app/features/svg-library/services/svg-safety.service.ts` theo toàn contracts/svg-safety.md/§1–5 (FR-06-L03, SC-007): profile A đã chốt (cho phép riêng use trong DOMPurify sau kiểm tra fragment/chu trình theo lựa chọn A khi implement), decode/XML, tham chiếu nội bộ, CSS AST/Raw/grammar/escape, DOMPurify clone/canonical equivalence; phân biệt invalid/unsupported/unsafe, ưu tiên nguy cơ trước unsupported, không sanitize rồi thay original. Đạt khi corpus profile/unsupported/safety đạt và chỉ AcceptedSvg mới đi tiếp. **Phụ thuộc**: T011.

- [X] T015 [P] [US1] Triển khai `frontend/src/app/features/svg-library/services/svg-thumbnail.service.ts` theo contracts/svg-safety.md/§6 và [data-model.md](data-model.md): `SvgThumbnail.blob`, `SvgThumbnail.mimeType`, `SvgThumbnail.width`, `SvgThumbnail.height`, `SvgThumbnail.version`, `SvgOriginal.blob`. FR-06-L02/L03. Đạt khi chỉ nhận payload đã qua gate, PNG đúng model, timeout/lỗi có mã và revoke URL ở finally; tests thumbnail đạt. **Phụ thuộc**: T012.

- [X] T016 [US1] Triển khai pipeline tuần tự/yield giữa tệp trong `frontend/src/app/features/svg-library/services/svg-import.service.ts` theo contracts/local-storage.md/§2–3 và [data-model.md](data-model.md): `SvgItemMetadata.id`, `SvgItemMetadata.originalName`, `SvgItemMetadata.normalizedName`, `SvgItemMetadata.sizeBytes`, `SvgItemMetadata.createdAt`, `SvgItemMetadata.policyVersion`, `SvgItemMetadata.thumbnailVersion`, `SvgOriginal.itemId`, `SvgOriginal.blob`, `ImportEntry.status`, `ImportEntry.itemId`, `ImportEntry.errorCode`. FR-06-L01/L02/L03/L04. Đạt khi validate→PNG→prepare records→commit, entry lỗi không chặn tệp khác, không giữ nội dung đã xử lý trong queue và không count request success là saved. **Phụ thuộc**: T014, T015, T009, T013.

- [X] T017 [US1] Tạo `frontend/src/app/features/svg-library/svg-library.management.ts` feature-scoped, điều phối load snapshot ban đầu và import theo [data-model.md](data-model.md): `SvgLibraryState.loadStatus`, `SvgLibraryState.metadata`, `ImportBatch.id`, `ImportBatch.entries`, `ImportBatch.total`, `ImportBatch.processed`, `ImportBatch.succeeded`, `ImportBatch.failed`, `ImportEntry.id`, `ImportEntry.fileName`. FR-06-L01/L04/L05/L09. Đạt khi lỗi load không cho ghi, một batch/tab, card/progress chỉ từ committed state, destroy ngừng khởi chạy tệp mới; không HttpClient/telemetry. **Phụ thuộc**: T016, T005.

- [X] T018 [P] [US1] Tạo `frontend/src/app/features/svg-library/components/svg-import-zone.component.ts` và `frontend/src/app/features/svg-library/components/svg-import-results.component.ts` theo contracts/ui.md (FR-06-L01/L10). Đạt khi input busy/output readonly File[], picker nhiều tệp/drop chung luồng, cancel no-op, reset input chọn lại được, kết quả track entry.id, tiến độ có label/aria và summary không đọc500 lỗi cùng lúc; pure pipe/view model cho định dạng. **Phụ thuộc**: T013.

- [X] T019 [P] [US1] Tạo lưới/card ban đầu trong `frontend/src/app/features/svg-library/components/svg-grid.component.ts` và `frontend/src/app/features/svg-library/components/svg-thumbnail.component.ts` theo contracts/ui.md, local-storage.md (FR-06-L02/L07/L10). Đạt khi card track ID, tên/size text, PNG-only, placeholder/error/retry, chỉ inject thumbnail port; không raw SVG/innerHTML hoặc tải original. Hoàn thiện viewport queue/generation ở US2. **Phụ thuộc**: T009, T005.

- [X] T020 [US1] Tích hợp `frontend/src/app/features/svg-library/svg-library-page.component.ts`, `.html`, `.scss`, đăng ký route trong `frontend/src/app/app.routes.ts` và wiring script fixtures:svg/serve:dist trong `frontend/package.json` (FR-01-P03/P04, FR-06-L01/L10). Theo contracts/ui.md: app-tool-page/pageActions, shared error, Nebular/theme, lazy trước wildcard, feature providers; busy khóa batch mới và dành mutation lock cho US4. Đạt khi URL trực tiếp hoạt động, picker/drop có lưới và không gọi auth/API; chưa đăng ký card home khi US3 chưa tới. **Phụ thuộc**: T017, T018, T019, T002, T003.

- [X] T021 [US1] Tạo `frontend/scripts/svg-library-browser.mjs`, wiring test:svg:browser trong `frontend/package.json` theo testing.md/§1–3 (FR-06-L01/L02/L03/L04/L09). Đạt khi harness chạy picker/drop500+1, corpus safety, original byte oracle, native abort sau request success, quota/read error, reload giữa lô và offline sau route load/reconnect; kiểm tra network/execution/log, profile riêng, không gửi payload. **Phụ thuộc**: T020, T010.

- [X] T022 [US1] Chạy build/unit và Chrome native cho phần US1, ghi US1/AC1–AC6 và phần import/offline của AC7 vào `specs/002-local-svg-library/validation.md` (FR-06-L01–L05/L09, SC-001, SC-007). Đạt khi500 saved/1 lỗi, duplicate còn riêng, abort không mồ côi, bytes đúng, không preview unsafe; đánh dấu phần lọc AC7 chờ US2, không coi smoke bootstrap là bằng chứng feature. **Phụ thuộc**: T021.

- [ ] T023 [US1] Kiểm tra thủ công picker nhiều tệp/drop thật, Tab/Enter/Space, progress/error/retry, focus và360px của US1; ghi thiết bị/ảnh/kết quả trong `specs/002-local-svg-library/validation.md` theo contracts/ui.md (FR-01-P04, FR-06-L10, SC-005). Đạt khi mọi thao tác chính import dùng được và lỗi từng tệp không chỉ thể hiện bằng màu; thiếu thao tác chưa chạy phải giữ task mở. **Phụ thuộc**: T022.

## Phase 4: User Story 2 — Tìm lại icon cũ ngay sau reload (P1, đóng MVP)

**Goal**: Khôi phục toàn bộ metadata, lọc trước cuộn cuối, chỉ tải PNG trong viewport và không đọc original.

**Independent Test**: Seed bằng luồng nhập đã kiểm chứng → reload/đóng mở →500 mục với cùng ID →ARROW ra2 mục trước khi cuộn; xóa filter trả500; read error không thành bộ trống. Hai cổng đo500 icon tuân thủ testing.md, không suy luận từ mock.

**MVP gate**: Hoàn tất Phase 1–4 tới T032, gồm nghiệm thu toàn bộ US1/US2, offline filter và SC-003/SC-004. T031 chỉ là cổng chức năng; T032 còn NOT RUN/FAIL thì chưa được công bố MVP hoàn tất.

**Tests first**: Bổ sung test restore/filter/viewport trước khi triển khai các phần này.

- [ ] T024 [P] [US2] Bổ sung test RED vào `frontend/src/app/features/svg-library/svg-library.management.spec.ts` cho snapshot/reload, lỗi đọc/thử lại, literal filter toàn500, tên trùng trước cuộn và không đọc original (FR-06-L05/L06/L07, US2/AC1–AC5). Đạt khi kiểm tra đủ cả trạng thái empty/filter-empty/read-error và query [ không là regex. **Phụ thuộc**: T023.

- [ ] T025 [P] [US2] Viết test RED `frontend/src/app/features/svg-library/components/svg-thumbnail.component.spec.ts`, `frontend/src/app/features/svg-library/components/svg-grid.component.spec.ts` cho một observer, active/overscan, bounded queue, stale result/revoke URL và PNG read failure/retry theo contracts/local-storage.md/§1,§3 (FR-06-L07/L10). Đạt khi chưa active không đọc PNG, original port không được gọi và lỗi PNG không kích hoạt đọc original. **Phụ thuộc**: T023.

- [ ] T026 [P] [US2] Hoàn thiện `frontend/src/app/features/svg-library/svg-library.management.ts` theo [data-model.md](data-model.md): `SvgLibraryState.loadStatus`, `SvgLibraryState.metadata`, `SvgLibraryState.query`, `SvgLibraryState.visibleItems`, `SvgLibraryState.viewportItemIds`. và data-model.md/§9 (FR-06-L05/L06/L07). Đạt khi restore/read-error/retry giữ committed data, computed lọc toàn bộ metadata, không DB side effect/Regex/truy vấn URL-log và không phụ thuộc thumbnail đã tải; tests restore/filter đạt. **Phụ thuộc**: T024.

- [ ] T027 [P] [US2] Hoàn thiện `frontend/src/app/features/svg-library/components/svg-grid.component.ts` và `frontend/src/app/features/svg-library/components/svg-thumbnail.component.ts` theo plan/restore và contracts/ui.md (FR-06-L07/L10). Đạt khi observer chung phát active IDs, PNG queue/cửa sổ cache theo contract, generation bỏ kết quả cũ, URL cleanup on destroy/filter; tests viewport đạt. Không sửa management trong task này để có thể làm song song task computed. **Phụ thuộc**: T025.

- [ ] T028 [US2] Bổ sung ô lọc/xóa filter/empty-filter/load-error/retry trong `frontend/src/app/features/svg-library/svg-library-page.component.html`, `.ts`, `.scss` theo contracts/ui.md (FR-06-L05/L06/L07/L10). Đạt khi binding computed/view models từ management, không gọi filter/Set.has/format trong template, nhập không mất focus và lưới active flag tích hợp với observer. **Phụ thuộc**: T026, T027.

- [ ] T029 [US2] Mở rộng `frontend/scripts/svg-library-browser.mjs` theo testing.md/§1,§3 để verify US2/AC1–AC5 và phần lọc/offline còn lại của US1/AC7 (FR-06-L05/L06/L07/L09, SC-002/SC-007). Đạt khi reload/đóng mở cùng profile giữ ID/bytes/PNG, ARROW ra2 trước cuộn cuối, clear ra500, read-error retry đúng; counter originals=0 trong cửa sổ restore/filter, byte oracle chạy ngoài cửa sổ. **Phụ thuộc**: T028, T021.

- [ ] T030 [US2] Tạo `frontend/scripts/measure-svg-library.mjs`, thêm các performance marks tên cố định vào `frontend/src/app/features/svg-library/svg-library.management.ts`/page và wiring measure:svg trong `frontend/package.json` theo testing.md/§4 (FR-06-L07, SC-003/SC-004). Đạt khi timing từ navigationStart tới viewport PNG ready/frame và input event cuối tới kết quả render đúng, đúng5 lượt production, median đúng; report `.cache/svg-library/performance.json` không payload, diagnostics chạy riêng. **Phụ thuộc**: T029, T003.

- [ ] T031 [US2] Chạy unit/build và Chrome restore/filter/fault/diagnostics, kiểm tra thủ công ô lọc/retry/360px; ghi US2/AC1–AC3, AC5, hoàn tất US1/AC7 và SC-002/SC-005/SC-007 phần liên quan trong `specs/002-local-svg-library/validation.md` (FR-06-L05/L06/L07/L09/L10). Đạt khi500 metadata, PNG chỉ viewport/overscan,0 original reads và hai tên trùng khôi phục đúng; không chỉ dựa fake-indexeddb. AC4/SC-003/SC-004 phải chờ T032, không ghi PASS hiệu năng hoặc hoàn tất MVP ở cổng chức năng này. **Phụ thuộc**: T029, T030.

- [ ] T032 [US2] Chạy protocol5 lượt trên production500 icon đúng Chrome/máy4 lõi/8GB theo testing.md/§4; ghi môi trường, build,10 samples,2 medians và counter diagnostic riêng vào `specs/002-local-svg-library/validation.md`, tham chiếu `.cache/svg-library/performance.json` (FR-06-L07, SC-003/SC-004, US2/AC4). Đạt khi đủ5 lượt và ngưỡng spec đạt; thiếu môi trường/FAIL thì task vẫn mở, ghi NOT RUN/FAIL trung thực. **Phụ thuộc**: T031.

## Phase 5: User Story 3 — Tìm Thư viện SVG từ trang chủ (P2)

**Goal**: Tìm và mở công cụ qua một danh mục chung, tìm theo tên/keyword không dấu, giữ lazy route.

**Independent Test**: Không cần dữ liệu SVG: THU VIEN SVG/icon/BIEU TUONG cùng trả một mục công khai nhóm Thiết kế, xóa truy vấn không khớp khôi phục danh mục, mở/reload đúng URL.

**Tests first**: Viết kỳ vọng catalog/home trước khi đăng ký mục và thêm giao diện tìm kiếm.

- [X] T033 [US3] Viết test RED `frontend/src/app/core/catalog/catalog-search.spec.ts`, `frontend/src/app/features/home/home.component.spec.ts` và cập nhật kỳ vọng `frontend/src/app/app.component.spec.ts` theo contracts/ui.md (FR-01-P01/P02/P03, US3/AC1–AC4, SC-006). Đạt khi các case tên/keyword/dấu/đ/case/rỗng, cùng nguồn metadata, group/access/URL, lazy route đều có expected outcome trước implementation. **Phụ thuộc**: T023.

- [X] T034 [P] [US3] Đăng ký SVG và labels nhóm trong `frontend/src/app/core/catalog/tool-catalog.ts` theo [data-model.md](data-model.md): `ToolDefinition.id`, `ToolDefinition.name`, `ToolDefinition.description`, `ToolDefinition.keywords`, `ToolDefinition.group`, `ToolDefinition.access`, `ToolDefinition.route`. FR-01-P01/P03. Đạt khi một nguồn readonly, tên/URL/nhóm/quyền đúng data-model, chỉ thêm công cụ route đã hoạt động; không import feature/safety/storage vào catalog. **Phụ thuộc**: T033.

- [X] T035 [P] [US3] Triển khai pure normalize/search trong `frontend/src/app/core/catalog/catalog-search.ts` và search/group/clear UI trong `frontend/src/app/features/home/home.component.ts` theo research.md/R9, contracts/ui.md (FR-01-P01/P02/P04). Đạt khi computed từ cùng catalog, không filter/format trong binding, label/focus rõ, query không log/URL và normalize/search/group/clear đạt unit tests với fixture catalog. Cổng kiểm tra ba truy vấn SC-006 trên mục SVG thật và toàn bộ catalog/home tests nằm ở T036 sau T034+T035, không chặn T035 đang làm song song. **Phụ thuộc**: T033.

- [X] T036 [US3] Cập nhật home expectations trong `frontend/scripts/browser-smoke.mjs` và thêm US3 vào `frontend/scripts/svg-library-browser.mjs` theo testing.md (FR-01-P01–P04, SC-006). Đạt khi ba truy vấn SC-006 tìm đúng mục SVG do T034 đăng ký, toàn bộ catalog/home tests đạt, home→search→route/reload/404 chạy, production chunk chứng minh safety/IDB feature không eager ở home; không còn expectation danh mục trống của bootstrap. **Phụ thuộc**: T034, T035, T029.

- [ ] T037 [US3] Chạy build/tests/browser cho US3, kiểm tra thủ công search/clear/card bằng bàn phím và360px; ghi US3/AC1–AC4, SC-006 và phần SC-005 vào `specs/002-local-svg-library/validation.md` (FR-01-P01–P04). Đạt khi tên/mô tả/group/access/URL luôn nhất quán từ một catalog và không request auth/backend. **Phụ thuộc**: T036.

## Phase 6: User Story 4 — Đặt tên bộ và bỏ đúng icon (P3)

**Goal**: Đổi tên bộ và xóa đúng mục theo ID; chỉ cập nhật UI sau commit, lỗi giữ draft/card.

**Independent Test**: Bộ có hai arrow.svg →đổi tên→bỏ một ID→reload còn đúng mục kia; inject lỗi ghi giữ draft/card; tên trắng báo tại trường, focus không rơi về body.

**Tests first**: Viết test transaction/mutation trước code; dùng seed chuẩn để kiểm chứng riêng story.

- [X] T038 [US4] Bổ sung test RED vào `frontend/src/app/features/svg-library/storage/svg-indexeddb.repository.spec.ts`, `frontend/src/app/features/svg-library/svg-library.management.spec.ts`, thêm `frontend/src/app/features/svg-library/svg-library-page.component.spec.ts` theo contracts/local-storage.md/§2–3 và contracts/ui.md (FR-06-L08/L10, US4/AC1–AC3). Đạt khi test rename trắng/success/abort, remove đúng ID/cascade/abort, giữ draft/card, lock khi import và focus sau commit được viết trước code. **Phụ thuộc**: T031.

- [X] T039 [US4] Bổ sung port renameCollection/removeItem trong `frontend/src/app/features/svg-library/storage/svg-storage.tokens.ts` và adapter `frontend/src/app/features/svg-library/storage/svg-indexeddb.repository.ts` theo data-model.md/§9, contracts/local-storage.md và [data-model.md](data-model.md): `SvgCollection.name`, `SvgCollection.updatedAt`, `SvgItemMetadata.collectionId`, `SvgThumbnail.itemId`, `SvgOriginal.itemId`. FR-06-L08. Đạt khi transaction validate/trim và cascade3 store đúng ID, không đọc original, complete mới resolve, rollback giữ bộ cũ; tests repository mutation đạt. **Phụ thuộc**: T038.

- [X] T040 [US4] Triển khai rename/remove state trong `frontend/src/app/features/svg-library/svg-library.management.ts` theo [data-model.md](data-model.md): `SvgLibraryState.collectionNameDraft`, `SvgLibraryState.mutationStatus`, `SvgLibraryState.metadata`. FR-06-L08/L10. Đạt khi committed/draft tách biệt, fail giữ draft/card/query, retry không nhập lại mục, chỉ update sau complete và khóa mutation lúc import; tests management mutation đạt. **Phụ thuộc**: T039.

- [X] T041 [US4] Tích hợp form tên bộ và nút bỏ đúng itemId trong `frontend/src/app/features/svg-library/svg-library-page.component.ts`, `.html`, `.scss`, `frontend/src/app/features/svg-library/components/svg-grid.component.ts` theo contracts/ui.md (FR-06-L08/L10). Đạt khi field error aria-describedby, nút có tên tệp, focus sang mục kế/prev hoặc bộ trống sau commit, không rơi body, failed không báo đã lưu; component tests đạt. **Phụ thuộc**: T040.

- [X] T042 [P] [US4] Mở rộng `frontend/scripts/svg-library-browser.mjs` cho US4/AC1–AC3 theo testing.md (FR-06-L08/L10, SC-002/SC-007). Đạt khi đổi tên/bỏ một arrow.svg/reload đúng499, tệp kia nguyên bytes/PNG, abort/native fault giữ draft/card, xóa hết có empty và PNG URLs đã cleanup; lưu bằng chứng riêng `.cache/svg-library/us4-browser.json` để tổng hợp ở bước bàn giao. **Phụ thuộc**: T041, T036.

- [ ] T043 [P] [US4] Chạy build/unit và kiểm tra thủ công rename/remove/field error/retry/focus/360px, ghi US4/AC1–AC3, SC-005 vào `.cache/svg-library/us4-manual.md` kèm ảnh (FR-06-L08/L10). Đạt khi không dùng màu làm trạng thái duy nhất, lỗi giữ nội dung đang soạn, thao tác chính hoàn thành bằng bàn phím; chạy độc lập phần harness ở T042 và không cùng ghi validation.md. **Phụ thuộc**: T041.

## Phase 7: Polish & Cross-Cutting Concerns

Bàn giao feature hoàn chỉnh sau bốn story; tổng hợp bằng chứng theo build cuối, không báo đạt cho kiểm tra chưa chạy.

- [X] T044 Chạy frontend production build, toàn bộ unit tests, smoke và feature browser suite qua `frontend/package.json`; rà dependency/feature chunk và production không chứa test bridge/fixtures theo plan/testing.md (FR-01-P01–P04, FR-06-L01–L10). Đạt khi build/tests PASS trên build cuối, không runtime exception/payload log/network hoặc đường đọc original trong UI; ghi lệnh/exit code trong `specs/002-local-svg-library/validation.md`. **Phụ thuộc**: T037, T042, T043.

- [X] T045 Cập nhật `README.md`, `frontend/README.md` và `specs/002-local-svg-library/quickstart.md` cho scripts/dependency đã tồn tại, npm ci/start/build/test, production/deep link và origin lưu trữ theo thực tế (FR-01-P03, FR-06-L05/L07/L09). Đạt khi checkout mới có hướng dẫn tái lập, script dự kiến đã được thay bằng trạng thái thật, không đòi backend/tài khoản/PWA hoặc thêm endpoint. **Phụ thuộc**: T044.

- [ ] T046 Đối chiếu báo cáo500+1/security/offline/manual/counters/performance với build cuối trong `specs/002-local-svg-library/validation.md` và `.cache/svg-library/performance.json` theo testing.md (SC-001–SC-007, FR-01/FR-06). Chỉ chạy lại phần bị thay đổi hoặc thiếu bằng chứng; nếu build ảnh hưởng thời gian thì đo lại5 lượt theo SC-003/SC-004. Đạt khi report cùng build cuối có đủ số liệu, manual và0 original reads; thiếu môi trường không được đánh dấu task xong. **Phụ thuộc**: T032, T044.

- [ ] T047 Hoàn thiện ma trận từng US/AC/FR/SC, cảnh báo/NOT RUN và kết luận hiến chương trong `specs/002-local-svg-library/validation.md`; kiểm tra `specs/002-local-svg-library/tasks.md` chỉ đánh dấu task có bằng chứng, rà code nằm đúng scope rồi bàn giao cho speckit-converge (FR-01/FR-06). Đạt khi source/tests/docs có liên kết truy vết, không tự sửa SRS hoặc backend/OpenAPI ngoài phạm vi; không gọi converge thay cho các kiểm tra còn thiếu. **Phụ thuộc**: T045, T046.

## Dependencies & Execution Order

### Thứ tự pha và cổng kiểm tra

~~~mermaid
flowchart TD
  A["T001–T003 Setup"] --> B["T004–T010 Foundation"]
  B --> C["T011–T023 US1: import/commit/preview"]
  C --> D["T024–T031 US2: restore/filter/diagnostics"]
  D --> E["T032: benchmark500"]
  C --> F["T033–T035 US3: catalog/home"]
  D --> G["T036–T037: browser/home gate"]
  F --> G
  D --> H["T038–T041 US4: mutations"]
  H --> I["T042–T043: browser/manual mutations"]
  G --> I
  G --> J["T044: regression"]
  I --> J
  J --> M["T045: docs"]
  E --> K["T046: bằng chứng build cuối"]
  J --> K
  M --> L["T047: bàn giao converge"]
  K --> L
~~~

- **Foundation**: T001→(T002,T003)→T004→T005→T006→T007→T008→T009→T010. Chưa có safety gate thì không được preview/lưu SVG người dùng.
- **US1**: Sau foundation; tests trước safety/thumbnail/import, rồi service→management→UI→route→Chrome→manual. Đây là checkpoint phần nhập của MVP, chưa cần card home của US3; chỉ đóng MVP sau US2/T032.
- **US2**: Sau checkpoint nhập US1, tận dụng snapshot/commit đã có; thêm restore/error semantics đầy đủ, filter và tối ưu viewport. T031 xác minh chức năng; T032 là cổng hiệu năng bắt buộc để đóng MVP US1+US2. Thiếu máy đo không là lý do làm giả số liệu; các task không phụ thuộc T032 vẫn có thể tiến hành theo DAG, nhưng không công bố MVP hoàn tất.
- **US3**: Phần catalog/search T033–T035 chỉ cần US1 đã có route thật; có thể tiến hành cùng US2 do khác mã nguồn. T036 phải đợi T029 vì cùng sửa svg-library-browser.mjs; không đăng ký link công cụ chưa có trang.
- **US4**: Bắt đầu sau US2 chức năng/T031, tránh tranh chấp management/repository tests. T042 phải đợi T036 vì chung harness; T043 chỉ manual/build/unit và ghi file riêng, không tranh chấp file của T042.
- **Polish**: T044 đợi home gate và cả browser/manual mutations. T045 docs và T046 đánh giá/chạy bổ sung bằng chứng có thể phối hợp sau T044 nhưng phải giữ file validation.md không có hai người cùng ghi. T047 chỉ xong khi cả hai nhánh xong.
- Khi chạm cùng file (management, repository.spec.ts, page, package.json, browser harness hoặc validation.md), thực hiện tuần tự theo phụ thuộc kể cả các story khác nhau; các cổng nghiệm thu ghi validation.md phải lần lượt tổng hợp thay vì cùng ghi. Không chạy benchmark trên thư mục dist đang bị build/watch ghi lại; dùng build đã đóng băng, kiểm tra lại khi build cuối thay đổi.

### Ví dụ làm song song theo từng story

| Phần | Công việc có thể làm song song | Điều kiện / lý do |
|---|---|---|
| Setup | T002 và T003 | Sau T001; generator/fixtures khác utility/server. |
| US1 — tests | T011, T012, T013 | Sau T010; test safety, thumbnail, import/management/zone ở các file riêng. |
| US1 — implementation | T014, T015, T018, T019 | Sau tests/phụ thuộc của từng task; contract AcceptedSvg đã có, safety/thumbnail/control/grid không cùng file. T016 đợi T014+T015. |
| US2 — tests | T024 và T025 | Sau T023; management tests khác component tests. |
| US2 — implementation | T026 và T027 | Sau T024/T025; computed management khác grid/thumbnail. T028 nối hai phần. |
| US3 | T034 và T035 | Sau T033; metadata catalog khác pure search/home. T036 đợi cả hai và T029. |
| US4 | T042 và T043 | Sau T041 và riêng T042 đợi T036; browser harness và manual ở file bằng chứng khác nhau. Không song song T039/T040/T041 vì có phụ thuộc trực tiếp. |

## Independent Acceptance / Traceability

| User story | Tiêu chí kiểm tra riêng | Task triển khai / bằng chứng |
|---|---|---|
| US1 (P1) | URL công khai, picker/drop500+1, hai tên trùng, safety, quota/abort, offline import | T011–T023; US1/AC1–AC6, phần import của AC7; SC-001, SC-007 và keyboard phần US1. |
| US2 (P1) | Same IDs/bytes/PNG sau reload, ARROW ra2 trước cuộn, empty-filter khác read-error,0 original reads | T024–T032; US2/AC1–AC5, hoàn tất phần filter của US1/AC7; SC-002–SC-004. |
| US3 (P2) | Ba truy vấn không dấu/keyword tìm đúng một mục; clear/nhóm/quyền/URL/deep link | T033–T037; US3/AC1–AC4, SC-006. |
| US4 (P3) | Tên còn sau reload; bỏ đúng một ID trùng tên; lỗi giữ draft/card/focus | T038–T043; US4/AC1–AC3, SC-002/SC-005/SC-007 phần mutation. |
| Hoàn chỉnh | Build cuối khớp toàn bộ evidence, đủ5 samples/median, không payload ra mạng/log | T044–T047; SC-001–SC-007, hiến chương I–VI trong phạm vi. |

FR-01-P01/P02: T033–T037; FR-01-P03: T020,T034,T036,T037; FR-01-P04: T018,T020,T023,T028,T037,T041,T043. FR-06-L01/L02: T004,T005,T016–T022; FR-06-L03: T011,T014,T015,T021; FR-06-L04: T007–T010,T016,T021,T022; FR-06-L05: T008,T017,T024–T031; FR-06-L06: T024,T026,T028,T029; FR-06-L07: T006,T009,T025–T032,T046; FR-06-L08: T038–T043; FR-06-L09: T017,T021,T029,T031,T044; FR-06-L10: T018–T020,T023,T028,T037,T041,T043.

## Implementation Strategy

1. **Checkpoint nhập**: Làm Phase1–3, kiểm chứng phần nhập US1 tại URL trực tiếp. Giữ lưu thật, safety gate và lỗi từng tệp; đây chưa phải mốc nghiệm thu MVP.
2. **Hoàn tất MVP US1+US2**: Làm tiếp Phase4 tới T032 để có nhập → lọc → reload → tìm lại icon, nghiệm thu offline đầy đủ và đủ5 lượt đo hiệu năng đúng SRS. Trạng thái NOT RUN/FAIL ở cổng hiệu năng giữ MVP chưa hoàn tất.
3. **Increment 3**: Phase5 nối catalog/home với công cụ đã hoạt động, bảo đảm không phá lazy loading hoặc smoke cũ.
4. **Increment 4**: Phase6 thêm rename/remove nguyên tử, quản lý focus/draft/error. Dùng seed để kiểm tra riêng mà không phải viết lại import.
5. **Bàn giao**: Phase7 tổng hợp evidence build cuối và chuẩn bị converge. Không tự mở rộng sang FR-07/editor, auth/cloud hoặc sinh API giả.

## Completion Summary (task generation)

| Nhóm | Số task |
|---|---:|
| Phase 1: Setup | 3 |
| Phase 2: Foundational | 7 |
| Phase 3: User Story 1 — Nhập nhiều SVG và biết kết quả từng tệp (P1, phần nhập của MVP) | 13 |
| Phase 4: User Story 2 — Tìm lại icon cũ ngay sau reload (P1, đóng MVP) | 9 |
| Phase 5: User Story 3 — Tìm Thư viện SVG từ trang chủ (P2) | 5 |
| Phase 6: User Story 4 — Đặt tên bộ và bỏ đúng icon (P3) | 6 |
| Phase 7: Polish & Cross-Cutting Concerns | 4 |
| **Tổng** | **47** |

Có 17 task đánh dấu [P]. Toàn bộ task có ID liên tiếp, phụ thuộc trỏ task trước, đường dẫn và điều kiện hoàn thành. Mọi constrained Entity.field của data-model.md được dẫn trong ít nhất một task triển khai (T004,T005,T034; thêm các citation vận hành ở T015–T017,T026,T039,T040).

Đây là kết quả sinh task, không phải báo cáo kiểm thử hoặc chứng nhận SC đã đạt. Bước kế tiếp: speckit-implement theo phần/MVP hoặc toàn bộ tasks.md, rồi speckit-converge.

## Yêu cầu bổ sung — cập nhật sidebar khi có chức năng mới

- [X] T048 Bổ sung quy tắc sidebar vào `AGENTS.md` và `docs/CODING-PRINCIPLES.md`, đồng bộ FR-01 trong SRS/spec/contract; thêm Thư viện SVG trong `frontend/src/app/layout/app-layout.component.html` (FR-01-P03/P04, FR-06-L10). Đạt khi liên kết tới `/tools/svg-library`, giữ aria-label/title khi thu gọn, đánh dấu trang hiện tại và Tab/Enter/reload đạt trên Chrome; ghi bằng chứng trong validation.md. **Phụ thuộc**: T020. Đây là task bổ sung theo yêu cầu trực tiếp, ngoài47 task gốc; không đóng các cổng manual/performance còn mở.
