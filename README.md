# Our Grand Line V15 — Thiệp bí mật

## Nâng cấp từ app đang chạy (V13 hoặc V14)

- Chỉ phiên đăng nhập xác thực của `quangminh.lkc@gmail.com` được quản lý thiệp, tại Cài đặt > Thiệp bí mật. Tài khoản còn lại trong AUTH_USERS là người nhận.
- Thiệp hẹn theo ngày giờ Việt Nam, gửi ngay hoặc lặp hằng tháng (ngày cuối tháng nếu tháng ngắn hơn). Cho phép soạn, xem trước, sửa thiệp chưa đến giờ, xóa và xem xác nhận đã đọc.
- Khi người nhận đang mở app, kiểm tra thiệp mỗi 60 giây; khi mở lại app hoặc quay lại tab sẽ kiểm tra. Thiệp chưa đọc mở dưới dạng popup; Để sau sẽ giữ thiệp trong Hộp thư. Đã đọc gửi xác nhận cho người gửi. Thiệp lặp chỉ hiển thị lần gần nhất đã đến giờ, không dồn từng tháng đã bỏ lỡ.
- Ba mẫu thiệp, GIF phong bì và trái tim động. Nếu thiết bị tắt hiệu ứng hoặc bật giảm chuyển động, dùng ảnh tĩnh.
- Không gửi push khi app đóng, không gửi email. Không tự suy luận chu kỳ sức khỏe; chọn ngày nhắc chăm sóc thủ công.
- Dữ liệu thiệp không nằm trong nhật ký đồng bộ, bản sao JSON nhật ký, hay localStorage. Nên giữ repo private. Thiệp đã gửi không sửa được; có thể xóa khỏi hộp thư.
- Cần áp dụng migration **0002_letters.sql** trên D1 hiện có. Chỉ tạo bảng và index riêng, không xóa hoặc sửa bảng cũ. Giữ nguyên AUTH_USERS và các secrets GitHub. Không chạy auth:setup.

### Cập nhật an toàn

1. Sao lưu nhật ký/D1. Tạm bật `ENABLE_AUTO_DEPLOY=false` tại GitHub Settings > Secrets and variables > Actions > Variables.
2. Giải nén ZIP và terminal vào repository `our-grand-line` đang dùng. Không xóa thư mục repo, không dùng `--delete`.

```bash
rsync -av --exclude='.git' "$HOME/Downloads/Our-Grand-Line-V15/" ./
npm test
git status
```

Đổi đường dẫn nếu bạn giải nén nơi khác. Nếu Git hiện file `dist/` hoặc `wrangler.jsonc` có dấu đỏ, đó là file build/cấu hình local, không phải database D1. Nội dung migration gốc phải còn trong `drizzle/`. `npm test` tạo lại dist; workflow tạo lại wrangler.jsonc từ secret D1_DATABASE_ID. Nếu đã mất cấu hình local và muốn chạy Wrangler trên Mac, chạy `npm run configure` với ID database hiện có, không tạo database mới.

Các file sinh tự động đã được ignore. Nếu chúng đã từng được track, có thể loại khỏi index bằng lệnh dưới (không xóa file trên Mac):

```bash
git rm -r --cached --ignore-unmatch dist
git rm --cached --ignore-unmatch wrangler.jsonc
git add .
git diff --cached --stat
git commit -m "Release V15: scheduled private love cards"
git push origin main
```

3. GitHub Actions > Deploy Cloudflare > Run workflow > main > **tick apply_migrations** > Run workflow. Chờ xanh rồi kiểm tra app bằng hai tài khoản.
4. Bật lại tự deploy sau khi xác nhận hoạt động. Deploy các bản chỉ đổi giao diện tiếp theo không cần tick migration.

---

# Our Grand Line V14 — Hải trình của hai đứa

## Nâng cấp từ V13 đã chạy thành công

- Logo cố định: la bàn + mỏ neo trái tim, icon PNG 180/192/512, manifest và Apple Touch Icon.
- Avatar minh họa Khuê Nhã riêng tư, không dùng ảnh gốc. Chỉ tải được khi đăng nhập Worker; **repo phải private**.
- Cài đặt chia 4 mục: Giao diện, Checklist chăm sóc, Nhắc nhở, Riêng tư.
- 4 nền + chế độ luân phiên mỗi ngày; mức nền dịu/rõ, chuyển động và avatar được lưu trên thiết bị.
- Checklist từng giai đoạn có thể thêm/sửa/xóa/sắp xếp, được đồng bộ cùng nhật ký nếu đã bật đồng bộ. Không xóa lịch sử đã hoàn thành.
- Giữ nguyên Worker, D1, AUTH_USERS, email, mật khẩu, phiên đăng nhập và cấu trúc dữ liệu V13.
- Không có migration SQL mới. Không chạy auth:setup hoặc tạo DB/Worker mới. Không cần thay secrets.
- Không cache nhật ký offline. Trên iPhone mở URL bằng Safari > Chia sẻ > Thêm vào MH chính; nếu icon cũ vẫn hiện, xóa shortcut rồi thêm lại.

### Lệnh cập nhật (Terminal đang ở repository our-grand-line)

Giải nén ZIP. Sao lưu nhật ký bằng Cài đặt > Riêng tư > Sao lưu nhật ký. Giữ repo ở chế độ Private.

```bash
rsync -av --exclude='.git' "/đường/dẫn/Our-Grand-Line-V14/" ./
npm test
git status
git add .
git diff --cached --stat
git commit -m "Release V14: custom voyage UI and care checklist"
git push origin main
```

Không commit .env, .dev.vars, wrangler.jsonc, JSON sao lưu, token hay mật khẩu. Nếu ENABLE_AUTO_DEPLOY=true, GitHub tự deploy; nếu false, Actions > Deploy Cloudflare > Run workflow từ main, **bỏ tick apply_migrations**. Chờ CI và deploy xanh rồi mở URL Worker hiện tại. Dùng Cmd+Shift+R nếu vẫn thấy giao diện cũ.

Nếu V13 chưa cài đặt đăng nhập/migration, đọc phần cài đặt mới bên dưới trước khi deploy.

---

# Cài đặt mới (hướng dẫn V13, vẫn áp dụng cho V14 nếu chưa có AUTH_USERS) 

Ứng dụng riêng của Minh Quang và Khuê Nhã. Cloudflare Worker `our-grand-line`, D1 `grand-line-db`, GitHub Actions. Giữ nguyên dữ liệu V12 và owner `grand-line-private`. Không cần Cloudflare Zero Trust, Access OTP, VPS hay domain trả phí.

## Trang login

Phong cách hải trình, dùng artwork sẵn có của dự án. Hai tài khoản riêng, nhập email + mật khẩu của ứng dụng (KHÔNG phải mật khẩu Gmail), không đăng ký công khai. Ghi nhớ 30 ngày hoặc phiên trình duyệt tối đa 12 giờ. Đăng xuất thu hồi phiên trên máy chủ. Bảo vệ cả API và trang nhật ký. Hệ thống lưu tên người sửa cuối cùng trong metadata; chưa có lịch sử audit từng mục.

## Triển khai V13 trên repository và Worker đang chạy

### 0. Chuẩn bị
- Node.js 24, terminal Mac, đã có repo GitHub private và Cloudflare account.
- Giữ nguyên 3 GitHub Actions secrets hiện có: CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID, D1_DATABASE_ID. Không cần gửi token, OTP hay mật khẩu cho người khác. Nếu token từng xuất hiện trong ảnh, thu hồi và thay bằng token mới.
- D1 hiện có phải là grand-line-db. Không tạo D1 hay Worker mới.
- GitHub > Settings > Secrets and variables > Actions > Variables: tạm đổi ENABLE_AUTO_DEPLOY thành false.
- Vì đây là dữ liệu sức khỏe riêng tư, sao lưu D1 và bản JSON nhật ký trên thiết bị cũ nếu có, trước khi chuyển.
- Nếu đã bật Access thì giữ nguyên cho tới khi V13 đã deploy và kiểm tra được lớp xác thực mới. Nếu chỉ đang tạo Access Application chưa lưu, không cần hoàn thành.

### 1. Cập nhật source
Giải nén ZIP, mở thư mục Our-Grand-Line-V13. Sao chép toàn bộ nội dung vào thư mục repo our-grand-line đang có, kể cả .github và .gitignore (giữ nguyên .git). Trên Mac có thể dùng rsync với đường dẫn đúng, KHÔNG dùng --delete.

Ví dụ từ terminal trong repo đang có:
```bash
rsync -av --exclude='.git' "/đường/dẫn/Our-Grand-Line-V13/" ./
npm test
```
Kiểm tra git status; không commit .env, .dev.vars, wrangler.jsonc, file backup hoặc mật khẩu.

### 2. Khai báo hai tài khoản (làm một lần)
Từ repo vừa cập nhật trên Mac:
```bash
npm run cf:login
npm run configure
npm run auth:setup
```
- configure hỏi UUID D1 hiện có; lấy từ Cloudflare > Storage & databases > D1 > grand-line-db.
- auth:setup hỏi email thật của Minh Quang và Khuê Nhã, sau đó xác nhận YES.
- Script tạo hai mật khẩu ngẫu nhiên mạnh (32 ký tự base64url), tính salted SHA-256 hash trên Mac và gửi CHỈ hash tới Worker secret AUTH_USERS. Mật khẩu được in một lần trên terminal sau khi Wrangler xác nhận thành công. Lưu ngay vào password manager. Không đưa vào GitHub hay gửi ảnh.
- Đừng dùng mật khẩu Gmail. Không sửa thủ công secret để đặt mật khẩu ngắn/đoán được. Thiết kế dựa trên mật khẩu ngẫu nhiên entropy cao để phù hợp CPU Workers Free; không phù hợp cho mật khẩu tùy ý yếu. Chạy lại auth:setup sẽ cấp lại cả hai mật khẩu, vô hiệu phiên cũ.
- Wrangler secret put tạo phiên bản deployment của Worker đang tồn tại; không cập nhật source code V12 ở bước này. V12 vẫn hoạt động theo access cũ. Khi V13 lên, không có secret hợp lệ thì API đóng truy cập.

### 3. Push GitHub
```bash
git status
git add .
git diff --cached --stat
git commit -m "Release V13: email password login"
git push origin main
```
Đợi CI xanh. Nếu automatic deploy vẫn bị tắt, bước deploy push sẽ skip (đúng).

### 4. Deploy lần đầu V13
Vào GitHub > Actions > Deploy Cloudflare > Run workflow > main.
Tick **Áp dụng migration D1 đã được duyệt** vì V13 thêm 0001_auth.sql (2 bảng session/rate limit). Migration này không xóa hoặc sửa bảng nhật ký V12. Workflow sẽ kiểm tra đủ migrations trước deploy.
Chờ xanh. Với deploy sau chỉ sửa giao diện, bỏ tick. Sau khi kiểm tra thành công có thể bật ENABLE_AUTO_DEPLOY=true lại.
Nếu không dùng GitHub Actions: `npm run db:status`, kiểm tra SQL, `npm run db:migrate`, rồi `npm run deploy`. Không deploy đồng thời hai cách.

### 5. Bỏ Cloudflare Access sau khi V13 đã deploy
- Nếu Access chưa được bật, bỏ qua bước này.
- Nếu Access đã được tạo: Cloudflare Workers & Pages > our-grand-line > Security kiểm tra cơ chế Access; trong Zero Trust > Access controls > Applications, bỏ riêng ứng dụng bảo vệ Worker our-grand-line. Không đụng các app/policy khác. Nếu bật Access ở cấp account, lưu ý phạm vi trước khi thay đổi; không tắt toàn bộ tài khoản nếu có Worker khác.
- Chỉ bỏ lớp chắn cũ sau khi đã cấu hình AUTH_USERS và deployment V13 thành công. Mở cửa sổ ẩn danh vào URL dưới. V13 phải hiện login, không được mở nhật ký trực tiếp.
- Nếu gặp lỗi, bật lại Access khi có thể; không nhập dữ liệu riêng tư cho đến khi thử bảo vệ API thành công.

### 6. Kiểm tra
URL: https://our-grand-line.our-knqm.workers.dev
- Mở cửa sổ ẩn danh. Login hiển thị. /api/diary chưa đăng nhập trả 401, /app.js trả 401.
- Email sai hoặc password sai bị từ chối. Email/password đúng của từng người dùng được. Đăng xuất rồi gọi lại API phải trả 401. Có 8 lượt thử mỗi IP mỗi 15 phút; sau đó bị giới hạn. Trong thử nghiệm không nhập sai quá nhiều.
- Dữ liệu từ V12 giữ nguyên. Trong app, mục Riêng tư > Lưu nhật ký trên tài khoản: bật khi Khuê Nhã đồng ý. Thiết bị thứ hai nếu đã có bản trên server: dùng Xem bản đã lưu, xác nhận tải và giữ bản cục bộ dự phòng. Không ghi đè bản cũ bừa bãi. Khi đồng bộ đã bật, app kiểm tra lại khi mở/trở lại tab và ghi có kiểm soát phiên bản.
- Không xóa localStorage tự động khi đăng xuất để tránh mất ghi chú chưa đồng bộ. Không sử dụng máy công cộng; muốn xóa bản trên máy thì tải bản sao trước rồi xóa dữ liệu trang web qua trình duyệt. Hai account đều được toàn quyền đọc/sửa cùng một nhật ký.
- HTTPS lỗi ngay sau đổi subdomain: đợi certificate; đừng hạ HTTPS.
- Nếu chưa chạy auth:setup hoặc migration, login không hoạt động (fail closed).

## Phát triển
`npm test`: build + kiểm tra bằng Node 24/SQLite thực trong bộ nhớ, không đụng production. Kiểm tra dữ liệu cũ, xung đột phiên bản, session, hết hạn, CSRF, giới hạn đăng nhập, quyền truy cập API, asset riêng tư. `npm run dev`: preview UI local tại http://127.0.0.1:4173/login.html; backend preview tắt. Không dùng dev server để lưu dữ liệu riêng tư thật.
Chưa xác nhận trên account Cloudflare thật; cần kiểm tra smoke test sau deploy. Cloudflare Free có giới hạn; không tự nâng gói.
