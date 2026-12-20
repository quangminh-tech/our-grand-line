# Our Grand Line V12 — GitHub + Cloudflare Free

Bản nâng cấp quy trình triển khai từ V11. Giữ giao diện, chức năng, cơ chế đồng bộ và dữ liệu hiện có. Không tạo Worker hay database mới nếu đã triển khai V11.

## 1. Chuẩn bị repository Private

Giải nén vào **thư mục mới**. Giữ bản V11 và tải bản sao nhật ký từ ứng dụng trước khi cập nhật. Không sao chép file cấu hình V11 vào thư mục Git.

Tạo repository **Private**, tên `our-grand-line` tại https://github.com/new (không chọn tạo README, .gitignore hoặc license).

Mở Terminal tại thư mục mới trên Mac, chạy:

```bash
node -v
npm test
git init -b main
git add .
git status
git commit -m "Release V12: GitHub deployment and database safeguards"
git remote add origin https://github.com/TEN_GITHUB_CUA_BAN/our-grand-line.git
git push -u origin main
```

Thay TEN_GITHUB_CUA_BAN bằng username thực tế. Nếu Git yêu cầu danh tính commit, đặt `git config user.name` và `git config user.email` (có thể dùng noreply của GitHub). Nếu đã có repository, không force-push: clone repository cũ, tạo branch, chép source đã review và merge.

**Không push** file cấu hình sinh ra `wrangler.jsonc`, token, email thật, nhật ký JSON, database, bản sao lưu hoặc thư mục dist. Các bản sao lưu nên để ngoài repository. Trước mỗi commit xem `git status` và `git diff --cached`.

## 2. Cloudflare đang có

- Worker: `our-grand-line`, tên miền workers.dev cũ giữ nguyên.
- D1: `grand-line-db`, binding `DB`.
- V11 và V12 sử dụng cùng namespace nhật ký, schema và migration.
- ALLOWED_EMAILS đã cấu hình trên Worker. V12 không đưa email vào Git; `keep_vars` giữ lại biến hiện có trên Cloudflare.
- Cloudflare Access cần được bật cho **All traffic**, chỉ cho phép đúng hai email. Nếu thiếu Access hoặc allowlist, backend từ chối truy cập.
- Không tạo D1 mới, không xóa D1, không sửa migration đã áp dụng.

## 3. GitHub Actions tự động

Tạo Cloudflare API token tại My Profile → API Tokens. Cấp quyền Workers Scripts Edit (hoặc quyền Editor cho Worker hiện tại), D1 Edit, giới hạn phạm vi tài khoản chứa Worker và database. Nếu UI có tên quyền khác, đọc mô tả quyền và tài liệu chính thức. Không dùng Global API Key. Không cấp quyền quản trị Access hoặc quyền chỉnh DNS không cần thiết.

GitHub repo → Settings → Secrets and variables → Actions → Secrets → New repository secret. Tạo:

| Secret | Giá trị |
|---|---|
| CLOUDFLARE_API_TOKEN | API token vừa tạo |
| CLOUDFLARE_ACCOUNT_ID | Account ID tại Workers & Pages |
| D1_DATABASE_ID | UUID của grand-line-db (D1 Overview) |

Không gửi token qua chat, không paste vào file source. Tài liệu: https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets

Vào Actions → Deploy Cloudflare → Run workflow → branch main. Để `apply_migrations` = false khi cập nhật V11 đã có migration. Workflow build, test, kiểm tra migration, deploy. Nếu báo thiếu migration, xem hướng dẫn DB dưới đây.

Khi lần deploy thủ công thành công và đã kiểm tra Access/DB, vào Settings → Secrets and variables → Actions → Variables → New repository variable: tên `ENABLE_AUTO_DEPLOY`, giá trị `true`.

Từ đó, push main tự động deploy. Pull request chạy CI, không được cấp token triển khai. Nếu không muốn tự deploy, xóa hoặc sửa variable thành false. Không đồng thời kích hoạt Cloudflare Git integration vì sẽ tạo hai pipeline deploy.

## 4. Quy trình làm việc hằng ngày

```bash
git pull --ff-only
git switch -c feature/ten-tinh-nang
npm run dev
npm test
git add .
git diff --cached
git commit -m "feat: mo ta thay doi"
git push -u origin feature/ten-tinh-nang
```

Tạo Pull Request vào main, xem CI pass rồi merge. Nếu ENABLE_AUTO_DEPLOY=true, Actions triển khai lên cùng Worker. Preview local mặc định http://127.0.0.1:4173, chỉ giao diện, không kết nối D1 production.

## 5. Cập nhật database

Chỉ dùng forward migration, thêm file SQL mới có số tăng dần trong drizzle/. Giữ nguyên file 0000. Kiểm thử schema từ đầu bằng npm test. Trước khi áp dụng lên DB thật, tải bản sao nhật ký riêng tư và review SQL, ưu tiên thay đổi tương thích ngược.

Chạy Deploy Cloudflare thủ công với apply_migrations=true chỉ khi đã duyệt migration. Workflow mặc định chỉ đọc migration metadata; nếu có file chưa áp dụng, chặn deploy. Không dùng reset/drop hoặc migration phá dữ liệu. Việc quay lại bản Worker cũ không tự quay lại schema; kiểm tra tương thích trước khi rollback.

## 6. Deploy thủ công từ Mac (không cần GitHub Actions)

```bash
npm run configure
npm run cf:login
npm run db:status
npm run deploy
```

Nhập UUID database hiện tại khi configure hỏi. File wrangler.jsonc được sinh cục bộ và gitignore. Nếu môi trường không có terminal tương tác, dùng biến D1_DATABASE_ID rồi chạy npm run configure -- --ci. Chỉ chạy npm run db:migrate khi đã review và cần áp dụng migration.

## 7. Kiểm tra sau cập nhật

1. Dùng cửa sổ riêng tư chưa đăng nhập: không vào được app/API.
2. Đăng nhập bằng email được phép. Kiểm tra dữ liệu cũ, không tạo bản mặc định chồng lên dữ liệu.
3. Thiết bị thứ hai: nếu đã có nhật ký trên D1, chọn tải bản đã lưu sau khi đồng ý chia sẻ. Không bật tạo nhật ký rỗng đè lên bản cũ.
4. Thử thay đổi không nhạy cảm rồi mở lại trên thiết bị kia. Kiểm tra xung đột bảo toàn bản cục bộ.
5. Nếu lỗi: xem GitHub Actions và Cloudflare Workers → Deployments. Rollback chỉ khi schema còn tương thích.

V12 chưa bổ sung Web Push nền, chưa thay đổi UX hoặc mô hình đồng bộ snapshot hiện có. Giới hạn 650 bản ghi/lần đồng bộ và 1 MB payload vẫn giữ. Không ghi thông tin sức khỏe khi chưa có sự đồng ý.

## 8. Chi phí và phiên bản

Workers Free + D1 Free + Access Free + GitHub Private; trong hạn mức miễn phí. GitHub Actions sử dụng quota của tài khoản, nên không tăng plan khi chưa cần. Node 24, Wrangler dòng 4 (npx tải bản 4 phù hợp, không khóa toàn bộ cây dependency). Không cần VPS, domain trả phí hay AI API.

Tài liệu Cloudflare:
- https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/
- https://developers.cloudflare.com/workers/wrangler/configuration/
- https://developers.cloudflare.com/d1/reference/migrations/
- https://developers.cloudflare.com/workers/configuration/cloudflare-access/
