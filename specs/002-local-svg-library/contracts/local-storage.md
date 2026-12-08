# Local Storage Contract — FR-06

Hợp đồng nội bộ trình duyệt, không phải HTTP API. Canonical fields tại [data-model.md](../data-model.md). Component không thao tác IndexedDB trực tiếp.

## 1. Read ports

| Operation | Input / output | Store và điều kiện |
|---|---|---|
| open | Promise kết nối v1 | upgradeneeded tạo store/index; blocked/versionchange có trạng thái lỗi, không delete DB. |
| loadSnapshot | collectionId→collection hoặc null + toàn metadata nhẹ | readonly collections+itemMetadata; đủ thông tin lọc500 mục; không thumbnails/originals. |
| ensureDefaultCollection |→SvgCollection | Chỉ sau read thành công xác nhận vắng; readwrite đọc lại và tạo nếu vẫn vắng để không ghi đè tab khác. |
| getThumbnail | itemId→PNG Blob/version hoặc lỗi | chỉ thumbnails; queue<=4, chỉ viewport/overscan một hàng. |
| readOriginal | itemId→original Blob hoặc not found | port riêng; grid/restore/filter không có quyền truy cập port này. Chỉ test oracle/tính năng tương lai. |

Có hai InjectionToken/read interfaces: SvgLibraryIndexRepository cho feature management; SvgOriginalReader riêng không inject vào management/card. Cùng adapter DB nhưng không export đường readOriginal vào barrel của UI.

Snapshot resolve khi readonly transaction hoàn tất. Read lỗi reject; không trả [] giả. Query trong bộ nhớ là literal lowercase/includes. Không tạo key range substring sai hoặc đọc trang đầu rồi chỉ lọc trang đó.

## 2. Write ports

| Operation | Input / output | Transaction / kết quả |
|---|---|---|
| commitItem | bộ record đã validate + thumbnail xong→committed metadata | readwrite collections/itemMetadata/thumbnails/originals; add3 record, cập nhật bộ; tất cả hoặc không có gì. |
| renameCollection | id, draftName→committed collection | trim/nonempty, readwrite collections; lỗi giữ draft. |
| removeItem | collectionId,itemId→committed removal | readwrite4 stores, kiểm tra collectionId của metadata, xóa3 records, cập nhật bộ; không đọc original. |

Không tự ghi đè mục theo tên, không dedup nội dung, không add lại mục saved khi retry lỗi thao tác khác. Không cập nhật UI committed trên request.onsuccess. Resolve ở transaction.oncomplete; onabort/error reject đúng một lần, lỗi có mã, không log nguyên exception.

Không await File/DOM/canvas/timer bên trong transaction. Pipeline luôn chuẩn bị payload trước mở transaction. File lỗi hoặc preview lỗi không vào commitItem. Lỗi quota/abort sau request success phải rollback cả ba store; các mục đã commit ở transaction trước không bị ảnh hưởng.

## 3. Trạng thái và thông báo

- Load: loading→ready-empty / ready-data / read-error; chỉ ready mới cho ghi để tránh bộ rỗng giả.
- Import: một batch/tab; xử lý tuần tự, yield event loop giữa tệp, trạng thái theo data-model. Khi batch chạy, disable thêm lô mới và thao tác rename/remove để UI không tranh chấp; vẫn cho lọc, cuộn và điều hướng. Input chọn tệp reset để chọn lại cùng tệp ở lô sau.
- Rời route: ngừng nhận tệp/khởi chạy tệp kế tiếp; transaction hiện tại để browser hoàn tất hoặc abort; hủy URL tạm, không báo success dự đoán. Reload chỉ khôi phục mục commit, không tự resume lô cũ.
- Name update/remove: disable đúng thao tác đang saving; error message cho thử lại, giữ draft/card; các lỗi input gần trường.
- Thumbnail read lỗi: card giữ tên/kích thước, báo lỗi/thử lại, không fetch original để chữa.
- Quota hoặc quyền lưu bị từ chối khác invalid-svg/unsafe-svg. Không fallback sang lưu trong RAM nhưng gắn nhãn đã lưu.
- Không cần lưu history lô lỗi hoặc query qua reload. Không deleteDatabase/clear stores để phục hồi lỗi. Không gọi auth/API/backend.

## 4. Lifecycle và fault tests

- onversionchange đóng connection, báo cần mở lại; onblocked hướng dẫn đóng tab khác/thử lại. Upgrade không làm mất dữ liệu v1.
- Trong nhiều tab, readwrite transaction cập nhật bộ từ record hiện tại, không ghi lại snapshot metadata cũ; không hứa live sync/collaboration ngoài spec.
- Test native transaction: abort sau một request add thành công phải không có record mục ở cả3 stores và chưa đếm saved.
- Fault injection ở repository adapter/provider cho quota-exceeded, read-failed, storage-unavailable và write-aborted; provider chỉ ở unit/browser-test entry, không có endpoint hay switch qua query trong production.
- Diagnostic counters chỉ đếm store/operation/số record, không tên/bytes/query. reset/read qua bridge chỉ có browser-test build; không production telemetry.
- Đọc original bằng test oracle để đối chiếu bytes phải nằm ngoài cửa sổ đo restore/filter. Trong cửa sổ đó expected originals reads=0; thumbnail count giới hạn bởi viewport/overscan, không toàn500.
