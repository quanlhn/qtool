# Tasks: Sidebar/header và FR-07–FR-11

**Status**: Mã và kiểm chứng tự động đã thực hiện;21/23 tasks hoàn tất. T021 manual và T022 hardware giữ mở. Các tình huống PARTIAL/NOT RUN trong validation.md không được xem là đã nghiệm thu toàn bộ.

Input: plan.md, spec.md, data-model.md, research.md, contracts/, testing.md, quickstart.md. Scope frontend-only FR-01-N01–N07, FR-06-E01–E03, FR-07–FR-11. Không hook extensions.yml. Checklist requirements16/16 PASS. Tests theo30 AC/8 SC, TDD cho nghiệp vụ; không tick nghiệm thu thủ công/hardware khi chưa chạy.

## Phase 1: Setup

- [X] T001 Kiểm tra dependencies/ignore/frontend/package.json và ghi trạng thái baseline vào specs/003-grouped-sidebar-tools/validation.md; không thêm package hoặc nâng stack. Phụ thuộc: không.

## Phase 2: Foundation

- [X] T002 Tạo shared confirmation và copy component trong frontend/src/app/shared/confirmation-dialog.component.ts, copy-code.component.ts; tests copy resolve/reject/stale/manual selection trước implementation. FR-COM-02/03; data-model.md CopyState.status/value/message/selection target. Phụ thuộc:T001.

## Phase 3: US1 (P1) — sidebar/header

Independent test:17/4 groups, click/keyboard ready routes, placeholder popup không navigation, header search mọi route/360px.

- [X] T003 [US1] Viết tests catalog/search/header trong frontend/src/app/core/catalog/catalog-search.spec.ts và layout/header-tool-search.component.spec.ts trước code; FR-01-N01–N07, US1/AC1–AC6. Phụ thuộc:T002.
- [X] T004 [US1] Triển khai catalog union17 và header search state trong frontend/src/app/core/catalog/tool-catalog.ts, catalog-search.management.ts; theo data-model.md ToolDefinition.id/fr/name/description/keywords/group/access/availability/order, ReadyToolDefinition.route, UnavailableToolDefinition.route, CatalogSearchState.query/open/results. FR-01-N01/N02/N06/N07. Chỉ ready khi route đã có. Phụ thuộc:T003.
- [X] T005 [US1] Tích hợp grouped sidebar/dialog/header bên phải và bỏ home input trong frontend/src/app/layout/, features/home/home.component.ts, styles.scss, app.config.ts; theo data-model.md UnavailableDialogState.toolId/trigger. FR-01-N03–N07, mouse/keyboard/focus/responsive. Phụ thuộc:T004.

## Phase 4: US2 (P1) — SVG editor

Independent test:duplicate source→edit→undo→download/save ID mới, source immutable và error rollback.

- [X] T006 [US2] Tests nguồn missing/corrupt/abort trong frontend/src/app/features/svg-library/storage/svg-indexeddb.repository.spec.ts và property/CSS/use/undo trong features/svg-editor/services/svg-document.service.spec.ts trước code. FR-06-E01–E03, FR-07-E01–E09. Phụ thuộc:T005.
- [X] T007 [US2] Thêm source port/readSource vào frontend/src/app/features/svg-library/storage/svg-storage.tokens.ts, svg-indexeddb.repository.ts; data-model.md SvgEditorSource.itemId/metadata/original, SourceReadResult, SvgEditorSourceReader.readSource; giữ schema/model002 và boundary original. FR-06-E02. Phụ thuộc:T006.
- [X] T008 [US2] Triển khai models/property patch/history/raster trong frontend/src/app/features/svg-editor/models/, services/ và svg-library/services/svg-raster.service.ts; theo data-model.md SvgEditorDocument.documentId/source/originalBytes/workingXml/revision/currentStateId/initialStateId/exportedStateId/savedStateId/selectionKey/elements/dimensions/undoStack, SvgUndoSnapshot.xml/selectionKey/dimensions/stateId, SvgEditableElement.key/label/tag/editable/readonlyReason/fill/stroke/strokeWidth. FR-07-E02–E06. Phụ thuộc:T007.
- [X] T009 [US2] Triển khai management + page + guard/card edit action/lazy route trong frontend/src/app/features/svg-editor/, svg-library/components/svg-grid.component.ts, app.routes.ts; theo data-model.md SvgEditorState.status/previewStatus/commandBusy/previewUrl/saveStatus/fieldDrafts/fieldErrors/dirty. Source and preview race, query URL restore, dirty confirmation, save new complete mới success. FR-06-E01/E03, FR-07-E01–E09. Phụ thuộc:T008.

## Phase 5: US6 (P1) — Regex tester

Independent test:(ab), empty Unicode, syntax/flags, timeout/cancel/restart trên worker thật.

- [X] T010 [US6] Viết engine/lifecycle tests trong frontend/src/app/features/regex-tester/services/regex-engine.spec.ts, regex-runner.service.spec.ts; FR-11-X01–X04, US6/AC1–AC6. Phụ thuộc:T009.
- [X] T011 [US6] Triển khai typed worker/runner/management trong frontend/src/app/features/regex-tester/; theo data-model.md RegexRunRequest.kind/runId/inputVersion/pattern/flags/text, RegexRunState.status/runId/inputVersion/startedAt/deadlineAt, RegexMatch.value/start/end/captures/namedCaptures, RegexRunResponse; deadline1000ms, main terminate, không fallback main. Phụ thuộc:T010.
- [X] T012 [US6] Tích hợp tester page/results paging và Worker tsconfig trong frontend/src/app/features/regex-tester/, frontend/tsconfig.worker.json, angular.json, app.routes.ts; FR-11-X01–X04, FR-COM-01/03. Phụ thuộc:T011.

## Phase 6: US3 (P2) — UI samples

Independent test:9 variants→preview/export pair identical, copy/fallback.

- [X] T013 [US3] Tests9 sample data/export scope trong frontend/src/app/features/html-css-samples/data/ui-samples.spec.ts trước code. FR-08-T01–T03. Phụ thuộc:T012.
- [X] T014 [US3] Triển khai frontend/src/app/features/html-css-samples/ và route; data-model.md UiSample.id/group/variant/title/html/css/scopeClass; static-only sandbox preview từ cùng pair và2 copy blocks. Phụ thuộc:T013.

## Phase 7: US4 (P2) — entities

Independent test:nbsp/name/160/&#160;→raw6chars, empty/clear/copy error.

- [X] T015 [US4] Tests literal filter/raw entity trong frontend/src/app/features/html-entities/data/html-entities.spec.ts trước code; FR-09-H01–H03. Phụ thuộc:T014.
- [X] T016 [US4] Triển khai frontend/src/app/features/html-entities/ và route; data-model.md HtmlEntity.id/character/name/description/namedEntity/decimalEntity/keywords/invisibleLabel. Phụ thuộc:T015.

## Phase 8: US5 (P2) — regex library handoff

Independent test:4 presets/examples→tester exact3fields, draft keep/replace1 lần.

- [X] T017 [US5] Tests presets/draft handoff trong frontend/src/app/features/regex-shared/data/regex-presets.spec.ts và regex-draft.store.spec.ts trước code; FR-10-R01–R03. Phụ thuộc:T016.
- [X] T018 [US5] Triển khai frontend/src/app/features/regex-shared/, regex-library/ và route; data-model.md RegexPreset.id/purpose/pattern/flags/matchingExample/nonMatchingExamples/limitation, RegexDraft.pattern/flags/text/inputVersion/hasUserDraft/pendingPresetId/pendingAttemptId/lastAppliedPresetId; cancel consume đúng attempt. Phụ thuộc:T017.

## Phase 9: Integration & validation

- [X] T019 Nối catalog ready7, frontend/scripts/browser-smoke.mjs, svg-library-browser.mjs; thêm tools-browser.mjs + package.json script, static hashed-JS cache trong serve-dist.mjs. FR-01/FR-06–FR-11; testing.md30AC. Phụ thuộc:T018.
- [X] T020 Chạy full unit/build/native worker+editor+copy/header/500 regression và ghi specs/003-grouped-sidebar-tools/validation.md với exit codes/build/environment; source/counters/privacy/production bridge checks. FR-01/FR-06–FR-11 SC-001–SC-008 (phần tự động). Phụ thuộc:T019.
- [ ] T021 Kiểm tra bằng tay chuột/bàn phím/picker/copy/download/focus/360px, lưu ảnh và validation.md; FR-01-N05/N07, FR-COM-03, SC-007. Chưa chạy giữ mở; không chặn ghi tài liệu trung thực. Phụ thuộc:T020.
- [ ] T022 Đo500 production5 lượt đúng máy4lõi/8GB, originals0; report specs/003-grouped-sidebar-tools/validation.md và .cache/svg-library/performance.json. FR-06/SC-008, giữ gate002; máy khác referenceonly. Phụ thuộc:T020.
- [X] T023 Cập nhật README.md, frontend/README.md, specs/003-grouped-sidebar-tools/quickstart.md và validation.md, rà scope/tasks/links, hooks sau implement. Không cần T021/T022 PASS để ghi NOT RUN; không tuyên bố đủ gate nếu thiếu. Phụ thuộc:T020.

## Dependencies & strategy

T001→T002→US1(T003–T005)→US2(T006–T009)→US6(T010–T012)→US3(T013–T014)→US4(T015–T016)→US5(T017–T018)→T019→T020→(T021,T022,T023).

Tests trước code trong từng story. MVP shell chỉ có các route thật, feature đầy đủ cần cả6 stories. T021/T022 là gate evidence riêng, thiếu môi trường ghi NOT RUN, không báo hoàn tất feature. Không [P] vì lượt này thực thi tuần tự cùng workspace; sau foundation có thể tách UI samples/entities theo file ở các lượt khác. Không tự tạo agent hoặc gọi converge thay nghiệm thu.

Total23tasks:setup1,foundation1,US1:3,US2:4,US6:3,US3:2,US4:2,US5:2,polish5. Mỗi task có FR/path/dependency, data-model fields dẫn rõ ở task implementing; review checklist giữ nguyên.
