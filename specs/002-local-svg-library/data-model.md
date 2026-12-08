# Data Model: FR-01 / FR-06

**Canonical constraints** cho bước tasks: dẫn đúng Entity.field dưới đây khi giao task; không lặp hoặc tự thay giới hạn. Nguồn nghiệp vụ: [spec.md](spec.md). Store thuộc IndexedDB personal-toolbox-svg, schema version1.

## 1. ToolDefinition — cấu hình, không lưu vào IndexedDB

Giữ interface/enums đang có tại frontend/src/app/core/catalog/tool-catalog.ts.

| Field | Kiểu / ràng buộc |
|---|---|
| ToolDefinition.id | readonly string, không rỗng, duy nhất; mục này svg-library. |
| ToolDefinition.name | readonly string không rỗng, Thư viện SVG. |
| ToolDefinition.description | readonly string một dòng không rỗng; mô tả nhập/tìm SVG cục bộ. |
| ToolDefinition.keywords | readonly string[], gồm svg, icon, biểu tượng. |
| ToolDefinition.group | ToolGroup enum tường minh design/development/time/personal; mục này design. |
| ToolDefinition.access | ToolAccess enum public/authenticated; mục này public. |
| ToolDefinition.route | đường dẫn nội bộ tuyệt đối; mục này /tools/svg-library, duy nhất và khớp route lazy. |

FR-01-P01–P03. Home/search cùng đọc một nguồn; không tạo các mục chưa triển khai. searchKey công cụ là giá trị dẫn xuất, dùng NFD/bỏ dấu/đ→d/lowercase.

## 2. SvgCollection — store collections, keyPath id

| Field | Kiểu / ràng buộc |
|---|---|
| SvgCollection.id | literal local-default; chỉ một bộ trong feature này. |
| SvgCollection.name | string đã trim, không rỗng; mặc định Bộ SVG của tôi. Không thêm max length nghiệp vụ chưa có trong spec. |
| SvgCollection.updatedAt | epoch milliseconds hữu hạn, không âm; cập nhật trong cùng transaction với mutation. |

Không có userId hoặc itemCount lưu riêng. Chỉ tạo bộ khi đọc thành công và xác nhận chưa có record; không tạo do read error. Các tab cùng khởi tạo: transaction đọc lại trước add, không ghi đè tên đã có. FR-06-L04/L05/L08.

## 3. SvgItemMetadata — store itemMetadata, keyPath id

| Field | Kiểu / ràng buộc |
|---|---|
| SvgItemMetadata.id | UUID mới mỗi mục được nhập, ổn định qua reload. add() chứ không put() khi nhập; ID collision là lỗi transaction, không ghi đè. |
| SvgItemMetadata.collectionId | local-default, tham chiếu SvgCollection.id. Index byCollectionId không unique. |
| SvgItemMetadata.originalName | string tên File gốc, giữ nguyên Unicode/case/khoảng trắng; render text. Không unique, không tự đổi tên. |
| SvgItemMetadata.normalizedName | originalName.toLowerCase(), phục vụ literal includes. Không dùng làm key, không loại dấu. |
| SvgItemMetadata.sizeBytes | integer >0, bằng original Blob.size, không suy ra từ chuỗi sau decode. |
| SvgItemMetadata.createdAt | epoch milliseconds hữu hạn, không âm; giữ nguyên khi reload/bỏ mục khác. |
| SvgItemMetadata.policyVersion | integer 1; phiên bản safety policy dùng khi chấp nhận original. |
| SvgItemMetadata.thumbnailVersion | integer 1; định dạng thumbnail hiện hành. |

Thứ tự hiển thị ổn định theo createdAt rồi id; lọc không thay danh tính/thứ tự. Không unique index theo tên/hash. Không chứa original Blob hoặc thumbnail Blob. FR-06-L02/L06/L07.

## 4. SvgThumbnail — store thumbnails, keyPath itemId

| Field | Kiểu / ràng buộc |
|---|---|
| SvgThumbnail.itemId | bằng SvgItemMetadata.id, quan hệ1:1. |
| SvgThumbnail.blob | Blob PNG không rỗng; raster từ SVG đã qua safety gate; không chứa SVG markup. |
| SvgThumbnail.mimeType | literal image/png, khớp blob.type. |
| SvgThumbnail.width | integer128. |
| SvgThumbnail.height | integer128. |
| SvgThumbnail.version | integer1, khớp metadata.thumbnailVersion. |

Vẽ contain, giữ tỷ lệ trên nền trong suốt. Chỉ PNG cho card trong viewport/overscan một hàng được đọc. Object URL là tài nguyên runtime, không lưu DB. FR-06-L02/L07.

## 5. SvgOriginal — store originals, keyPath itemId

| Field | Kiểu / ràng buộc |
|---|---|
| SvgOriginal.itemId | bằng SvgItemMetadata.id, quan hệ1:1. |
| SvgOriginal.blob | Blob không rỗng, nguyên bytes File được chấp nhận, sau policy gate. Không serialize DOM/sanitized string để thay thế. |

Dùng content type image/svg+xml cho URL decode sau safety gate; thay MIME wrapper không thay bytes. Không có đường đọc original từ restore/grid/search. Getter nội bộ riêng để kiểm tra/integration và tính năng tương lai; không tạo nút editor/detail/download ở feature này. FR-06-L02/L03/L07.

## 6. ImportBatch — chỉ trong bộ nhớ

| Field | Kiểu / ràng buộc |
|---|---|
| ImportBatch.id | UUID của lô. |
| ImportBatch.entries | một ImportEntry theo từng File đã chọn; index riêng, kể cả tên trùng. |
| ImportBatch.total | integer>=0, bằng entries.length. |
| ImportBatch.processed | số entry terminal saved/failed; không đếm request mới onsuccess là saved. |
| ImportBatch.succeeded | số entry saved sau transaction complete. |
| ImportBatch.failed | số entry failed. |

processed=succeeded+failed<=total; khi hoàn tất processed=total. Không lưu File của cả lô lâu hơn cần thiết; giải phóng tham chiếu từng tệp sau kết quả terminal. Một lô trong tab, tuần tự và nhường event loop giữa tệp. Hủy hộp chọn/tập rỗng không tạo lô thành công giả.

## 7. ImportEntry / ImportStatus / SvgErrorCode — chỉ trong bộ nhớ

| Field | Kiểu / ràng buộc |
|---|---|
| ImportEntry.id | UUID hoặc batchId+ordinal, không dùng tên làm key. |
| ImportEntry.fileName | tên tệp gốc, render text, không log. |
| ImportEntry.status | enum queued, validating, thumbnailing, persisting, saved, failed. |
| ImportEntry.itemId | chỉ có khi saved; bằng SvgItemMetadata.id đã commit. |
| ImportEntry.errorCode | chỉ có khi failed; enum dưới đây. |

Error codes có giá trị string tường minh: invalid-svg, unsafe-svg, unsupported-svg, preview-failed, file-read-failed, quota-exceeded, storage-unavailable, read-failed, write-aborted, upgrade-blocked, invalid-collection-name. Không đưa raw exception/markup vào UI hoặc log; tên tệp đặt cạnh thông điệp lỗi được dịch.

State: queued→validating→thumbnailing→persisting→saved. Mỗi bước có thể→failed; failed không đi tiếp đến write/preview không được phép. Chọn lại tệp là lần nhập mới/ID mới, không tự retry thành công cũ. FR-06-L01/L03/L04.

## 8. SvgLibraryState — chỉ trong bộ nhớ

- SvgLibraryState.loadStatus: enum loading, ready, read-error; ready + metadata.length=0 mới là bộ trống.
- SvgLibraryState.metadata: readonly SvgItemMetadata[], chỉ metadata; ID ổn định để track.
- SvgLibraryState.query: string, không lưu vào URL/log; query trống hiển thị toàn bộ.
- SvgLibraryState.visibleItems: computed trên toàn metadata theo normalizedName.includes(query.toLowerCase()); không side effect, không đọc DB trong computed.
- SvgLibraryState.collectionNameDraft: string; giữ khi rename fail, tên committed riêng.
- SvgLibraryState.mutationStatus: enum idle, saving, error; UI đổi dữ liệu committed sau transaction complete.
- SvgLibraryState.viewportItemIds: tập ID visible/overscan; chỉ các ID này yêu cầu PNG, generation token tránh kết quả cũ gắn nhầm card.

## 9. Transaction và toàn vẹn

- commitItem: add itemMetadata/thumbnails/originals + cập nhật collection trong một readwrite transaction, mỗi tệp một transaction. Tất cả record hoặc không có record nào.
- removeItem: xóa metadata/PNG/original theo itemId và cập nhật bộ cùng transaction; chưa complete thì UI chưa bỏ mục. Không đọc original để xóa.
- renameCollection: chỉ collections, trim/nonempty, giữ draft nếu abort.
- Promise mutation resolve duy nhất ở complete, reject ở abort/error; request success không resolve. Async parse/decode trước transaction, enqueue request liên tục trong transaction.
- Read snapshot collections+itemMetadata cùng readonly transaction; restore lỗi không fallback ghi bộ rỗng. Thiếu PNG của item hiển thị là lỗi/thử lại tại card, không dùng original tự tái tạo khi restore.
- Upgrade v1 chỉ tạo stores/index, không migration backend. onblocked/onversionchange có lỗi phù hợp; không deleteDatabase để chữa lỗi.
- Không tuyên bố phục hồi tệp chưa commit khi reload giữa lô. Không lưu lịch sử lỗi lô qua reload. Browser eviction/xóa website nằm trong giới hạn lưu cục bộ của spec.
