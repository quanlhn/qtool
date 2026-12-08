# Content Tools Contract — FR-08, FR-09, FR-10

## Shared copy và rendering

CopyCodeComponent nhận label/value readonly, output result; data là text, không innerHTML. Chờ clipboard Promise resolve mới thông báo “Đã sao chép”; reject/unavailable giữ value, giải thích và cho chọn textarea/pre bằng bàn phím. Selection chỉ giá trị cần copy, không thêm label/newline. Không fallback endpoint/log. Đổi item trong lúc copy phải bỏ completion token cũ. Native kiểm tra dán/read clipboard theo quyền test riêng; fake clipboard chỉ logic. Các vùng mã/result dài có tên truy cập và cuộn riêng ở360px.

## FR-08: UI samples

Canonical UiSample fields trong data-model. Dataset versioned gồm9 IDs:

| Group | IDs / cấu trúc |
|---|---|
| Button | button-primary, button-outline, button-disabled |
| Input | input-default, input-error, input-disabled |
| Table | table-basic, table-colspan (tiêu đề gộp2 cột), table-rowspan (ô dữ liệu gộp2 hàng) |

Mỗi record có đúnghtml/css/scopeClass. Preview và2 copy blocks dùng cùng record, không template preview riêng bị lệch. Iframe srcdoc sandbox không allow-scripts/allow-same-origin, title mô tả sample, chỉ developer-owned trusted static markup/style; không bất kỳ query/user text nào được nối vào srcdoc. Preview không phụ thuộc CSS Nebular; export HTML/CSS thuần có wrapper/scopeClass, CSS chỉ selector scoped. Disabled preview là trạng thái mẫu, không nút action app. Table đủ số ô/hàng hợp lệ cho colspan/rowspan, có caption/headers khi phù hợp.

Preview component chỉ nhận sampleId từ enum/dataset đã kiểm chứng, tự dựng document từ html/css của record rồi gán iframe.srcdoc qua DOM adapter nội bộ sau view init; sandbox là thuộc tính tĩnh rỗng. Không dùng generic bypass/trust service nhận chuỗi bất kỳ. Không nhận HTML từ query, textarea, entity, tester hoặc SVG. Mục tiêu adapter là giữ stylesheet của mẫu trong preview, đồng thời giới hạn rõ nguồn dữ liệu; kiểm thử markup/CSS pair và sandbox không bị nới để thao tác test.

Không runtime user HTML editor/script/external font/network. iframe không có form submissions hoặc link navigations cho mẫu này. Copy CSS không chứa toàn theme website. Acceptance:9 preview/mã, paste page trống, CSS không ảnh hưởng phần ngoài scope, copy2 vùng/fallback/keyboard/360px.

## FR-09: HTML entities

16 records đầu tối thiểu:nbsp/amp/lt/gt/quot/apos/copy/reg/trade/euro/hellip/ndash/mdash/bull/times/divide. Canonical values là chuỗi nguồn, ví dụ nbsp namedEntity=`&nbsp;`, decimalEntity=`&#160;`, character U+00A0 và invisible label “Khoảng trắng không ngắt dòng”. Entity có tên optional theo model cho mở rộng sau này, không tạo chuỗi rỗng có nút copy gây hiểu nhầm.

Query literal kiểm tra character/name/description/keywords/namedEntity/decimalEntity và phần số. Tên case-insensitive; query chứa&/#/; không bị parse thành markup/regex. Không khớp có clear→full dataset, input giữ focus. Copy có tên/mã số là2 thao tác riêng. `&nbsp;` phải là6 ký tự và `&amp;` là5, không trả ký tự đã decode. Các tên như lt/gt không thực thi HTML.

## FR-10: regex presets

Data lazy shared với tester, không catalog/header import. Four IDs và phạm vi canonical theo spec. Patterns dùng đầu^ và điều kiện kết thúc thật `(?![\s\S])`, tránh anchor$ mặc định cho phép vị trí trước newline cuối dù nghiệp vụ yêu cầu khớp toàn chuỗi. Flags mặc định chuỗi rỗng. Các pattern sau là dữ liệu hợp đồng, không implementation service:

- hex-color: `^#(?:[0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})(?![\s\S])`; matchingExample=`#12abEF`; negatives=`#12xzEF`, `12abEF`, `#12345`, `#123\n` (newline thật).
- ipv4: `^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9]{2}|[1-9]?[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9]{2}|[1-9]?[0-9])(?![\s\S])`; example=`192.168.1.1`; negatives=`256.1.1.1`, `01.2.3.4`, trailing newline.
- digits: `^[0-9]+(?![\s\S])`; example=`12345`; negatives=empty,`-1`,`1.2`,`123\n` (newline thật).
- date-format: `^(?:0[1-9]|[12][0-9]|3[01])/(?:0[1-9]|1[0-2])/[0-9]{4}(?![\s\S])`; example=`28/02/2024`; negatives=`00/01/2026`,`01/13/2026`,`1/2/2026`; `31/02/2026` khớp cấu trúc nhưng phải giải thích không kiểm chứng ngày lịch/năm nhuận.

UI mỗi record hiển thị purpose/pattern/flags/example+negative+limitation, Copy pattern và Thử ngay. Copy không tự thêm delimiter. Thử ngay chỉ chuyển pending sampleId+attemptId trong RAM và mở `/tools/regex-tester`, không dùng query pattern/text. Tester resolve ID từ cùng dataset. Nếu có user draft, dialog hỏi giữ/thay1 lần; giữ→không thay3fields, thay→atomically set pattern/flags/text từ sample và invalidate run cũ. Cả giữ/thay đều consume pending đúng1 lần. NavigationCancel/NavigationError hủy handoff của attempt đó, giữ draft; không tự apply preset cũ khi mở tester lần sau. Root draft service chỉ import từ lazy regex pages, không eager dữ liệu qua app.config.

Acceptance: cả4 mẫu copy/handoff đúng3 fields; ví dụ đúng/sai qua native tester; malformed pattern/flags/test text của người dùng không được coi là preset content hay xuất hiện trong URL/network/log.
