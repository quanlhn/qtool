# SVG Safety Contract — FR-06-L02/L03/L09, US1/AC4, SC-007

## 1. Ranh giới

Validator nhận File, trả AcceptedSvg (Blob nguyên bytes + DOM đã kiểm tra dùng nội bộ) hoặc SvgErrorCode. Không trả một bản SVG đã bị sửa nhưng vẫn mang nhãn original. Không ghi DB, tạo Blob URL, đưa vào DOM hoặc decode ảnh trước khi safety gate hoàn tất.

DOMParser XML detached không phải sanitizer. DOMPurify dùng instance riêng của feature; nếu isSupported=false hoặc cấu hình/parser không khả dụng thì từ chối, không bỏ qua kiểm tra.

## 2. Decode và cấu trúc

- Không tin extension/MIME làm bằng chứng SVG; kiểm tra nội dung. Tệp rỗng/file-read lỗi có mã riêng.
- Decode UTF-8 bằng TextDecoder fatal; hỗ trợ UTF-16 LE/BE có BOM, kiểm tra XML declaration khớp encoding. Encoding chưa hỗ trợ báo unsupported-svg, không đọc bằng cơ chế thay thế byte lỗi.
- Trước XML parse, từ chối DOCTYPE, khai báo ENTITY và processing instruction ngoài XML declaration. Không resolve external entity/stylesheet.
- Parse image/svg+xml, từ chối parsererror, root không phải svg trong namespace http://www.w3.org/2000/svg, namespace phần tử lạ, xml:base hoặc base URL thay thế.
- Không gọi document.adoptNode/append cho cây SVG người dùng. Tên File và lỗi chỉ binding text.

## 3. Profile tĩnh v1

Profile v1 đã được người dùng chốt ngày 08/12/2026 theo Clarifications của spec. Áp dụng allowlist SVG/SVG filters của DOMPurify làm nền cùng các hạn chế dưới đây. Người dùng chốt A khi implement: cho phép duy nhất `ADD_TAGS: ['use']` để giữ phần tử use đã nằm trong profile, sau khi kiểm tra namespace, thuộc tính, fragment nội bộ tồn tại và đồ thị không có chu trình. Không mở thêm tag hoặc dùng cấu hình này để vượt lỗi kiểm tra; vẫn so sánh canonical equivalence và giữ SANITIZE_DOM mặc định.

Phân loại trước khi trả lỗi: cấu trúc SVG không hợp lệ dùng invalid-svg; phát hiện script, handler hoặc tài nguyên ngoài dùng unsafe-svg, ưu tiên hơn unsupported-svg. Tệp tĩnh ngoài profile nhưng không có nguy cơ đã phát hiện dùng unsupported-svg. Ví dụ CSS transform, image nhúng PNG bằng data:image/png và a chỉ tham chiếu fragment nội bộ đều chưa hỗ trợ; image/a chứa URL ngoài hoặc bất kỳ tệp ngoài profile kèm script phải báo không an toàn. Data URI khác PNG vẫn bị từ chối theo kiểm tra an toàn URL, không được coi là PNG chưa hỗ trợ.

- Từ chối script, foreignObject, a, image, feImage, iframe, object, embed, phần tử animation/SMIL (animate/animateMotion/animateTransform/set/discard), handler on* ở bất kỳ namespace/case.
- Chấp nhận phần tử hình tĩnh, group/defs/symbol/use, gradient/pattern, clipping/masking, text và filter tĩnh còn được allowlist nền chấp nhận. Trường hợp thiếu hỗ trợ báo unsupported-svg theo từng tệp.
- Không cho URL ngoài ở bất kỳ href/xlink:href/src/thuộc tính tham chiếu, style hoặc CSS. Chỉ local fragment #id tồn tại trong cùng document; cấm http(s), protocol-relative, đường dẫn tương đối, data, blob, javascript, file và chuỗi URL rỗng. URL do ứng dụng tạo sau gate không chịu quy tắc input này.
- Reject thuộc tính namespace không được phép; ngoài xmlns khai báo SVG/xlink chuẩn, xlink:href là thuộc tính có namespace được hỗ trợ. Namespace giả không được coi là URL an toàn.
- Mỗi id trong SVG duy nhất; reference phải tồn tại. Kiểm tra đồ thị use/gradient/pattern/reference, từ chối chu trình tự tham chiếu hoặc tham chiếu lặp gây mở rộng vô hạn. Không đổi id vì có thể phá gradient.
- Các thuộc tính paint/reference như fill, stroke, filter, clip-path, mask, marker-start/mid/end phải đi qua parser giá trị CSS khi có grammar CSS, không chỉ kiểm tra href.
- Không strip script rồi lưu. Input vi phạm policy bị từ chối toàn tệp, các tệp khác trong lô vẫn được xét.

## 4. CSS: style attribute và style element

Dùng css-tree parse theo context declarationList/stylesheet. Lỗi parser, onParseError, node Raw, grammar không xác định hoặc giá trị không match lexer.matchProperty đều từ chối; parser tolerant không có nghĩa input an toàn.

- Decode CSS identifiers/string/URL bằng util parser trước so sánh; không dựa regex raw CSS. Reject escape/construct chưa canonicalize được thay vì đoán.
- Chỉ property tĩnh hỗ trợ SVG paint/layout/text trong allowlist v1: fill, fill-opacity, fill-rule, stroke, stroke-width, stroke-opacity, stroke-linecap, stroke-linejoin, stroke-miterlimit, stroke-dasharray, stroke-dashoffset, opacity, color, stop-color, stop-opacity, flood-color, flood-opacity, clip-path, clip-rule, mask, filter, marker-start, marker-mid, marker-end, display, visibility, vector-effect, paint-order, shape-rendering, text-rendering, font-family, font-size, font-style, font-weight, text-anchor, dominant-baseline, letter-spacing, word-spacing.
- Với property này, chỉ cho grammar tĩnh đã xác định; mọi Url node phải là local fragment đã được resolve. Function chỉ được phép nếu parser/lexer xác nhận và nằm trong tập màu/tính toán tĩnh rgb/rgba/hsl/hsla/calc/min/max/clamp hoặc url fragment hợp lệ.
- Reject custom properties, var(), env(), attr(), expression(), animation/transition, @import, @font-face, mọi at-rule và unknown function/property.
- Style rules chỉ cho selector tĩnh loại phần tử SVG, .class, #id, *, nhóm/combinator thông thường; không selector namespace lạ, pseudo-class/pseudo-element hoặc construct không hỗ trợ.
- Giữ CSS nguyên bản trong original khi được chấp nhận. Không lấy string AST generate để thay original.
- URL nội bộ như fill:url(#gradient) và gradient href="#base" hợp lệ phải qua được corpus; các biến thể CSS escape cố che external URL phải bị từ chối.
- Thuộc tính SVG transform trong profile vẫn được nhận; CSS property transform ngoài profile trả unsupported-svg nếu không có nguy cơ khác. Duyệt tìm nguy cơ ở URL/handler/script trước khi kết luận chỉ là chưa hỗ trợ.

## 5. DOMPurify không được âm thầm thay đổi input

Sanitize clone của document.documentElement với profile SVG/SVG filters, XML parsing/namespace SVG; không đưa Document trực tiếp vào sanitizer. Giữ SANITIZE_DOM mặc định; không dùng SANITIZE_NAMED_PROPS để tự đổi id, không ALLOW_UNKNOWN_PROTOCOLS.

So sánh cây gốc và cây kết quả ở SVG root: namespaceURI + localName, tập attributes theo namespace/localName và giá trị, thứ tự node con/text; bỏ khác biệt thứ tự attributes hoặc comments không thực thi. Nếu sanitizer bỏ/đổi/thêm phần tử, thuộc tính hay nội dung có ý nghĩa thì reject. Nếu không tìm được một SVG root tương đương thì reject. DOMPurify.removed chỉ hỗ trợ chẩn đoán trong test, không phải điều kiện bảo mật độc lập.

Sau kiểm tra clone, chỉ original Blob không thay bytes đi tới thumbnail pipeline; không post-process sanitizer output rồi đưa vào DOM. Gate trả policyVersion=1.

## 6. Thumbnail

Sau gate: Blob URL SVG→HTMLImageElement.decode/load→canvas128×128 contain→toBlob(image/png). Decode lỗi/toBlob null/canvas lỗi hoặc timeout10 giây cho tệp đó→preview-failed; chưa ghi bất kỳ record nào. 10 giây là chặn tài nguyên kỹ thuật, không phải mục tiêu tốc độ nhập cả lô hay hạn mức tệp.

Revoke SVG URL trong finally; tạo PNG URL khi card cần hiển thị; revoke PNG URL khi card ra cache, mục bị bỏ hoặc route destroy. Không persist Blob URL. Lưới dùng img src PNG, có nhãn văn bản tên tệp; không innerHTML, bypassSecurityTrustHtml, object/embed.

## 7. Corpus và bằng chứng

PASS: path hai màu, text Unicode, viewBox, transforms tĩnh, inline fill/stroke, style attribute/class, gradient tuyến tính/hướng tâm + href nội bộ, defs/use an toàn, clip/mask/filter tĩnh phù hợp profile, tên File giống HTML.

REJECT: XML hỏng/rỗng/root sai; DOCTYPE/entity/PI stylesheet; script/onload/foreignObject/animation; image/feImage/a; URL ngoài trong href/xlink, paint URL, style attribute, style element; protocol-relative/relative/data/blob/javascript, CSS escape/comment/newline che URL, @import/@font-face, var/custom props, Raw/invalid grammar, namespace giả, xml:base, reference không tồn tại/chu trình. Reject không đồng nghĩa mọi trường hợp đều unsafe-svg: phân loại theo mục 3. Cần riêng các fixture CSS transform/PNG nhúng không nguy hiểm→unsupported-svg và fixture ngoài profile kèm script→unsafe-svg; tất cả đều không preview/write, không tự sửa original để nhận vào.

Kiểm tra cả XML entity dạng numeric trong thuộc tính và CSS escapes sau decode. Mỗi trường hợp phải khẳng định không có write/Blob preview trước reject; Chrome thật theo dõi network và script side effect. Không dùng việc img tự chặn script/external URL làm bằng chứng validator đã từ chối.

Nguồn: [DOMPurify](https://github.com/cure53/DOMPurify), [CSS Tree parser](https://github.com/csstree/csstree/blob/master/docs/parsing.md), [CSS Tree utils](https://github.com/csstree/csstree/blob/master/docs/utils.md), [DOMParser](https://developer.mozilla.org/en-US/docs/Web/API/DOMParser/parseFromString), [SVG image mode](https://developer.mozilla.org/en-US/docs/Web/SVG/Guides/SVG_as_an_image).
