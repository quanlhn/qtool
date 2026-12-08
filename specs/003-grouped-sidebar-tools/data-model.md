# Data Model — FR-01, FR-06–FR-11

Canonical names cho bước tasks. Giữ types strict/readonly và enums string tường minh; phân biệt record persistent hiện có với runtime state. Không đổi DB schema hoặc lưu query/draft.

## 1. ToolDefinition và CatalogSearchState — FR-01-N01–N07

| Entity.field | Kiểu / ràng buộc |
|---|---|
| ToolDefinition.id | string ổn định duy nhất; map1:1 với17 FR |
| ToolDefinition.fr | FR-01…FR-17, một giá trị/mục |
| ToolDefinition.name/description | text không rỗng; mô tả một dòng |
| ToolDefinition.keywords | readonly string[]; tên/keyword normalize bằng hàm hiện có |
| ToolDefinition.group | ToolGroup.Design/Development/Time/Personal hiện có |
| ToolDefinition.access | Public hoặc Authenticated. Notes/reminders là Authenticated khi triển khai; availability vẫn unavailable. FR17 chưa có quyết định auth, xem quy tắc dưới |
| ToolDefinition.availability | ToolAvailability.Ready='ready' hoặc Unavailable='unavailable' |
| ReadyToolDefinition.route | URL nội bộ bắt buộc theo bảng spec |
| UnavailableToolDefinition.route | absent/never; không placeholder URL |
| ToolDefinition.order | số thứ tự trong nhóm; FR04 vẫn1 mục |
| CatalogSearchState.query | string RAM; không URL/log/storage |
| CatalogSearchState.open | boolean; đóng khi Escape/outside/NavigationEnd thành công |
| CatalogSearchState.results | computed readonly ReadyToolDefinition[], toàn bộ7 ready theo tên/keyword |
| UnavailableDialogState.toolId/trigger | một ID placeholder và tham chiếu phần tử gọi khi có dialog; không navigation |

Quyền FR17 chưa triển khai không được suy ra auth từ backend chưa có: catalog model mở rộng access bằng Planned='planned' cho mục unavailable chưa chốt quyền, đặc biệt Telegram. Ready không được có Planned. Catalog home/search không trả planned/unavailable. Không dùng enum này cấp quyền. Trang chủ FR01 public; các tools công khai khác như spec; FR02/03 authenticated label dù chưa phát triển.

Header: closed→focused/open→query/results hoặc empty→selection→navigation pending→closed khi success. Guard cancel giữ query/results và nháp. Clear đặtquery='' và focus input, không navigate; empty query trong panel mở cho7 ready. Escape đóng panel giữ input/query. Home card list không phụ thuộc panel open và hiển thị7 ready từ cùng catalog.

## 2. SVG records và source reader — FR-06-E01–E03

Persistent records SvgCollection/SvgItemMetadata/SvgThumbnail/SvgOriginal giữ chính xác [model002](../002-local-svg-library/data-model.md). DB personal-toolbox-svg version1; collections/itemMetadata/thumbnails/originals, ID không lấy tên.

- SvgEditorSource.itemId: string ID được yêu cầu; chỉ lookup đúng ID.
- SvgEditorSource.metadata: SvgItemMetadata cùng ID/collectionId hợp lệ.
- SvgEditorSource.original: SvgOriginal cùng itemId, Blob source.
- SourceReadResult: {status:'found',source} | {status:'missing'}; storage/corrupt failures reject bằng typed error.
- SvgEditorSourceReader.readSource(itemId): Promise<SourceReadResult>, token SVG_EDITOR_SOURCE_READER. Không export reader trong UI grid barrel.

Cả metadata+original vắng→missing; thiếu1 record hoặc ID/size không khớp→source-corrupt; transaction lỗi→source-read-failed. Không ensure collection/ghi thay thế khi đọc. Blob phải qua gate lại trước mở, không tin policyVersion stored làm chứng cứ source an toàn.

## 3. SvgEditorDocument / state — FR-07-E01–E09

| Entity.field | Kiểu / ràng buộc |
|---|---|
| SvgEditorDocument.documentId | ID runtime mới mỗi lần mở tài liệu; invalidates mọi async cũ |
| SvgEditorDocument.source | {kind:'library',itemId,name,blob} hoặc {kind:'file',name,blob}; Blob bất biến |
| SvgEditorDocument.originalBytes | Blob nguồn tham chiếu immutable, không replace bằng sanitizer output |
| SvgEditorDocument.workingXml | string XML của revision hợp lệ, serialization UTF-8 khi xuất; source có thể encoding khác |
| SvgEditorDocument.revision | số tăng mỗi command thành công, undo cũng tạo revision mới |
| SvgEditorDocument.currentStateId | identity nội dung snapshot, phục hồi khi undo; dùng dirty checkpoint |
| SvgEditorDocument.initialStateId | stateId bản nguồn đã mở hợp lệ; undo về đây là clean |
| SvgEditorDocument.exportedStateId/savedStateId | nullable checkpoint chỉ khi export/commit tương ứng thành công |
| SvgEditorDocument.selectionKey | node path trong DOM session hoặc null, không thêm ID vào XML |
| SvgEditorDocument.elements | readonly SvgEditableElement[] dẫn xuất từ document |
| SvgEditorDocument.dimensions | {width:number|null,height:number|null,unit:'px'|readonly,lockRatio:boolean} |
| SvgEditorDocument.undoStack | readonly SvgUndoSnapshot[]; mỗi command hợp lệ thêm snapshot trước đó |
| SvgUndoSnapshot.xml/selectionKey/dimensions/stateId | đủ khôi phục nội dung/lựa chọn/tỷ lệ, không ghi DB |
| SvgEditorState.status | EditorStatus.Empty/Loading/Ready/Error; load errors không xóa document hiện tại |
| SvgEditorState.previewStatus | Idle/Rendering/Ready/Error; documentId+revision token |
| SvgEditorState.commandBusy | boolean khóa command/undo/save xung đột trong khi gate/raster candidate |
| SvgEditorState.previewUrl | PNG Blob URL hiện hành, revoke khi thay/destroy |
| SvgEditorState.saveStatus | Idle/Saving/Saved/Error; khóa double save và command đổi tài liệu trong saving |
| SvgEditorState.fieldDrafts/fieldErrors | text đang nhập và lỗi cạnh field, không ghi vào workingXml khi sai |
| SvgEditorState.dirty | computed currentStateId khác cả savedStateId và exportedStateId, trừ trạng thái nguồn ban đầu không chỉnh |

Dùng stateId snapshot cho dirty để undo về bản đã lưu/xuất nhận đúng clean, đồng thời revision tăng làm async stale không thể trùng. Undo về nguồn ban đầu clean. Không dùng đơn thuần chỉ số undoStack làm revision.

SvgEditableElement: key(node path), label(tag/id/thứ tự), tag, editable:boolean, readonlyReason, fill/stroke/strokeWidth descriptor. Descriptor phân biệt explicitSolid/none/gradient/inheritedOrStyled/unsupported; không tự coi fill chưa biết là đen để ghi lại. Shape trong definition context hoặc subtree được use tham chiếu không editable.

Commands: SetShapeProperty(key,property,value), SetDimensions(width/height,lock), Undo. Property chỉ fill/stroke/stroke-width; màu đơn hợp lệ/none, width≥0. Kích thước>0 finite, khóa tỷ lệ dùng tỷ lệ trước command, viewBox unchanged. Invalid→fieldErrors, stateId/revision/undo/preview valid không đổi. Valid candidate→gate→raster512 đúng token→publish XML/stateId/revision/undo/preview cùng nhau; commandBusy khóa command xung đột. Gate/raster lỗi giữ bản hợp lệ trước, báo lỗi và không publish candidate. Source replacement/destroy invalidate token và revoke URL stale.

Save: ready→validating→thumbnailing128→committing→saved/error, dùngID mới; success không đổi source; fail không clear draft/history/query. Save transaction không await DOM/canvas. Chuyển source chỉ sau confirm dirty và đọc/validate nguồn mới thành công; stale load không replace hiện tại.

## 4. UiSample / HtmlEntity / CopyState — FR-08/FR-09

UiSample.id/group/variant/title/html/css/scopeClass: strings immutable versioned; group Button/Input/Table,9 IDs tổng. Preview và2 vùng copy dùng cùng html/css. Mã HTML bao trong scopeClass tương ứng; colspan2/rowspan2 có cấu trúc hữu hiệu. Không user HTML input.

HtmlEntity.id/character/name/description/namedEntity?/decimalEntity/keywords:16 records đầu, decimalEntity là chuỗi `&#n;`, namedEntity như `&nbsp;` hoặc null. InvisibleLabel cho nbsp để không render dòng trống. Tìm string literal, không RegExp. Render entity strings bằng text binding.

CopyState.status=idle/copying/copied/error; value nguyên chuỗi, message và selection target. Copy action chỉ thành copied sau Promise clipboard resolve; reject có error/manual selection, không xóa value. Thay item đang copy dùng token để không gắn success vào item khác.

## 5. RegexPreset / RegexDraft — FR-10-R01–R03

RegexPreset.id = hex-color/ipv4/digits/date-format; purpose, pattern, flags, matchingExample, nonMatchingExamples[], limitation. flags mặc định'', pattern anchored toàn chuỗi theo spec; bộ examples phải chạy qua cùng engine test. date-format không xác thực ngày lịch.

RegexDraft.pattern/flags/text:3 strings RAM, inputVersion:number tăng khi bất kỳ field đổi. RegexDraft.hasUserDraft:boolean phân biệt initial empty với text đã sửa; pendingPresetId/pendingAttemptId nullable; lastAppliedPresetId nullable. Store trong phiên navigation của SPA, không persist. Handoff chỉ truyền sampleId+attemptId rồi copy toàn3 strings sau quyết định replace, không từng field riêng. Giữ/thay consume pending một lần; navigation cancel/error clear pending của attempt đó và giữ draft.

## 6. RegexRun / Match / Capture — FR-11-X01–X04

- RegexRunRequest: {kind:'run',runId:string,inputVersion:number,pattern:string,flags:string,text:string}.
- RegexRunState.status: idle/running/succeeded/no-match/syntax-error/flags-error/cancelled/timed-out/worker-unavailable/worker-error; số match chỉ có ý nghĩa khi succeeded/no-match.
- RegexRunState.runId/inputVersion/startedAt/deadlineAt: tokens và monotonic time RAM. Main deadline=startedAt+1000ms, clear timer ở mọi terminal state.
- RegexMatch.value/start/end: full match string, UTF-16 index và index+length; end exclusive.
- RegexMatch.captures: readonly {index:number,matched:boolean,value:string|null}[], index bắt đầu1.
- RegexMatch.namedCaptures: readonly {name:string,matched:boolean,value:string|null}[]; không object với user-chosen property names.
- RegexRunResponse: {kind:'result',runId,inputVersion,matches:RegexMatch[]} | {kind:'error',runId,inputVersion,code:'invalid-flags'|'invalid-pattern'|'execution-failed'}.
- Syntax error messages hiển thị cố định theo code, không log raw exception chứa pattern/text.

Running→terminal một lần. Edit/new run/stop/destroy terminate/invalidate; response wrong token/version/state bỏ qua. Timeout/cancel không có partial success. Kết quả đầy đủ lưu runtime, render cửa sổ/từng phần không chặn input; không đặt cap/truncate nghiệp vụ. Nếu deadline đến trước hoàn tất, bỏ kết quả tạm và báo timed-out. Worker không biết navigation; main sở hữu lifecycle.

## 7. Integrity và error taxonomy

SVG: giữ enums002 cho invalid/unsafe/unsupported/preview/quota/write-aborted/blocked; editor thêm source-not-found/source-corrupt/source-read-failed/invalid-property/invalid-dimensions/export-failed. Không đổi nghĩa readOriginal của oracle002. UI lỗi có text hành động, không expose stack/schema/markup.

Search/sidebar không giữ payload feature. Draft/query không gửi external services. Import/output chỉ SVG UTF-8, HTML/CSS thuần và chuỗi entity/regex; không backend request hoặc migration. Kiểm tra records persistent chỉ tạo sau atomic complete và mọi UI result chỉ công bố cho token hiện hành.
