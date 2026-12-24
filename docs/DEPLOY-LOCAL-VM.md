# Chạy local và triển khai lên máy ảo Linux qua Cloudflare Tunnel

Tài liệu dành cho người vận hành. Phần 1 chạy dev trên máy cá nhân. Phần 2–7 build và chạy
bản production trên một máy ảo Linux (ví dụ Ubuntu 22.04/24.04), công khai qua Cloudflare
Tunnel, và **tách biệt hoàn toàn với một project khác đang chạy trên cùng máy ảo**.

Mọi giá trị `<...>` là ví dụ, thay bằng giá trị thật. Không commit mật khẩu, khóa hay token.

## 1. Chạy local (dev)

Điều kiện: Node.js 22.12+ / npm 10, JDK 17+, mạng cho lần chạy Maven đầu tiên.

Terminal 1, backend với PostgreSQL nhúng (dữ liệu mất khi dừng):

```powershell
cd backend
./mvnw.cmd spring-boot:test-run      # API tại http://localhost:8080
```

Muốn giữ dữ liệu thì dùng PostgreSQL thật với profile `postgres`, xem
[backend/README.md](../backend/README.md).

Terminal 2, frontend:

```powershell
cd frontend
npm ci
npm start                            # http://localhost:4200
npm start -- --port 8090             # nếu cần cổng khác
```

`npm start` nạp `proxy.conf.json` để chuyển `/api` sang `http://localhost:8080`. Gõ thẳng
`ng serve` sẽ **không** nạp proxy và mọi lời gọi API trả về lỗi; khi đó thêm
`--proxy-config proxy.conf.json`. Muốn trỏ tới backend khác, sửa `target` trong
`proxy.conf.json` (domain khác localhost thì thêm `"changeOrigin": true`).

Kênh Telegram/Firebase là tùy chọn: [NOTIFICATION-CHANNELS-SETUP.md](NOTIFICATION-CHANNELS-SETUP.md).
Bot Telegram local và bot trên máy ảo phải là **hai bot khác nhau**: backend đọc tin bằng
`getUpdates`, hai máy chủ dùng chung một token sẽ tranh nhau tin.

## 2. Kiến trúc trên máy ảo

```
Internet ──HTTPS──> Cloudflare ──tunnel──> cloudflared-toolbox (systemd)
                                              │
                                              ▼
                                  nginx 127.0.0.1:18081  (site riêng của toolbox)
                                   ├── /        → /srv/personal-toolbox/www (Angular)
                                   └── /api/    → 127.0.0.1:18080 (Spring Boot)
                                                        │
                                                        ▼
                                  PostgreSQL: database personal_toolbox, role toolbox
```

Frontend và API phải **cùng origin**: phiên đăng nhập là cookie HttpOnly `PT_SESSION`,
CSRF dùng cookie `XSRF-TOKEN`, và frontend gọi `/api` bằng đường dẫn tương đối. nginx gộp
hai phần vào một cổng, tunnel chỉ cần trỏ vào một địa chỉ.

## 3. Nguyên tắc tách biệt với project khác

| Tài nguyên | Project khác | Personal Toolbox |
|---|---|---|
| Người dùng Linux | user của project đó | `toolbox` (không đăng nhập, không sudo) |
| Thư mục | thư mục của project đó | `/srv/personal-toolbox`, cấu hình bí mật ở `/etc/personal-toolbox` |
| Cổng | giữ nguyên | backend `127.0.0.1:18080`, nginx `127.0.0.1:18081` |
| CSDL | database/role riêng | database `personal_toolbox`, role `toolbox` (không superuser) |
| nginx | site của project đó | tệp riêng `/etc/nginx/sites-available/personal-toolbox` |
| Cloudflare Tunnel | tunnel của project đó | tunnel riêng `personal-toolbox`, dịch vụ `cloudflared-toolbox` |
| systemd | unit của project đó | `personal-toolbox-backend`, `cloudflared-toolbox` |
| Node/Java | phiên bản của project đó | Node qua `nvm` trong user `toolbox`; JDK 17 dùng chung được |

Quy tắc:

- **Chỉ lắng nghe trên `127.0.0.1`.** Không mở cổng nào ra ngoài; Cloudflare Tunnel đi ra
  ngoài từ máy ảo nên không cần mở firewall chiều vào.
- **Kiểm tra cổng trước khi chọn**: `sudo ss -ltnp`. Nếu 18080/18081 đã bị dùng, chọn cặp
  khác và sửa ở mọi chỗ trong tài liệu này (biến `PORT`, nginx, tunnel).
- **Không sửa cấu hình của project kia** (site nginx, unit systemd, tunnel, database). Chỉ
  thêm tệp mới. Trước khi `systemctl reload nginx`, luôn chạy `sudo nginx -t`: một lỗi cú pháp
  trong site mới sẽ làm hỏng cả site của project kia.
- **Giới hạn tài nguyên** cho backend (`MemoryMax`, `-Xmx`) để toolbox không chiếm hết RAM
  của máy ảo.
- **Tunnel riêng** thay vì thêm hostname vào tunnel của project kia: token/credentials riêng,
  khởi động lại hay xóa tunnel này không ảnh hưởng project kia.
- Nếu project kia đã có PostgreSQL, dùng chung **server** nhưng database và role riêng; không
  cấp quyền chéo. Nếu project kia cần một phiên bản PostgreSQL khác hoặc bạn muốn cô lập
  hẳn, tạo một cluster riêng trên cổng khác (`sudo pg_createcluster 17 toolbox --port 5433`)
  rồi đặt `DB_URL` theo cổng đó.

## 4. Chuẩn bị máy ảo (làm một lần)

### 4.1. Gói hệ thống

```bash
sudo apt update
sudo apt install -y openjdk-17-jdk-headless nginx git curl
# PostgreSQL: bỏ qua nếu máy đã có (của project kia)
sudo apt install -y postgresql
```

PostgreSQL 17 là phiên bản Flyway đã kiểm chứng; bản 16 trở lên đều chạy được.

cloudflared: cài theo hướng dẫn chính thức của Cloudflare (gói `.deb` hoặc kho apt
`pkg.cloudflare.com`). Nếu project kia đã cài cloudflared thì dùng chung binary, chỉ cần
tunnel và unit systemd riêng ở bước 7.

### 4.2. Người dùng và thư mục

```bash
sudo useradd --system --create-home --home-dir /srv/personal-toolbox --shell /usr/sbin/nologin toolbox
sudo mkdir -p /srv/personal-toolbox/{src,app,www} /etc/personal-toolbox
sudo chown -R toolbox:toolbox /srv/personal-toolbox
sudo chown root:toolbox /etc/personal-toolbox && sudo chmod 750 /etc/personal-toolbox
sudo chmod 711 /srv/personal-toolbox
```

`useradd --create-home` tạo thư mục home với quyền 700/750, nên nginx (`www-data`) không vào
được `www/`. Quyền 711 cho người khác đi xuyên qua để tới `www/` nhưng không liệt kê được nội
dung; `src/`, `app/` vẫn chỉ `toolbox` đọc được. Vì thế user quản trị chạy `ls` trong các thư
mục này sẽ bị `Permission denied`: đó là bình thường, hãy kiểm tra bằng `sudo -u toolbox ls ...`.

Các lệnh build bên dưới chạy dưới user `toolbox`:

```bash
sudo -u toolbox -s /bin/bash      # mở shell của toolbox; thoát bằng exit
```

### 4.3. Node.js riêng cho toolbox

Cài Node qua `nvm` trong user `toolbox` để không đổi phiên bản Node hệ thống mà project kia
có thể đang dùng (thay `<phiên-bản-nvm>` bằng bản mới nhất trên trang nvm):

```bash
# trong shell của toolbox
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/<phiên-bản-nvm>/install.sh | bash
. ~/.nvm/nvm.sh
nvm install 22
node -v      # >= 22.12
```

### 4.4. CSDL

Từ đây, mọi lệnh có `sudo` chạy bằng user quản trị của máy ảo. Nếu dấu nhắc đang là
`toolbox@...`, gõ `exit` trước: user `toolbox` không có mật khẩu và không có quyền sudo, nên
`sudo` trong shell đó sẽ hỏi mật khẩu mà không có cách nào nhập đúng.

```bash
sudo -u postgres psql <<'SQL'
CREATE ROLE toolbox LOGIN PASSWORD '1111';
CREATE DATABASE personal_toolbox OWNER toolbox;
REVOKE CONNECT ON DATABASE personal_toolbox FROM PUBLIC;
SQL
```

`REVOKE ... FROM PUBLIC` để role của project kia không kết nối được vào database này. Làm
tương tự cho database của project kia nếu nó chưa có. Flyway tự tạo bảng khi backend khởi
động lần đầu.

### 4.5. Biến môi trường backend

Tạo `/etc/personal-toolbox/backend.env`:

```bash
sudo tee /etc/personal-toolbox/backend.env >/dev/null <<'ENV'
SPRING_PROFILES_ACTIVE=postgres
PORT=18080
SERVER_ADDRESS=127.0.0.1
DB_URL=jdbc:postgresql://127.0.0.1:5432/personal_toolbox
DB_USERNAME=toolbox
DB_PASSWORD=<mật-khẩu-mạnh>
JWT_SECRET=<chuỗi-ngẫu-nhiên>
COOKIE_SECURE=true
# Tùy chọn, xem docs/NOTIFICATION-CHANNELS-SETUP.md
#TELEGRAM_BOT_TOKEN=
#TELEGRAM_BOT_USERNAME=
#FIREBASE_CREDENTIALS=/etc/personal-toolbox/fcm.json
#FIREBASE_WEB_API_KEY=
#FIREBASE_WEB_APP_ID=
#FIREBASE_WEB_SENDER_ID=
#FIREBASE_VAPID_KEY=
ENV
sudo chown root:toolbox /etc/personal-toolbox/backend.env
sudo chmod 640 /etc/personal-toolbox/backend.env
```

- `JWT_SECRET`: tạo bằng `openssl rand -base64 48`. Thiếu biến này thì backend dùng khóa tạm
  và mọi phiên mất khi khởi động lại.
- `COOKIE_SECURE=true` vì người dùng truy cập qua HTTPS của Cloudflare.
- `SERVER_ADDRESS=127.0.0.1` buộc Spring Boot chỉ nghe nội bộ.
- Tệp JSON Firebase (nếu dùng) đặt cùng thư mục, `chown root:toolbox`, `chmod 640`.
- Muốn bật Telegram/push thì **xóa dấu `#` ở đầu dòng** và điền giá trị (viết liền
  `KEY=value`, không dấu cách quanh `=`), rồi `sudo systemctl restart personal-toolbox-backend`.
  Còn `#` thì trang Cài đặt thông báo vẫn hiện "Máy chủ chưa cấu hình". Kiểm tra bằng
  `journalctl -u personal-toolbox-backend -n 100 | grep -E 'not configured|could not be read'`.

## 5. Build trên máy ảo

```bash
# trong shell của toolbox
cd /srv/personal-toolbox/src
git clone <url-repo> .            # lần đầu; các lần sau: git pull

# Backend
cd backend
sh ./mvnw -B verify               # build + test trên PostgreSQL nhúng
#   (máy ảo yếu: sh ./mvnw -B -DskipTests package, và chạy test trên máy dev)
cp target/personal-toolbox-0.0.1-SNAPSHOT.jar /srv/personal-toolbox/app/app.jar

# Frontend
cd ../frontend
. ~/.nvm/nvm.sh
npm ci
npm run build
rsync -a --delete dist/personal-toolbox/browser/ /srv/personal-toolbox/www/
```

Bản build frontend nằm ở `frontend/dist/personal-toolbox/browser/` (gồm `index.html` và
`push-sw.js`). Đừng dùng cấu hình `browser-test` cho production.

## 6. Chạy backend và nginx

### 6.1. systemd cho backend

systemd chạy backend như một dịch vụ nền: tự khởi động cùng máy ảo, tự chạy lại khi lỗi,
ghi log vào journal. Mọi lệnh trong mục này chạy bằng **user quản trị** (gõ `exit` nếu dấu
nhắc đang là `toolbox@...`).

#### Bước 1. Kiểm tra trước khi tạo dịch vụ

```bash
sudo -u toolbox ls -l /srv/personal-toolbox/app/app.jar   # có tệp (từ bước 5)
sudo ls -l /etc/personal-toolbox/backend.env     # -rw-r----- root toolbox (từ bước 4.5)
readlink -f "$(which java)"                      # đường dẫn thật của java
java -version                                    # phải là 17 trở lên
sudo ss -ltnp | grep -E ':18080|:18081'          # không có dòng nào = cổng còn trống
```

Nếu máy có nhiều JDK và `java -version` nhỏ hơn 17, dùng đường dẫn đầy đủ của JDK 17 (ví
dụ `/usr/lib/jvm/java-17-openjdk-amd64/bin/java`) thay cho `/usr/bin/java` ở `ExecStart`.

Chạy thử bằng tay một lần để thấy lỗi cấu hình ngay trên màn hình (dừng bằng `Ctrl+C` khi
thấy dòng `Started ToolboxApplication`):

```bash
sudo -u toolbox bash -c 'set -a; . /etc/personal-toolbox/backend.env; set +a; \
  cd /srv/personal-toolbox/app && java -Xmx512m -jar app.jar'
```

`sudo` đọc được `backend.env`, còn `set -a` biến mọi dòng `KEY=value` trong tệp thành biến
môi trường cho Java. Lỗi hay gặp ở bước này: `password authentication failed` (sai
`DB_PASSWORD` so với bước 4.4), `Port 18080 was already in use` (đổi `PORT`).

#### Bước 2. Tạo tệp dịch vụ

Tạo `/etc/systemd/system/personal-toolbox-backend.service` bằng `sudo nano` (hoặc `sudo tee`
như bước 4.5), với nội dung:

```ini
[Unit]
Description=Personal Toolbox backend
After=network-online.target postgresql.service
Wants=network-online.target

[Service]
User=toolbox
Group=toolbox
WorkingDirectory=/srv/personal-toolbox/app
EnvironmentFile=/etc/personal-toolbox/backend.env
ExecStart=/usr/bin/java -Xmx512m -jar /srv/personal-toolbox/app/app.jar
Restart=on-failure
MemoryMax=768M
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=/srv/personal-toolbox/app
PrivateTmp=true

[Install]
WantedBy=multi-user.target
```

Ý nghĩa từng dòng:

| Dòng | Tác dụng |
|---|---|
| `After=... postgresql.service` | Khởi động sau mạng và PostgreSQL, để Flyway kết nối được CSDL ngay lần đầu |
| `User=toolbox`, `Group=toolbox` | Chạy bằng user riêng, không phải root |
| `WorkingDirectory` | Thư mục làm việc của tiến trình Java |
| `EnvironmentFile` | Nạp biến từ `backend.env`; systemd đọc tệp bằng quyền root nên `chmod 640` vẫn được |
| `ExecStart` | Lệnh chạy; phải là đường dẫn tuyệt đối. `-Xmx512m` giới hạn heap Java |
| `Restart=on-failure` | Tự chạy lại khi tiến trình thoát lỗi (không chạy lại khi bạn `stop`) |
| `MemoryMax=768M` | Trần RAM cho toàn tiến trình (heap + phần ngoài heap); vượt thì bị kill. Giữ lớn hơn `-Xmx` khoảng 256 MB |
| `NoNewPrivileges`, `ProtectSystem=strict`, `ProtectHome`, `PrivateTmp` | Cô lập: tiến trình không ghi được ra ngoài `ReadWritePaths`, không đọc `/home`, có `/tmp` riêng |
| `ReadWritePaths` | Thư mục duy nhất được ghi |
| `WantedBy=multi-user.target` | Cho phép `enable` để tự chạy khi máy ảo khởi động |

Máy ảo ít RAM (1–2 GB, dùng chung với project kia) thì hạ `-Xmx384m` và `MemoryMax=640M`.

Kiểm tra cú pháp tệp trước khi nạp:

```bash
sudo systemd-analyze verify /etc/systemd/system/personal-toolbox-backend.service
```

Không in gì là ổn. Cảnh báo về các unit khác của hệ thống có thể bỏ qua.

#### Bước 3. Nạp, bật và khởi động

```bash
sudo systemctl daemon-reload                               # đọc lại tệp unit
sudo systemctl enable --now personal-toolbox-backend       # bật tự chạy khi boot + chạy ngay
systemctl status personal-toolbox-backend --no-pager       # chờ "active (running)"
```

#### Bước 4. Xem log và xác nhận

```bash
journalctl -u personal-toolbox-backend -f                  # theo dõi trực tiếp, Ctrl+C để thoát
```

Lần khởi động đầu, chờ các dòng Flyway `Successfully applied ... migrations` và
`Started ToolboxApplication` (Spring Boot thường mất 10–40 giây trên máy ảo nhỏ). Sau đó:

```bash
curl -i http://127.0.0.1:18080/api/auth/me      # HTTP/1.1 401 + JSON "UNAUTHENTICATED" là đúng
```

`Connection refused` nghĩa là backend chưa chạy xong hoặc đã dừng; xem log.

#### Lệnh vận hành hằng ngày

```bash
sudo systemctl restart personal-toolbox-backend     # sau khi thay app.jar hoặc sửa backend.env
sudo systemctl stop personal-toolbox-backend        # dừng (không tự chạy lại)
sudo systemctl disable personal-toolbox-backend     # bỏ tự chạy khi boot
journalctl -u personal-toolbox-backend -n 200 --no-pager     # 200 dòng log gần nhất
journalctl -u personal-toolbox-backend --since "1 hour ago"  # log 1 giờ qua
```

Sửa tệp `.service` thì phải chạy `sudo systemctl daemon-reload` rồi `restart`; sửa
`backend.env` hoặc thay `app.jar` thì chỉ cần `restart`.

#### Lỗi hay gặp

| Log / trạng thái | Nguyên nhân và cách xử lý |
|---|---|
| `status=203/EXEC` | Sai đường dẫn ở `ExecStart`; kiểm tra bằng `readlink -f "$(which java)"` |
| `status=200/CHDIR` | `WorkingDirectory` không tồn tại hoặc `toolbox` không vào được thư mục |
| `Failed to load environment files` | Sai đường dẫn `EnvironmentFile` hoặc tệp chưa được tạo |
| `Unable to access jarfile` | Thiếu `app.jar`; làm lại bước 5 |
| `password authentication failed for user "toolbox"` | `DB_PASSWORD` khác mật khẩu đã đặt ở bước 4.4 |
| `Port 18080 was already in use` | Một tiến trình khác (có thể là lần chạy thử bằng tay) đang giữ cổng; `sudo ss -ltnp \| grep 18080` |
| `Main process exited, code=killed, status=9/KILL` | Vượt `MemoryMax`; tăng `MemoryMax` hoặc giảm `-Xmx` |
| `Start request repeated too quickly` | Lỗi lặp lại liên tục; xem các dòng log phía trên để tìm lỗi gốc, sửa xong chạy `sudo systemctl reset-failed personal-toolbox-backend` rồi `start` |

Chỉ chạy **một** instance backend: Telegram polling và lịch gửi nhắc giả định một máy chủ.
Đừng để lần chạy thử bằng tay ở bước 1 còn chạy song song với dịch vụ.

### 6.2. Site nginx riêng

`/etc/nginx/sites-available/personal-toolbox`:

```nginx
server {
    listen 127.0.0.1:18081;
    server_name _;

    root /srv/personal-toolbox/www;
    index index.html;

    location /api/ {
        proxy_pass http://127.0.0.1:18080;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto https;
        client_max_body_size 20m;
    }

    # Deep link (/tools/...) quay về index.html
    location / {
        try_files $uri $uri/ /index.html;
    }

    # index.html và service worker không cache để bản mới có hiệu lực ngay
    location = /index.html  { add_header Cache-Control "no-cache"; }
    location = /push-sw.js  { add_header Cache-Control "no-cache"; }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/personal-toolbox /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
curl -I http://127.0.0.1:18081/tools/svg-library    # 200, trả index.html
```

Site này chỉ nghe `127.0.0.1:18081` nên không đụng tới `listen 80/443` hay `server_name`
của project kia. Nếu máy ảo không có nginx mà project kia dùng Caddy/Apache, có thể làm
tương tự với server đó; điều kiện là cùng origin và có fallback về `index.html`.

## 7. Cloudflare Tunnel riêng

### 7.1. Tạo tunnel

1. Cloudflare Zero Trust → **Networks → Tunnels → Create a tunnel** → loại **Cloudflared**,
   đặt tên `personal-toolbox`.
2. Ở bước cài đặt, **chỉ sao chép token** (chuỗi sau `--token`); không chạy lệnh
   `cloudflared service install` vì lệnh đó tạo dịch vụ chung tên `cloudflared` và có thể
   ghi đè dịch vụ của project kia.
3. **Public Hostname**: subdomain ví dụ `toolbox.<domain-của-bạn>`, Service
   `HTTP` → `127.0.0.1:18081`. Hostname phải khác hostname của project kia.

### 7.2. Dịch vụ cloudflared riêng

Lưu token:

```bash
echo 'TUNNEL_TOKEN=<token-của-tunnel>' | sudo tee /etc/personal-toolbox/tunnel.env >/dev/null
sudo chown root:toolbox /etc/personal-toolbox/tunnel.env
sudo chmod 640 /etc/personal-toolbox/tunnel.env
```

`/etc/systemd/system/cloudflared-toolbox.service`:

```ini
[Unit]
Description=Cloudflare Tunnel for Personal Toolbox
After=network-online.target
Wants=network-online.target

[Service]
User=toolbox
EnvironmentFile=/etc/personal-toolbox/tunnel.env
ExecStart=/usr/bin/cloudflared --no-autoupdate tunnel run
Restart=on-failure
NoNewPrivileges=true

[Install]
WantedBy=multi-user.target
```

`cloudflared tunnel run` đọc token từ biến `TUNNEL_TOKEN`, nên token không lộ trong danh
sách tiến trình. Kiểm tra đường dẫn binary bằng `which cloudflared`.

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now cloudflared-toolbox
journalctl -u cloudflared-toolbox -f     # chờ "Registered tunnel connection"
```

Mở `https://toolbox.<domain-của-bạn>`, đăng ký tài khoản, tải lại một deep link như
`/tools/notes` để kiểm tra fallback.

Lưu ý:

- Push Firebase cần HTTPS; Cloudflare cung cấp sẵn. Mỗi hostname là một origin riêng, nên
  dữ liệu IndexedDB (thư viện SVG) và đăng ký push trên `localhost` không theo sang hostname
  công khai.
- Muốn chỉ mình bạn truy cập, thêm một Cloudflare Access application cho hostname này;
  không cần sửa mã.
- Tunnel của project kia vẫn chạy dưới dịch vụ của nó; hai tunnel độc lập.

## 8. Cập nhật phiên bản mới

Thứ tự: sao lưu → lấy mã mới → xem thay đổi gì → build (bản cũ vẫn chạy) → thay bản chạy →
kiểm tra. Backend chỉ dừng vài chục giây lúc restart. Các lệnh dưới đây giả sử repo nằm ở
`/srv/personal-toolbox/src`; nếu bạn clone vào thư mục con (ví dụ `src/qtool`) thì thay
đường dẫn cho đúng.

### 8.1. Sao lưu CSDL (user quản trị)

```bash
sudo mkdir -p /var/backups/personal-toolbox
sudo -u postgres pg_dump -Fc personal_toolbox \
  | sudo tee /var/backups/personal-toolbox/db-$(date +%F-%H%M).dump >/dev/null
sudo ls -lh /var/backups/personal-toolbox/            # tệp mới, dung lượng > 0
```

Dùng `| sudo tee` vì phép chuyển hướng `>` chạy bằng user hiện tại, không có quyền ghi vào
`/var/backups`. Bắt buộc sao lưu khi bản mới có migration: Flyway không có thao tác hạ phiên bản.

### 8.2. Lấy mã mới và xem thay đổi (shell của toolbox)

```bash
sudo -u toolbox -s /bin/bash
cd /srv/personal-toolbox/src
git status                        # phải sạch; nếu có tệp bị sửa (ví dụ mvnw), xem mục 8.6
OLD=$(git rev-parse HEAD)
git pull
git log --oneline $OLD..HEAD      # các commit mới
git diff --stat $OLD..HEAD -- backend/ frontend/ docs/
git diff --name-only $OLD..HEAD -- backend/src/main/resources/db/migration/   # migration mới?
git diff $OLD..HEAD -- backend/src/main/resources/application*.yaml           # biến môi trường mới?
```

Dựa vào kết quả:

| Thay đổi | Việc cần làm |
|---|---|
| Chỉ `frontend/` | Làm 8.4, bỏ qua 8.3; không cần restart backend |
| Chỉ `backend/` | Làm 8.3, bỏ qua 8.4 |
| Có tệp mới trong `db/migration/` | Đã sao lưu ở 8.1; Flyway tự áp khi backend khởi động |
| `application*.yaml` có `${BIEN_MOI}` mới | Thêm biến vào `/etc/personal-toolbox/backend.env` (user quản trị) trước khi restart |
| Tài liệu đổi cấu hình nginx/systemd | Sửa tệp tương ứng ở mục 6, rồi `nginx -t`/`daemon-reload` |

### 8.3. Backend: build rồi thay jar

```bash
# vẫn trong shell của toolbox
cd /srv/personal-toolbox/src/backend
sh ./mvnw -B -DskipTests package          # chạy test trên máy dev trước khi push
cp /srv/personal-toolbox/app/app.jar /srv/personal-toolbox/app/app.jar.prev   # giữ bản cũ để quay lại
cp target/personal-toolbox-0.0.1-SNAPSHOT.jar /srv/personal-toolbox/app/app.jar
```

Build lỗi thì dừng ở đây: bản cũ vẫn đang chạy, chưa có gì bị thay.

### 8.4. Frontend: build rồi đồng bộ

```bash
# vẫn trong shell của toolbox
cd /srv/personal-toolbox/src/frontend
. ~/.nvm/nvm.sh
npm ci
npm run build
rsync -a --delete /srv/personal-toolbox/www/ /srv/personal-toolbox/www.prev/  # giữ bản cũ
rsync -a --delete dist/personal-toolbox/browser/ /srv/personal-toolbox/www/
exit                                      # về user quản trị
```

Frontend có hiệu lực ngay sau `rsync`, không cần reload nginx. Người dùng đang mở trang cần
tải lại (F5) để nhận bản mới.

### 8.5. Restart và kiểm tra (user quản trị)

```bash
sudo systemctl restart personal-toolbox-backend           # chỉ khi đã làm 8.3 hoặc sửa backend.env
journalctl -u personal-toolbox-backend -f                  # chờ "Started ToolboxApplication", Ctrl+C
curl -i http://127.0.0.1:18080/api/auth/me                 # 401 JSON: backend chạy
curl -I http://127.0.0.1:18081/tools/svg-library           # 200: nginx + frontend
curl -i http://127.0.0.1:18081/api/auth/me                 # 401 JSON: nginx → backend
```

Cuối cùng mở hostname công khai, đăng nhập và thử một chức năng vừa thay đổi.

### 8.6. Quay lại bản cũ khi lỗi

Backend (trong shell `toolbox`, sau đó restart bằng user quản trị):

```bash
cp /srv/personal-toolbox/app/app.jar.prev /srv/personal-toolbox/app/app.jar
```

```bash
sudo systemctl restart personal-toolbox-backend
```

Nếu bản mới **đã áp migration**, jar cũ có thể không khởi động được (Hibernate `validate` báo
lệch schema). Khi đó khôi phục CSDL từ bản sao lưu ở 8.1 trước khi chạy jar cũ:

```bash
sudo systemctl stop personal-toolbox-backend
sudo -u postgres pg_restore --clean --if-exists -d personal_toolbox \
  /var/backups/personal-toolbox/db-<ngày-giờ>.dump
sudo systemctl start personal-toolbox-backend
```

Dữ liệu người dùng tạo sau lúc sao lưu sẽ mất.

Frontend (trong shell `toolbox`):

```bash
rsync -a --delete /srv/personal-toolbox/www.prev/ /srv/personal-toolbox/www/
```

Mã nguồn: `git checkout <commit-cũ>` để build lại bản cũ, `git checkout main` khi đã sửa xong.

### 8.7. Sự cố khi cập nhật

| Hiện tượng | Cách xử lý |
|---|---|
| `git pull` báo `Your local changes would be overwritten` | Xem `git status`. Tệp bị sửa tạm trên máy ảo (ví dụ `mvnw` sau khi chạy `sed`) thì bỏ bằng `git checkout -- <tệp>` rồi pull lại |
| `git pull` hỏi mật khẩu/không có quyền | Repo private: dùng deploy key (SSH) chỉ đọc cho user `toolbox`, không dùng tài khoản cá nhân |
| `npm ci` lỗi hoặc bị kill | Máy ảo thiếu RAM khi build Angular; tạm dừng bớt dịch vụ, hoặc build trên máy dev rồi `scp` thư mục `dist/personal-toolbox/browser/` lên |
| Backend mới không khởi động, log `Schema-validation` / `Migration ... failed` | Migration lỗi giữa chừng: quay lại theo 8.6 (khôi phục CSDL + jar cũ), báo lỗi kèm log |
| Trang vẫn hiện bản cũ | Tải lại cứng (Ctrl+F5); kiểm tra `rsync` đã chạy và Cloudflare không cache `index.html` |

Dọn bản sao lưu cũ định kỳ: `sudo find /var/backups/personal-toolbox -name '*.dump' -mtime +30 -delete`.

## 9. Xử lý sự cố

| Triệu chứng | Kiểm tra |
|---|---|
| Backend không khởi động | `journalctl -u personal-toolbox-backend`; thường do sai `DB_PASSWORD`/`DB_URL` hoặc cổng 18080 đã bị chiếm (`sudo ss -ltnp`) |
| Trang mở được nhưng đăng nhập không giữ phiên | `COOKIE_SECURE=true` nhưng đang truy cập bằng `http://` trực tiếp; luôn truy cập qua hostname HTTPS |
| Lỗi 403 khi lưu dữ liệu | Cookie `XSRF-TOKEN` bị chặn; kiểm tra frontend và `/api` cùng hostname, không gọi API qua domain khác |
| 404 khi tải lại `/tools/...` | Thiếu `try_files ... /index.html` trong site nginx |
| Tunnel báo 502 | nginx không nghe `127.0.0.1:18081`, hoặc Service trong Public Hostname sai cổng |
| Telegram không nhận lệnh `/start` | Một backend khác (máy dev) đang dùng cùng bot token |
| Project kia ngừng chạy sau khi cài | Xem lại `sudo nginx -t`, và chắc chắn không chạy `cloudflared service install` hay sửa unit/site của project kia |
