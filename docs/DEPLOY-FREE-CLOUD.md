# Triển khai miễn phí: Cloudflare Pages + Render + Neon

Tài liệu dành cho người vận hành. Mục tiêu: chạy Personal Toolbox tại
`https://tool.quanlhn.com` chỉ bằng gói miễn phí:

| Phần | Dịch vụ (gói Free) |
|---|---|
| Frontend Angular | Cloudflare Pages |
| Gộp `/api` cùng origin | Cloudflare Pages Function (proxy sang Render) |
| Backend Spring Boot | Render Web Service (Free, chạy bằng Docker) |
| PostgreSQL | Neon (Free) |
| Domain, HTTPS, giữ backend thức | Cloudflare (DNS của `quanlhn.com`, Workers Cron) |

Muốn tự chạy trên máy ảo thay cho Render/Neon thì xem [DEPLOY-LOCAL-VM.md](DEPLOY-LOCAL-VM.md).
Mọi giá trị `<...>` là ví dụ, thay bằng giá trị thật. Không commit mật khẩu, khóa hay token.

```
Trình duyệt ──HTTPS──> tool.quanlhn.com (Cloudflare Pages)
                         ├── /*      → tệp tĩnh Angular (fallback index.html)
                         └── /api/*  → Pages Function ──HTTPS──> <svc>.onrender.com ──> Neon
Cloudflare Worker (Cron) ──ping mỗi 10 phút trong khung giờ──> <svc>.onrender.com
```

## 1. Ràng buộc phải biết trước

1. **Frontend và `/api` phải cùng origin** (`tool.quanlhn.com`). Phiên đăng nhập là cookie
   HttpOnly `PT_SESSION`, CSRF đọc cookie `XSRF-TOKEN` bằng JavaScript, và frontend gọi
   `/api` bằng đường dẫn tương đối. Pages Function ở bước 7 chuyển `/api/*` sang Render.
   Không gọi thẳng `*.onrender.com` từ trình duyệt.
2. **Render Free ngủ sau 15 phút không có request đi vào**, mất khoảng 1 phút để thức dậy.
   Khi ngủ thì bộ lập lịch nhắc nhở, bản tin hàng ngày và Telegram polling cũng dừng. Nhắc
   nhở và bản tin quá hạn được gửi bù ngay khi backend thức (truy vấn `<= now`), nhưng gửi trễ.
   Trang và công cụ cục bộ vẫn mở bình thường vì nằm trên Pages; request `/api` đầu tiên
   đánh thức Render. Mỗi workspace có 750 giờ chạy mỗi tháng, đủ cho một dịch vụ chạy liên tục.
3. **Neon Free có 100 CU-giờ mỗi tháng** và tự tắt compute sau 5 phút không có truy vấn.
   Backend truy vấn CSDL mỗi 3–30 giây nên **Neon thức suốt thời gian Render thức**. Với
   compute 0,25 CU: 100 / 0,25 = **400 giờ/tháng ≈ 13 giờ/ngày**. Nếu giữ Render thức 24/7
   (0,25 × 744 ≈ 186 CU-giờ) sẽ vượt hạn mức và Neon tạm dừng compute tới tháng sau.
   Bước 6 giữ backend thức theo một khung giờ để nằm trong hạn mức.
4. Chỉ chạy **một** instance backend (Telegram `getUpdates` và lịch gửi giả định một máy
   chủ). Render Free chỉ có một instance nên điều kiện này luôn đúng.

Không dùng Cloudflare Tunnel: tunnel chỉ cần khi máy chủ gốc không có địa chỉ công khai
(trường hợp [DEPLOY-LOCAL-VM.md](DEPLOY-LOCAL-VM.md)); Render đã có HTTPS công khai. Không
dùng Firebase Hosting: gói Spark không proxy được `/api` sang máy chủ ngoài.

## 2. Chuẩn bị

- Tài khoản: Cloudflare, Render, Neon (và Firebase nếu bật push).
- Domain `quanlhn.com` đã thêm vào Cloudflare (nameserver trỏ về Cloudflare). Kiểm tra trong
  Cloudflare Dashboard → **DNS** của `quanlhn.com`. Chưa có bản ghi nào tên `tool`.
- Repo đã đẩy lên GitHub/GitLab để Render và Cloudflare Pages build tự động.
- Tạo `JWT_SECRET`: `openssl rand -base64 48` (hoặc PowerShell:
  `[Convert]::ToBase64String((1..48 | % {Get-Random -Max 256}))`).

Chọn cùng một khu vực cho Render và Neon để giảm độ trễ, ví dụ **Singapore**.

## 3. Tệp cần thêm vào repo

Hai tệp sau chưa có trong repo; tạo và commit trước khi làm các bước dịch vụ.

### 3.1. `backend/Dockerfile`

Render không có runtime Java dựng sẵn nên chạy bằng Docker.

```dockerfile
FROM eclipse-temurin:17-jdk AS build
WORKDIR /src
COPY . .
RUN sh ./mvnw -B -DskipTests package

FROM eclipse-temurin:17-jre
WORKDIR /app
COPY --from=build /src/target/personal-toolbox-0.0.1-SNAPSHOT.jar app.jar
# Free instance có 512 MB RAM
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=65 -XX:+UseSerialGC -Xss512k"
CMD ["java", "-jar", "app.jar"]
```

Tạo thêm `backend/.dockerignore` với một dòng `target/` để không gửi thư mục build vào image.
Image bỏ qua test, nên chạy `./mvnw.cmd verify` trên máy dev trước khi đẩy code. Nếu build
báo lỗi `mvnw` có ký tự `\r`, commit `backend/mvnw` với kết thúc dòng LF
(thêm `mvnw text eol=lf` vào `.gitattributes` rồi `git add --renormalize .`).

### 3.2. `frontend/functions/api/[[path]].js`

```js
// Chuyển nguyên request /api/* sang Render để frontend và API cùng origin (cookie phiên + CSRF).
export async function onRequest({ request, env }) {
  const url = new URL(request.url);
  return fetch(new Request(new URL(url.pathname + url.search, env.API_ORIGIN), request));
}
```

Cookie `PT_SESSION`/`XSRF-TOKEN` mà Render trả về không có thuộc tính `Domain`, nên trình
duyệt gắn chúng vào `tool.quanlhn.com`. Mỗi request `/api` tính vào hạn mức 100.000
request/ngày của Workers Free, dư cho dùng cá nhân. Thư mục `functions/` nằm ngoài `src/`
nên không ảnh hưởng build hay test Angular.

## 4. PostgreSQL trên Neon

1. Neon Console → **New Project**: đặt tên `personal-toolbox`, Postgres 17, region
   **AWS Asia Pacific (Singapore)**.
2. **Branches → main → Compute → Edit**: đặt kích thước cố định **0,25 CU** (min = max), để
   mức tiêu thụ đoán trước được (xem mục 1.3).
3. **Connect**: chọn database `neondb`, role mặc định, **tắt "Connection pooling"** (dùng
   endpoint trực tiếp, không có `-pooler`; Flyway và Hibernate chạy ổn định hơn trên kết nối
   trực tiếp). Từ chuỗi kết nối
   `postgresql://<user>:<password>@<host>/neondb?sslmode=require` lấy ra:

   ```text
   DB_URL=jdbc:postgresql://<host>/neondb?sslmode=require
   DB_USERNAME=<user>
   DB_PASSWORD=<password>
   ```

Không cần tạo bảng: Flyway tự chạy migration khi backend khởi động lần đầu.

Sao lưu thủ công (máy có `pg_dump` 17):

```bash
pg_dump -Fc "postgresql://<user>:<password>@<host>/neondb?sslmode=require" > toolbox-$(date +%F).dump
```

## 5. Backend trên Render

Render Dashboard → **New → Web Service** → chọn repo:

| Trường | Giá trị |
|---|---|
| Name | `personal-toolbox-api` (URL sẽ là `https://personal-toolbox-api.onrender.com`) |
| Region | Singapore |
| Branch | `main` |
| Root Directory | `backend` |
| Language | Docker |
| Instance Type | **Free** |

**Environment Variables**:

| Biến | Giá trị |
|---|---|
| `SPRING_PROFILES_ACTIVE` | `postgres` |
| `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | từ bước 4 |
| `SPRING_DATASOURCE_HIKARI_MAXIMUM_POOL_SIZE` | `3` (Neon Free giới hạn kết nối, app chỉ cần ít) |
| `JWT_SECRET` | chuỗi ngẫu nhiên ở mục 2 |
| `COOKIE_SECURE` | `true` |

Không cần đặt `PORT`: Render tự truyền `PORT` và `application.yaml` đã đọc biến này. Để
trống **Health Check Path** (mọi `/api/**` trừ đăng nhập/đăng ký đều trả 401 khi chưa đăng
nhập).

Kênh tùy chọn (xem [NOTIFICATION-CHANNELS-SETUP.md](NOTIFICATION-CHANNELS-SETUP.md)):

- Telegram: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`. Dùng **bot riêng cho production**,
  khác bot đang chạy ở máy dev, nếu không hai backend sẽ tranh nhau tin `getUpdates`.
- Firebase push: tải tệp JSON tài khoản dịch vụ vào **Environment → Secret Files** với tên
  `fcm.json`, rồi đặt `FIREBASE_CREDENTIALS=/etc/secrets/fcm.json`; thêm
  `FIREBASE_WEB_API_KEY`, `FIREBASE_WEB_APP_ID`, `FIREBASE_WEB_SENDER_ID`, `FIREBASE_VAPID_KEY`.

Bấm **Deploy**. Trong **Logs** chờ dòng Flyway áp migration và `Started ToolboxApplication`.
Kiểm tra:

```bash
curl -i https://personal-toolbox-api.onrender.com/api/auth/me   # 401 JSON "UNAUTHENTICATED" là đúng
```

Lúc deploy, Render bật bản mới trước khi tắt bản cũ nên có vài giây hai instance cùng chạy;
Telegram có thể ghi lỗi 409 trong log lúc đó, không ảnh hưởng dữ liệu.

## 6. Giữ backend thức theo khung giờ (Cloudflare Workers Cron)

Không có request đi vào thì Render ngủ, kéo theo nhắc nhở/bản tin chỉ được gửi khi có người
mở trang. Một Worker miễn phí ping backend mỗi 10 phút trong khung giờ chọn trước.

Chọn khung giờ sao cho `số giờ thức/ngày × 31 × 0,25 < 100` CU-giờ, tức **tối đa khoảng
12 giờ/ngày** (để chừa chỗ cho những lần mở trang ngoài khung giờ). Ví dụ 07:00–19:00 giờ
Việt Nam = 00:00–12:00 UTC. Đặt giờ bản tin hàng ngày và đa số nhắc nhở trong khung này;
ngoài khung, chúng được gửi bù khi backend thức lại.

1. Cloudflare Dashboard → **Workers & Pages → Create → Worker** → tên `toolbox-keepalive`,
   dán mã:

   ```js
   export default {
     async scheduled(_event, env) {
       await fetch(env.PING_URL); // 401 vẫn tính là request đi vào, đủ để giữ Render thức
     },
   };
   ```

2. Worker → **Settings → Variables**: `PING_URL` =
   `https://personal-toolbox-api.onrender.com/api/auth/me`.
3. **Settings → Triggers → Cron Triggers**: `*/10 0-11 * * *` (giờ UTC, tương ứng
   07:00–18:59 giờ Việt Nam).

Theo dõi mức dùng ở Neon Console → **Billing/Usage**. Nếu tiến gần 100 CU-giờ, thu hẹp khung
giờ trong Cron.

## 7. Frontend trên Cloudflare Pages

### 7.1. Tạo dự án Pages

Cloudflare Dashboard → **Workers & Pages → Create → Pages → Connect to Git** → chọn repo:

| Trường | Giá trị |
|---|---|
| Project name | `personal-toolbox` |
| Production branch | `main` |
| Framework preset | None |
| Root directory | `frontend` (để Pages thấy `functions/` ở mục 3.2) |
| Build command | `npm run build` |
| Build output directory | `dist/personal-toolbox/browser` |

**Environment variables (Production)**:

| Biến | Giá trị |
|---|---|
| `NODE_VERSION` | `22.17.1` |
| `API_ORIGIN` | `https://personal-toolbox-api.onrender.com` |

Pages tự chạy `npm ci` vì có `package-lock.json`. Bản build Angular không có `404.html` nên
Pages tự phục vụ `index.html` cho deep link như `/tools/notes`.

### 7.2. Gắn domain

Dự án Pages → **Custom domains → Set up a custom domain** → `tool.quanlhn.com`. Vì
`quanlhn.com` đã ở Cloudflare, bản ghi CNAME và chứng chỉ HTTPS được tạo tự động.

## 8. Kiểm tra sau triển khai

1. `curl -i https://tool.quanlhn.com/api/auth/me` → `401` với JSON `UNAUTHENTICATED`.
2. Mở `https://tool.quanlhn.com`, đăng ký tài khoản, đăng xuất rồi đăng nhập lại.
3. Tải lại trực tiếp `https://tool.quanlhn.com/tools/notes` → trang mở bình thường, không 404.
4. Tạo ghi chú, tải lại trang → ghi chú còn. Tạo nhắc nhở sau 2 phút → thông báo trong web
   xuất hiện trong khoảng 1 phút sau giờ hẹn (backend đang thức).
5. Nếu bật kênh: liên kết Telegram và bật push tại `/settings/notifications`, gửi thử.
6. Mở DevTools → Application → Cookies: `PT_SESSION` (HttpOnly, Secure) và `XSRF-TOKEN`
   thuộc `tool.quanlhn.com`.

Dữ liệu cục bộ (thư viện SVG, regex) gắn với origin: dữ liệu trên `localhost` hoặc
`*.pages.dev` không tự sang `tool.quanlhn.com`.

## 9. Cập nhật phiên bản mới

- `git push` lên `main`: Render build lại backend, Cloudflare Pages build lại frontend.
- Migration mới (`V<n>__*.sql`) được Flyway áp khi backend khởi động. Sao lưu Neon trước
  (mục 4) khi bản mới có migration.

## 10. Xử lý sự cố

| Triệu chứng | Kiểm tra |
|---|---|
| Request `/api` đầu tiên chờ ~1 phút | Render đang ngủ; bình thường với gói Free. Xem lại Cron ở mục 6 |
| Render log `OutOfMemoryError` hoặc dịch vụ tự khởi động lại | Giảm `MaxRAMPercentage` (50), giữ `SPRING_DATASOURCE_HIKARI_MAXIMUM_POOL_SIZE` nhỏ |
| Backend không khởi động, lỗi kết nối CSDL | Sai `DB_URL` (phải bắt đầu `jdbc:postgresql://`, có `?sslmode=require`) hoặc Neon đã hết CU-giờ tháng này (Neon Console → Usage) |
| Đăng nhập xong vẫn bị coi là chưa đăng nhập | Đang mở qua `*.pages.dev` hoặc gọi thẳng `*.onrender.com`; luôn dùng `https://tool.quanlhn.com` |
| Lỗi 403 khi lưu | Cookie `XSRF-TOKEN` không cùng origin với trang; kiểm tra Pages Function đang chạy (`/api/auth/me` trả JSON, không phải HTML) |
| `/api/...` trả về `index.html` | Thiếu `frontend/functions/api/[[path]].js` hoặc Root directory của Pages không phải `frontend` |
| `/api/...` trả lỗi 500 từ Pages | Chưa đặt `API_ORIGIN` cho môi trường Production, hoặc đặt xong chưa deploy lại |
| 404 khi tải lại `/tools/...` | Bản build có tệp `404.html` (Pages tắt chế độ SPA) |
| Telegram không nhận `/start` | Bot token đang được backend khác (máy dev) dùng |
