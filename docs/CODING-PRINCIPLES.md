# Personal Toolbox · Nguyên tắc lập trình chung

Áp dụng cho mọi tính năng, từ lúc viết spec đến lúc review code. Đặt file tại `docs/CODING-PRINCIPLES.md` và tham chiếu từ `AGENTS.md` ở gốc repository. Khi lập kế hoạch bằng Spec Kit, ghi các nguyên tắc liên quan vào tiêu chí nghiệm thu của tính năng.

## 1. Công nghệ và cách tổ chức

| Phần | Công nghệ | Quy ước |
|---|---|---|
| Backend | Java, Spring Boot, PostgreSQL | Tổ chức theo tính năng. Controller nhận và trả DTO, service xử lý nghiệp vụ, repository truy cập dữ liệu. Quản lý thay đổi schema bằng migration có phiên bản. |
| Frontend | Angular, TypeScript, Nebular | Dùng theme và component của Nebular làm nền. Trước khi thêm thư viện cho một công cụ, kiểm tra khả năng sẵn có, tương thích với phiên bản Angular/Nebular đang dùng và chi phí tải trang. |
| Push | Firebase Cloud Messaging (FCM) | Backend gửi thông báo. Angular và service worker tiếp nhận trên trình duyệt. |
| Hợp đồng API | OpenAPI (Swagger) | Mọi API của dự án được mô tả trong một file chung tại `docs/openapi.yaml`. |

## 2. Đăng ký, đăng nhập và duy trì phiên

- Đăng ký và đăng nhập bằng **username + password**, không yêu cầu xác minh hai bước. Username duy nhất trong PostgreSQL. Backend băm mật khẩu bằng bộ mã hóa mật khẩu thích hợp của Spring Security. DTO trả về và log phải loại bỏ mật khẩu và token.
- Sau khi đăng ký thành công, tạo phiên ngay. Cả đăng ký và đăng nhập đều trả `userId`, `username`, `expiresAt`; backend gửi access token JWT qua `Set-Cookie`. Angular lưu hai khóa `userId` và `username` vào localStorage sau khi backend xác nhận thành công.
- **Thời hạn access token là một tháng.** Quy ước triển khai đề xuất là một tháng lịch tính theo UTC, chẳng hạn từ 31/01 đến ngày cuối tháng 02 cùng giờ. Backend tính hạn một lần lúc phát hành và dùng cùng mốc cho JWT `exp`, cookie và `expiresAt`. Tải lại trang không kéo dài hạn.
- Cookie do backend quản lý, có `HttpOnly`, `Secure` trong môi trường HTTPS, `Path=/`; dùng `SameSite=Lax` cho triển khai cùng site. Ưu tiên frontend và API cùng origin qua `/api`. Bật bảo vệ CSRF cho các thao tác thay đổi dữ liệu dùng cookie, bao gồm đăng xuất. Cookie JWT và token CSRF phục vụ hai mục đích riêng.
- Mọi API riêng phải kiểm tra chữ ký, thuật toán cho phép và hạn JWT. Backend lấy danh tính từ phiên đã xác thực và kiểm tra quyền sở hữu tài nguyên. Giá trị userId trong localStorage chỉ dùng cho giao diện.

### Khi mở hoặc tải lại website

| Tình huống | Hành vi bắt buộc |
|---|---|
| Ứng dụng vừa khởi tạo | Auth service gọi một lần `GET /api/auth/me`. Trình duyệt tự gửi cookie; backend kiểm tra token và thời gian hết hạn. Route guard của trang riêng chờ kết quả trước khi điều hướng. |
| API trả 200 | Khôi phục người dùng, đồng bộ lại userId và username trong localStorage rồi mở URL đang truy cập. Người dùng không phải nhập lại mật khẩu, kể cả khi đã xóa localStorage nhưng cookie vẫn hợp lệ. |
| Thiếu cookie, JWT sai hoặc hết hạn | Backend trả 401. Frontend xóa thông tin người dùng cũ. Trang công khai tiếp tục dùng được; trang riêng chuyển đến đăng nhập và ghi nhớ đường dẫn nội bộ để quay lại. |
| Mất mạng hoặc API lỗi 5xx | Hiển thị lỗi kết nối và cho thử lại. Giữ trạng thái phiên là chưa xác định, tạm ẩn dữ liệu riêng. |
| Người dùng đăng xuất | Gọi backend để hết hạn cookie với đúng path/domain đã cấp. Sau khi thành công, xóa hai khóa localStorage, dữ liệu riêng trong bộ nhớ và liên kết push của phiên trên trình duyệt này. |

Cookie HttpOnly chỉ cho backend đọc giá trị token. Frontend có thể dùng expiresAt để cập nhật giao diện khi phiên sắp hết hạn; kết quả xác thực của backend quyết định quyền truy cập. Việc xóa cookie chấm dứt phiên trên trình duyệt hiện tại. Nếu cần vô hiệu hóa ngay mọi bản sao của JWT đã cấp, bổ sung cơ chế thu hồi phía máy chủ.

## 3. Swagger phải đi cùng chức năng

Mỗi khi thêm, sửa hoặc bỏ endpoint, cập nhật **cùng file** `docs/openapi.yaml` trong chính thay đổi đó. Với đăng nhập bằng cookie, khai báo OpenAPI security scheme kiểu `apiKey`, `in: cookie`, tên trùng cookie thực tế. Chỉ rõ endpoint công khai, endpoint yêu cầu xác thực và yêu cầu CSRF tương ứng.

Mỗi operation có method, path, operationId, mục đích, tham số, request body, response schema, mã trạng thái và ví dụ đầu vào/đầu ra phù hợp. Tái sử dụng schema lỗi và DTO chung qua components. Khi review, kiểm tra file parse được, mọi tham chiếu được giải quyết và ví dụ khớp với hành vi thực tế. Tính năng chỉ chạy trên trình duyệt không cần tạo API giả để đưa vào Swagger.

## 4. Angular và tái sử dụng

- **Template:** ưu tiên binding đến thuộc tính, signal hoặc giá trị đã tính. Dùng pure pipe cho chuyển đổi hiển thị, directive cho hành vi DOM dùng lại. Tránh gọi hàm lọc, sắp xếp hoặc định dạng trong interpolation và property binding. Event handler như `(click)="save()"` và đọc signal như `items()` là cách dùng hợp lệ.
- **Enum:** ưu tiên enum có giá trị tường minh cho tập giá trị hữu hạn dùng chung như nhóm công cụ, trạng thái nhắc nhở hoặc loại thông báo. Khi enum đi qua API, thống nhất giá trị giữa Java, TypeScript và OpenAPI.
- **Component:** trước khi tạo mới, kiểm tra component chung và Nebular. Đưa cấu trúc hoặc tương tác lặp lại vào shared component, chẳng hạn khung trang, thông báo lỗi và trạng thái danh sách rỗng. Component dùng chung nhận dữ liệu qua input, phát sự kiện qua output; màn hình gọi quyết định nghiệp vụ.
- **Lỗi:** dùng một component chung, ví dụ `app-error-message`, nhận thông điệp và tùy chọn thử lại. Lỗi của trường nhập đặt sát trường; lỗi tải danh sách đặt trong vùng danh sách. Nội dung nhập được giữ lại khi lưu lỗi.
- **Hiệu năng:** tải theo route đối với từng công cụ; thư viện chỉ phục vụ editor hoặc tester được tải cùng tính năng đó. Danh sách dùng ID ổn định để theo dõi từng mục.

## 5. Layout, HTML và CSS

Layout ứng dụng gồm **sidebar bên trái có thể mở rộng/thu gọn** và **main-content bên phải**. Layout sở hữu sidebar và phần tử main chứa router-outlet. Khi thu gọn sidebar, main-content sử dụng phần chiều rộng được giải phóng; các nút điều hướng vẫn có tên truy cập bằng bàn phím hoặc trình đọc màn hình.

Mỗi khi thêm chức năng có trang riêng, **cập nhật sidebar trong `frontend/src/app/layout/app-layout.component.html` cùng thay đổi**. Theo FR-01-N01–N09, sidebar hiển thị 29 mục/5 nhóm trong SRS; danh mục/home/search dùng cùng metadata và trạng thái khả dụng. Mục có trang hoạt động dùng liên kết đúng tên/route, trạng thái đang chọn (`routerLinkActive`/`aria-current`), tên truy cập và tooltip khi thu gọn. Mục chưa phát triển dùng nút mở popup có tên chức năng, không điều hướng hoặc tạo route giả; giữ URL/nháp/mục đang chọn, Đóng/Escape trả focus về nút gọi. Kiểm tra Tab/Enter/Space, focus, menu cuộn tới mục cuối, sidebar mở/thu gọn và360px. Chỉ tạo liên kết khi route đã hoạt động; trạng thái chưa phát triển không đồng nghĩa yêu cầu đăng nhập.

Mọi component trang được render trực tiếp trong main-content dùng cùng `app-tool-page`. Khung trang sở hữu các class, tiêu đề h1, vùng action, margin và padding. Component chức năng chỉ truyền tiêu đề và nội dung. Ví dụ một trang Angular:

```html
<app-tool-page title="Thư viện SVG">
  <button pageActions nbButton type="button" (click)="selectFiles()">Chọn tệp SVG</button>
  <app-svg-grid [items]="visibleItems()" />
</app-tool-page>
```

Template của app-tool-page:

```html
<section class="tool-page">
  <header class="tool-page__header">
    <h1 class="tool-page__title">{{ title }}</h1>
    <div class="tool-page__actions"><ng-content select="[pageActions]"></ng-content></div>
  </header>
  <div class="tool-page__body"><ng-content></ng-content></div>
</section>
```

Quản lý màu, typography, khoảng cách, bo góc và bóng đổ bằng token tập trung trong `frontend/src/styles.scss`. Cùng một bảng giá trị được dùng để đăng ký theme Nebular (`nb-register-theme`) và xuất ra CSS custom property `--pt-*`. Component không hard-code màu, spacing, bo góc hay bóng; style cục bộ chỉ dùng `var(--pt-*)`. Tiêu đề, nhãn, toolbar, lỗi và vùng nội dung cùng cấp dùng chung kiểu giữa các trang.

- **Phong cách:** tối giản, sáng và dịu mắt. Nền trắng ngà, mặt phẳng trắng, phân tách bằng viền 1px. Chỉ có một màu nhấn. Không dùng gradient, blur/glass, glow, emoji trang trí hay card lồng card. Bóng đổ chỉ dùng cho lớp nổi (popup, dropdown).
- **Màu:** nền `--pt-bg` #FAFAF7, mặt phẳng `--pt-surface` #FFFFFF, viền `--pt-border` #E3E1DA, chữ `--pt-text` #1F2328, chữ phụ `--pt-text-muted` #5C6370, màu nhấn xanh lục trầm `--pt-accent` #0F766E (hover #0B5F58, nền nhạt #E6F2F0), nguy hiểm `--pt-danger` #B42318. Chữ và màu nhấn đạt WCAG AA (≥ 4.5:1) trên nền sáng.
- **Chữ:** Be Vietnam Pro tự host qua `@fontsource/be-vietnam-pro`, chỉ subset latin và vietnamese, weight 400/500/600, fallback `system-ui, sans-serif`. Không tải font từ CDN ngoài. Chữ thân 15px, line-height 1.6. Chữ nhỏ 13px, không dùng dưới 12px. Tiêu đề trang (h1) 24px/600, h2 18px/600, h3 16px/600. Nút không viết hoa toàn bộ.
- **Khoảng cách:** thang 4px `--pt-space-1…7` = 4/8/12/16/24/32/48px. Padding trang là 32px trên desktop, 24px khi ≤ 900px, 16px khi ≤ 600px. Khoảng cách giữa các khối là 24px.
- **Hình khối:** `--pt-radius` 6px cho control và khối, `--pt-radius-lg` 8px cho popup. `--pt-shadow-overlay` chỉ dành cho lớp nổi.
- **Trạng thái:** focus là viền 2px màu nhấn, cách 2px, luôn hiển thị qua `:focus-visible`. Hover đổi nền hoặc đậm màu trong 150ms. Disabled dùng chữ xám, nền phụ và con trỏ `not-allowed`. Mục đang chọn ở sidebar có nền nhạt, thanh dọc 3px và chữ đậm, không chỉ dựa vào màu. Vùng bấm tối thiểu 40px. Mọi transition bị tắt khi `prefers-reduced-motion: reduce`.
- **Theme Nebular:** chỉ nạp theme của những component đang dùng (layout, sidebar, card, button, input, checkbox, overlay, typography) để giữ budget build. Khi dùng thêm component Nebular, thêm mixin theme tương ứng trong `styles.scss`.

Khung trang dùng chung trong `styles.scss`:

```css
.tool-page { max-width: var(--pt-content-max); margin: 0; padding: var(--page-padding); }
.tool-page__header { display: flex; align-items: center; justify-content: space-between; gap: var(--pt-space-4); flex-wrap: wrap; border-block-end: 1px solid var(--pt-border); }
.tool-page__title { margin: 0; font: 600 var(--pt-text-xl) / var(--pt-leading-tight) var(--pt-font); }
.tool-page__body { margin-block-start: var(--section-gap); }
```

Điều chỉnh giá trị ở token hoặc khung trang để mọi trang nhận thay đổi đồng nhất. CSS cục bộ dành cho nội dung riêng như canvas chỉnh SVG hoặc vùng tô màu kết quả regex.

## 6. Firebase Push

> Lịch triển khai (chốt 08/12/2026): đợt4 (feature005) báo nhắc nhở bằng hộp thông báo trong web khi trang mở; từ đợt5 (feature006) phần FCM dưới đây được áp dụng, cùng kênh Telegram (bot, liên kết bằng mã một lần). Hướng dẫn cấu hình: `docs/NOTIFICATION-CHANNELS-SETUP.md`.

Xin quyền khi người dùng chọn bật thông báo. Sau khi được cấp quyền, frontend đăng ký service worker, lấy FCM registration token và gửi tới API đã xác thực. Backend liên kết token với đúng tài khoản và trình duyệt. Thông tin xác thực để gửi qua Firebase chỉ nằm phía server. FCM registration token nhận diện nơi nhận thông báo, tách biệt với access token JWT dùng để đăng nhập.

Xử lý thông báo khi trang đang mở bằng listener của ứng dụng và xử lý nền qua service worker. Chọn một nơi hiển thị cho mỗi trạng thái để tránh hiện hai lần. Khi người dùng nhấn thông báo, mở đường dẫn nội bộ tương ứng rồi kiểm tra phiên và quyền truy cập. Khi từ chối quyền hoặc trình duyệt không hỗ trợ, các chức năng web còn lại vẫn hoạt động.

Khi token nhận push thay đổi, cập nhật bản ghi thiết bị. Khi Firebase báo token không còn hợp lệ, ngừng gửi tới token đó. Khi đăng xuất hoặc đổi tài khoản trên máy dùng chung, gỡ liên kết cũ trước khi liên kết tài khoản mới.

## 7. Luồng gọi API thì Frontend
- Luồng được chia làm 3 tầng: Controller -> Management -> service. Mỗi API có các class liên quan để lưu trữ dữ liệu từ response và request
- Controller là component giao diện trên dùng, gọi tới Management
- Management là tầng trung gian, nhận từ controller, gọi tới service và xử lý dữ liệu response từ api để convert thành model tương ứng rồi trả về controller
- Service thực hiện gọi api (gọi tới service-core), xử lý request, url, params, ... Trả thẳng response từ api cho Management xử lý
- Service core: một service khai báo cách gọi chung của các hàm GET, POST, PUT,... Xử lý đồng bộ cho xử lý api hoặc trả lỗi cho đồng nhất

## 8. Điều kiện hoàn thành khi review

- **Backend:** migration chạy được nếu schema đổi; API kiểm tra đầu vào, xác thực và quyền sở hữu; hợp đồng OpenAPI khớp controller.
- **Phiên đăng nhập:** thử đăng ký xong vào ngay, tải lại khi JWT còn hạn, hết hạn trong lúc dùng, xóa localStorage khi cookie còn hạn, mất mạng và đăng xuất trên máy dùng chung.
- **Frontend:** trang dùng khung chung, thao tác sidebar mở/thu gọn được, văn bản và khoảng cách đúng theme; kiểm tra cả trạng thái rỗng, đang tải và lỗi có thể thử lại.
- **Push:** kiểm tra quyền bị từ chối, nhận khi mở trang và ở nền, mở đúng màn hình sau khi nhấn, tài khoản cũ không còn nhận push trên trình duyệt đã đổi người dùng.
- **Bàn giao:** chạy build và các kiểm thử liên quan của phần bị thay đổi. Ghi kết quả thật và trường hợp cần thiết bị hoặc môi trường riêng để kiểm tra.

Tài liệu kỹ thuật tham chiếu: [HTTP cookies](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Cookies) · [Nhận Firebase Cloud Messaging trên web](https://firebase.google.com/docs/cloud-messaging/web/receive-messages).

