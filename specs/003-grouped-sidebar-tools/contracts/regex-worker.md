# Regex Worker Contract — FR-11-X01–X04

Contract nội bộ browser, không HTTP API. Types canonical ở data-model.md; UI Controller→Management→Runner→dedicated Worker. Worker entry là module static do bundler build cùng origin, không URL người dùng hoặc Blob code tùy ý. Build cấu hình webWorkerTsConfig riêng; app DOM tsconfig không include worker lib conflicts.

## Protocol/lifecycle

Main gửi đúng1 RunRequest `{kind:'run',runId,inputVersion,pattern,flags,text}` mỗi worker mới. Worker trả ResultResponse hoặc ErrorResponse đúng runId/inputVersion. Không console/post payload ra external resources. Native Worker unavailable/startup/message/error failure trả worker-unavailable/worker-error và giữ input; tuyệt đối không fallback regex trên main.

Main tạo startedAt/deadlineAt và timer1000ms từ Chạy, gồm startup. Một run hiện hành; terminate + clear handlers/timer khi terminal, Dừng, input edit, new run hoặc page destroy. `postMessage(cancel)` không đủ để ngắt exec mắc kẹt, nên cancel là main-owned terminate. Chỉ response khớp runId/inputVersion đang running và còn trước deadline được publish. Kết quả đến muộn kể cả timer chưa dispatch nhưng đã quá deadline→timeout. Timeout có thông báo≤2s từ Chạy trên môi trường nghiệm thu, UI tiếp tục dùng được.

Terminal state một lần; `no-match` là thành công có0matches, khác invalid-pattern/invalid-flags/cancelled/timed-out/execution-failed. Không hiển thị kết quả một phần như full success. Kết quả cũ bị xóa hoặc đánh dấu không hiện hành ngay khi input đổi. Root draft có thể giữ3 input giữa navigation, runner worker phải bị hủy khi rời tester.

Response execution-failed ánh xạ RunState.worker-error, không phải syntax-error. Response invalid-pattern/invalid-flags lần lượt ánh xạ syntax-error/flags-error. Lỗi bootstrap asset không được giả thành pattern sai.

Điều kiện offline: worker module là tài nguyên cần tải, ngoài page/preset data. Native offline gate phải có ít nhất1 run thành công trước khi ngắt mạng và bảo đảm worker asset còn trong browser cache; không suy ra route vừa hiện là worker đã tải. Hosting/static server cần cache tài nguyên JS có hash bằng fresh/immutable cache policy (HTML vẫn revalidate), để worker mới có thể tạo từ asset đã có khi offline. Phải kiểm chứng Chạy/Dừng/quá hạn rồi chạy lại trong điều kiện offline; asset không còn thì báo worker-unavailable giữ input, không chạy main thread. Không hứa first-run offline khi worker chưa tải hoặc first-load offline/PWA. Khi đo500 dùng CacheDisabled như protocol, không lấy warm worker cache làm timing SVG.

## Semantics

1. Xác minh flags riêng bằng tạo regex rỗng với flags; lỗi→invalid-flags. Sau đó compile pattern+flags; lỗi→invalid-pattern. Không tự trim/thêm/bỏ flags hoặc dấu `/`; input pattern được hiểu nguyên chuỗi, không eval.
2. Không g: exec tối đa một lần, kể cả có y. Có g: lặp exec; gy vẫn sticky nên gap làm dừng. Không ép global/sticky khác ý định người dùng.
3. Mỗi match value/index/end (UTF-16 index và end exclusive), numbered captures từ1 và named entries. Không tham gia→matched:false/value:null; matched rỗng→true/''.
4. Match rỗng phải tăng lastIndex bằng AdvanceStringIndex theo unicode=u hoặc v, xử lý surrogate pair; vị trí hiển thị vẫn UTF-16. Không g chỉ1 lần không cần vòng lặp. Không sửa source regex để tránh empty matches.
5. Full-match index không cần thêm d. Nếu người dùng có d thì giữ nguyên, không đổi nội dung match; flags được browser engine hỗ trợ theo cú pháp JavaScript của môi trường chạy.
6. Error messages UI dựa code, không in raw exception/pattern/text; group names hiển thị bằng text, không key prototype assignment.

## Vectors bắt buộc

| Pattern / flags / text | Expected |
|---|---|
| `(ab)` / g / `ab ab` |2 fullmatches[0,2),[3,5), group1=`ab` |
| `(ab)` / empty / `ab ab` |1 match đầu |
| `ab` / gy / `ab ab` |1 match, dừng ở gap |
| `(?:)` / g / `ab` |[0,0),[1,1),[2,2) |
| `(?:)` / g / một emoji dài2 UTF-16 units |[0,0),[1,1),[2,2) |
| `(?:)` / gu hoặc gv / cùng emoji |[0,0),[2,2); v không hỗ trợ→flags-error có giải thích |
| `(a)?()` / empty / empty text |group1 unmatched/null, group2 empty/true |
| `(?<word>ab)` / g / `ab` |named entry word=`ab` |
| `[` / empty / bất kỳ |syntax-error ở pattern, inputs giữ |
| `ab` / gg hoặc invalid flag / bất kỳ |flags-error ở flags |
| `ab` / uv / bất kỳ |flags-error |
| `(a+)+$` / empty / a lặp đủ dài +`!` |native timeout, không UI hang, không result partial |

Unit có fake Worker để chủ động response trước/sau cancel/deadline, error/messageerror, runA→runB/input edit/destroy và cleanup; engine pure function tests logic trong môi trường hỗ trợ regex, không cố chạy catastrophic synchronous trong test runner. Native Chrome chạy module Worker thật cho timeout, đồng thời thao tác header/sidebar unavailable để chứng minh UI còn tương tác. Sau timeout/Dừng phải chạy pattern hợp lệ tiếp theo thành công.

## Kết quả lớn và privacy

Không đặt giới hạn match/text mới hoặc truncate ngầm. Chỉ publish số liệu thành công khi đầy đủ; hiển thị theo cửa sổ hoặc render từng phần với controls truy cập được để tránh DOM quá lớn. Với streaming nội bộ nếu cần, collection chưa hoàn tất không được hiện như full success và token/deadline vẫn áp dụng; không thay protocol công bố cuối nếu chưa cập nhật contract/tests. Không thêm telemetry cho thời gian/payload; thời gian benchmark và logs test chỉ fixed event labels/counters/status.
