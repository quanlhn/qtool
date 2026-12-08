# SVG Editor & Local Source Contract — FR-06-E01–E03, FR-07-E01–E09

## 1. Read boundary và nguồn

Grid phát editRequested(itemId) từ nút Chỉnh sửa dưới mỗi card (name gồm filename); controller điều hướng tới `/tools/svg-editor?item=<encoded ID>`. Grid chỉ có thumbnail port như002; không đọc original hay preload editor. Mở editor mới inject SVG_EDITOR_SOURCE_READER, đọc đúng metadata+original bằng get cùng readonly tx; resolve ở complete.

readSource result theo data-model: found(source) / missing; cả2 absent=missing, chỉ thiếu1/ID-size mismatch=source-corrupt; tx/open failure=source-read-failed hoặc typed storage unavailable/blocked. Không scan metadata/thumbnail500, không loadSnapshot/ensureDefaultCollection để mở nguồn, không tạo bộ rỗng. Giữ readOriginal oracle002 độc lập để không đổi existing tests semantics. Source Blob phải validate lại vì stored dữ liệu không thay safety gate.

Editor provider có connection riêng khi mở route, cùng DB token/name/hooks/diagnostics; close/destroy khi rời. Không thay schema4 stores/v1. Chọn file mới dùng native input accept SVG, hủy chọn no-op. Một document hiện hành, async load token loại kết quả cũ. URL thiếu item→empty chooser; lỗi missing có quay thư viện/chọn tệp, lỗi read có retry; không tự mở mục khác.

## 2. Tài liệu và property patch

Source File/Blob bất biến, không sửa/lưu lại original nguồn. Working tree chỉ detached XML, không append tree vào DOM app. Gate nguyên trạng profilev1 của002 trước preview; không thêm sanitizer allowlist ngoài ngoại lệ use đã có. Mở được cấu trúc safe không đồng nghĩa chỉnh được mọi element.

Editable: path/rect/circle/ellipse/line/polyline/polygon trực tiếp trong phần render. Exclude descendants của defs/symbol/clipPath/mask/pattern/marker và mọi subtree được use tham chiếu; giữ readonlyReason vì sửa shared definition có thể đổi nhiều hình. Node key là path session, không thêm id/data-attribute vào XML. List label tag+id nếu có+ordinal giúp chọn bằng mouse/keyboard; không cần click hit-test canvas hay draw shapes.

SetShapeProperty chỉ fill/stroke/stroke-width của key hiện hành. Parse CSS declarationList bằng css-tree hiện có, chỉ thay property được chọn bằng inline value+important để thắng rule/class/presentation khác; giữ nguyên property/priority khác và toàn stylesheet. Tôn trọng class/style !important, không sửa CSS rule dùng chung. Hiển thị inherited/styled/gradient là descriptor đọc được, không giả định computed style có trên detached tree. Fill/stroke chấp nhận màu đơn hợp lệ hoặc none; stroke-width finite≥0. Không đổi fill gradient khi người dùng chỉ đổi stroke-width. Không nhận CSS user expressions/URL mới ngoài gate.

Dimensions: đổi width/height root bằng px finite>0, lock ban đầu true; ratio lấy current dimensions hợp lệ trước thay đổi, thiếuwidth/height nhưng viewBox hợp lệ lấy width/height viewBox; đơn vị không chỉnh được giữ readonly/giải thích. Giữ viewBox và preserveAspectRatio. Không flatten transform hoặc rewrite geometry d/points. Invalid input giữ draft field+error, document cũ unchanged.

Command hợp lệ được chuẩn bị/validate/raster preview trước publish state mới một cách nhất quán; trong command pending khóa command/undo/save xung đột. Chỉ sau gate+PNG thành công mới push undo snapshot, publish workingXml/stateId/revision/preview. Fail giữ document/preview hợp lệ trước và error. Source replacement/destroy invalidate token; URL kết quả stale phải revoke.

## 3. Preview, undo, xuất và lưu

- Editor preview raster PNG contain512×512 từ AcceptedSvg; SvgRasterService nhận kích thước và trả PngRasterResult riêng. SvgThumbnailService.create giữ nguyên chữ ký wrapper128×128 và SvgThumbnail.width/height literal128 của002, không trả kiểu thumbnail128 cho PNG512. SVG temporary URL luôn revoke finally; preview PNG URL revoke khi thay/destroy. Không img raw original/object/embed/inline user SVG.
- Undo snapshot khôi phục XML/selection/dimensions/stateId cũ, nhưng tăng revision chống stale async. Undo lại nguồn/source checkpoint clean; không thêm redo/hạn mức history nghiệp vụ. Kiểm tra canonical tree ngoài property chỉnh và pixel/raster view để bảo toàn semantics, không đòi bytes serialized bản chỉnh bằng nguồn.
- Export serialize UTF-8, gate lại, giao Blob tới browser download với tên dựa source; không thay encoding declaration cũ thành byte không khớp. Chỉ đánh dấu exportedStateId khi validate/download initiation thành công. Không tuyên bố đã lưu OS file; failure giữ draft/dirty. Thu hồi download URL sau khi browser đã nhận, không trước click.
- SaveAsNew: capture valid revision→serialize UTF-8→gate→PNG128→prepare metadata/new UUID/name+`-edited.svg`→commitItem hiện có. Chỉ savedStateId khi tx complete; bản nguồn không đổi byte/ID/PNG. Không dedup theo tên hoặc ghi đè nếu tên mới trùng.
- Khi lưu từ tệp và chưa có collection, chỉ ensureDefaultCollection sau loadSnapshot đọc thành công xác nhận vắng; read-failed không thành empty. Atomic commit giữ4-store transaction của002. Không await raster/File/timer trong tx.
- Khóa double-save/source change/edit commands trong saving; save fail giữ current XML/history/selection/draft và cho retry. Lưu lỗi tx abort/quota không có orphan metadata/PNG/original. Mọi kết quả save/preview gắn documentId/revision, không áp vào tài liệu khác.

## 4. Dirty lifecycle

Dirty theo content stateId chưa khớp nguồn ban đầu/exported/saved checkpoint. Rời editor qua sidebar/header/home/card/Back dùng CanDeactivateFn confirmation; chọn file mới hoặc thay query item trên cùng instance xác nhận trong controller trước replace. Giữ nháp nếu cancel hoặc nguồn mới đọc/validate lỗi. Nếu cả guard và local replace có thể chạy, chỉ một nơi sở hữu confirmation để không hỏi2 lần.

Đổi query nguồn bị hủy/nguồn mới lỗi phải giữ hoặc phục hồi URL của tài liệu cũ cùng document cũ, dùng replaceUrl để không thêm history; không để URL itemB trong khi đang chỉnh itemA. Phục hồi URL dùng attempt token tránh vòng confirm/load lặp. File replacement không tự gắn một item ID thư viện không có thật.

beforeunload chỉ đăng ký khi dirty và gỡ khi clean/destroy; ghi rõ browser không bảo đảm prompt trên mọi thiết bị. Reload item URL chỉ phục hồi original nguồn, không hứa nháp. Popup unavailable không Router/navigation nên không hiện leave dialog/clear draft.

## 5. Bằng chứng bắt buộc

US2/AC1–AC9: hai duplicateIDs đúng source; readonly shared use; class/inline!important; gradient/transform/attributes canonical unchanged; size200×100→400×200/400×150; undo→source; download→reopen cùng hình; save new→IDs+bytes/PNG nguồn unchanged; quota/native abort/source missing/corrupt/read-error; stale preview/source/save; dirty navigation/query/chooser. Corpus danger/unsupported không preview/write/external request. Restore/filter500 originals0; edit lookup chỉ1 original.
