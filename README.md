# Our Grand Line V28 — Cam kết góp & tiền thực tế

- Khi nhập khoản góp chọn Đã góp hoặc Cam kết góp. Ngày tương lai luôn thành cam kết.
- Sổ quỹ, biểu đồ sáu tháng, hình heo, đóng góp từng người, số dư khả dụng, tiến độ mục tiêu chỉ tính khoản thực tế. Thanh tiến độ màu vàng thể hiện dự kiến khi cộng cam kết, xanh là thực tế.
- Khi đến hoặc quá ngày hẹn, chuông trong app có nhắc cho cả hai. Không tự ghi tiền, không gửi push riêng. Nút Đã góp tiền cho phép xác nhận trước/đúng/sau lịch; ngày thực tế không được tương lai. Xác nhận chuyển bản ghi cũ cùng ID, lưu ngày cam kết gốc. Hai tài khoản dùng chung D1. Đây là sổ ghi chép tự xác nhận, không kết nối ngân hàng.
- Tương thích dữ liệu: khoản góp chưa có trạng thái và ngày sau 21/12/2026 (hoặc ngày snapshot cũ hơn) được coi là cam kết; dữ liệu ngày trước/đúng mốc coi là đã góp, không thể biết lịch sử cam kết chưa được lưu. Khoản phân bổ cũ chưa đủ tiền được giữ nhưng không tính thực tế cho đến khi đủ tiền. Hãy rà soát các bản ghi cũ. Không xóa, không tạo DB, không migration.
- Quy trình Nhã duyệt rút vẫn giữ nguyên, Worker chỉ cho rút tiền thực tế đủ số dư. Không cho sửa làm âm số dư thực tế. Xuất CSV có trạng thái và ngày hẹn gốc.
- Cập nhật chép đè source V27, giữ wrangler.jsonc và secrets, npm test, push/deploy như cũ. Hai thiết bị tải lại phiên bản V28 sau deploy. Không chạy lại auth:setup. Chưa deploy production.

---

# Our Grand Line V27 — Rút heo & trái tim yêu thương

- Rút heo tạo yêu cầu có nguồn tiền, số tiền và lý do. Chỉ tài khoản Nhã duyệt hoặc từ chối; người gửi có thể hủy yêu cầu chờ.
- Khi duyệt, Worker kiểm tra số dư và ghi khoản chi cùng phiên bản D1. Không ghi chi qua API nhật ký; khoản rút đã ghi không sửa/xóa trực tiếp.
- Khoản góp tương lai không được rút trước. Đây là sổ quỹ, không kết nối ngân hàng. Cả hai thấy yêu cầu và kết quả; chuông thông báo trong app sau khi tải dữ liệu mới (không gửi push riêng cho rút heo).
- Chăm sóc mỗi ngày: thêm/sửa/xóa theo ngày, trái tim hoàn thành không gạch chữ, lịch sử theo ngày, không tự lặp. Bản ghi cũ giữ nội dung và ngày hoàn thành cuối cùng nếu có; nếu thiếu ngày dùng ngày snapshot (hoặc ngày mở bản cũ). Không thể tái tạo lịch sử không được lưu trước đây.
- Không migration mới; giữ config và secrets. Quyền duyệt dựa trên tài khoản đăng nhập, không xác thực danh tính ngoài app; quyền reset mật khẩu quản trị vẫn tồn tại.

---

# Our Grand Line V26 — Dashboard layout hotfix

- Lịch sắp tới: mỗi sự kiện dùng toàn bộ bề rộng thẻ; nút tự xuống dòng ở màn hình hẹp, không ép chữ thành cột.
- Bỏ CSS xung đột; các thẻ dashboard không bị kéo giãn theo thẻ khác. Thêm trạng thái rỗng cho việc chăm sóc.
- Giữ nguyên D1, tài khoản, migrations và CRUD V25. Không chạy lại auth:setup.

---

# Our Grand Line V25 — Quản lý chỉnh sửa và xóa bản ghi

- Sức khỏe → Chu kỳ → Việc em cần: sửa nội dung ngay trên từng dòng, giữ ID, ngày và trạng thái hoàn thành. Thêm/xóa như cũ.
- Thêm sửa/xóa trong lịch sử chăm sóc, nhật ký cảm nhận, nhật ký ăn uống, nhật ký dùng thuốc, phân bổ quỹ; thêm thao tác quản lý giao dịch liên quan và lịch lặp ở view lịch.
- Xóa có xác nhận; giữ nguyên ID và liên kết khi sửa. Bản ghi đang được tham chiếu hoặc xóa gây âm quỹ sẽ bị chặn. Thiệp đã đến giờ gửi giữ nội dung lịch sử, có thể xóa; thiệp đang hẹn có thể sửa. Lịch phát sinh tự động sửa ở nguồn.
- Bỏ nút D1 trên header của cả hai tài khoản; trạng thái lưu vẫn có trong Cài đặt.
- Giữ nguyên D1-first V24 và migrations; chép đè source, deploy bình thường; không cần reset DB hoặc mật khẩu.
- Kiểm thử bằng npm test: Worker/SQLite và 22 client/config tests, chưa thử trên production/iPhone thực tế.

---

# Our Grand Line V24 — D1-first, không polling nhật ký

- Giữ nguyên Worker và D1, không có migration mới so với V23.
- Mở app sau đăng nhập: GET D1 một lần, hiển thị nhật ký chung; không cần bật/tắt đồng bộ. Cả hai tài khoản cùng dùng bản D1.
- Nếu thiết bị trước đây lưu dữ liệu chưa gửi, giữ bản dự phòng cục bộ trước khi mở bản D1; tải bản dự phòng trong Cài đặt. Không xoá cache trước khi xuất bản sao.
- Thay đổi gửi tự động bằng PUT, debounce 350ms và revision CAS. Nếu mất mạng, giữ bản chờ gửi trên thiết bị; nếu sửa cùng lúc, hợp nhất khi có base và không trùng nội dung, nếu xung đột thì giữ bản chờ đối soát.
- Không polling nhật ký lúc idle. Mở app, quay lại cửa sổ hoặc tương tác sau 30 giây mới kiểm tra; focus/visibility coalesce 5 giây. Kiểm tra bằng revision, chỉ tải cả snapshot nếu có thay đổi. Thiệp sự kiện kiểm tra tối đa mỗi 2 phút khi tab hiện; push giữ nguyên.
- Bỏ nút bật, tạm dừng, tải lại thủ công và khôi phục snapshot trên cả hai tài khoản. Nhã chỉ có trạng thái và xuất bản sao. Quang Minh vẫn quản trị tài khoản/thiệp như cũ.
- Deploy: sao lưu D1 và xuất JSON từ các thiết bị có dữ liệu chưa gửi; chép đè source giữ cấu hình/secrets, npm test, commit/push, chạy Deploy Cloudflare. Nếu đã áp dụng 0006 ở V23 không cần tick apply_migrations. Tải lại cả hai thiết bị. Không chạy auth:setup.
- Đây là CSR + API, không dùng SSR hay DB trực tiếp từ browser; không đồng bộ tức thời khi tab không tương tác. Các thao tác ghi vẫn sử dụng snapshot có revision, không phải API CRUD từng bản ghi. Chưa thử production/iPhone thật.

---

# Our Grand Line V23 — Giao diện ổn định & đồng bộ hai thiết bị

**Nâng cấp từ source GitHub người dùng cung cấp (có danh mục Quán hai đứa muốn lưu).**

1. Sao lưu nhật ký JSON trên cả điện thoại và web nếu có thay đổi chưa đồng bộ, và sao lưu D1.
2. Giải nén, chép đè source vào repo (không dùng --delete, giữ wrangler.jsonc, secrets).
3. Chạy npm test; commit, push. GitHub Actions > Deploy Cloudflare > Run workflow > main, **tick apply_migrations** một lần: migration 0006_appearance chỉ tạo bảng riêng cho giao diện. Không chạy auth:setup/push:setup. Các migration 0000–0005 giữ nguyên.
4. Tải lại website. Giao diện được lưu riêng theo tài khoản; nếu offline vẫn lưu thiết bị và thử đồng bộ khi nối lại.
5. Nhật ký dùng chung D1 giữa hai tài khoản, kiểm tra bản mới mỗi 20 giây khi app đang mở, và khi quay lại trang. Thiết bị mới chưa có dữ liệu tự mở nhật ký chung sau đăng nhập nếu D1 có sẵn. Thiết bị đã có bản cục bộ, chưa bật đồng bộ: Cài đặt > Riêng tư > Bật đồng bộ D1. Sao lưu trước và chọn mở bản D1; bản cục bộ được giữ làm dự phòng, không tự gộp nội dung xung đột. Nếu điện thoại có dữ liệu chưa gửi lên D1, xuất JSON trước, không xóa cache hoặc ghi đè bằng bản D1.
6. Trạng thái trên header: Chưa đồng bộ / Chờ lưu / Đang đồng bộ / D1 / Xung đột. Không âm thầm ghi đè dữ liệu của thiết bị khác; nếu xung đột, xuất cả hai bản và đối soát. Giao diện và sidebar không làm thay đổi nhật ký.

V23: độ rõ 3 nút, 8 lựa chọn nền (gồm Theo ngày), Bonney ở mục ăn uống, Jinbe ở mục kế hoạch, chọn avatar, drawer mobile hỗ trợ đóng nút/ngoài/Escape. Đồng bộ giao diện riêng qua API được xác thực. Kiểm thử Worker/D1 giả lập SQLite và JS mô phỏng; không triển khai trực tiếp production.

---

# Our Grand Line V21 — Đặt lại mật khẩu không cần mật khẩu cũ

## Nâng cấp ngay từ V20

**Đừng đăng xuất Quang Minh trước khi nâng cấp nếu không nhớ mật khẩu hiện tại.** Cập nhật source, giữ nguyên domain, database, secrets và trình duyệt đang đăng nhập.

1. Sao lưu D1, giải nén và chép đè source vào repository (không xóa file cấu hình).
   ```bash
   rsync -av --exclude='.git' "$HOME/Downloads/Our-Grand-Line-V21/" ./
   npm test
   ```
2. Commit và Push origin, chạy GitHub Actions > Deploy Cloudflare trên main.
3. V21 không cần migration mới nếu V20 đang hoạt động. Không chạy auth:setup hay push:setup. Đợi deploy xanh rồi tải lại trang (Cmd+Shift+R).
4. Vào Cài đặt > Quản trị tài khoản > chọn một trong hai tài khoản. Nhập mật khẩu mới (ít nhất 12 ký tự), nhập lại, đánh dấu đã lưu, xác nhận. Không cần biết mật khẩu cũ.
5. Nếu quên cả mật khẩu của chính mình, hãy đặt lại cho Nhã trước nếu cần, rồi tới Quang Minh. Lưu kỹ mật khẩu mới trước khi xác nhận vì app sẽ đăng xuất tài khoản Quang Minh. Chỉ tài khoản bị đặt lại mật khẩu phải đăng nhập lại. Nhã cần được thông báo và nhận mật khẩu riêng qua kênh an toàn; bật lại thông báo điện thoại nếu sử dụng.

## Phân quyền và bảo mật

- Chức năng reset trực tiếp chỉ chấp nhận phiên xác thực Quang Minh hiện còn hiệu lực, kiểm tra origin/CSRF, vé riêng có thời hạn 2 phút gắn với phiên, tài khoản mục tiêu, verifier hiện tại và salt. Ghi có CAS để tránh reset đồng thời và vô hiệu các phiên cũ của đúng tài khoản. Hạn mức reset riêng với các lần thử mật khẩu ở V20.
- Đây là thay đổi chính sách bảo mật có chủ ý: người chiếm được phiên quản trị còn hiệu lực cũng có thể đặt lại mật khẩu. Không phải xác thực thứ hai. Không dùng máy công cộng, khóa máy khi rời đi, đăng xuất khi không sử dụng; OWASP khuyến cáo xác thực lại cho thao tác nhạy cảm. Nếu muốn tăng bảo mật, nên bổ sung cơ chế khôi phục độc lập hoặc MFA trong tương lai. Không có reset công khai, không có mật khẩu mặc định, không xem lại mật khẩu cũ. Nếu phiên đã hết hạn và không nhớ mật khẩu, bản này không giúp lấy lại phiên; cần quy trình khôi phục thông qua quyền Cloudflare.
- Cơ chế lưu verifier, mật khẩu tự chọn, giới hạn ký tự ở UI, D1, hai popup và dữ liệu giữ nguyên như V20. Không rollback xuống V19 hoặc thấp hơn sau khi dùng custom credential. Không commit secret hoặc mật khẩu.
- Đã kiểm thử API + SQLite và UI mô phỏng, bao gồm từ chối tài khoản thành viên, origin khác, ticket gắn với phiên khác/tài khoản khác, replay và reset đồng thời; chưa deploy production hoặc thử trên trình duyệt/iPhone thật.

---

## Tài liệu V20 và trước đó (tham khảo)

# Our Grand Line V20 — Tự nhập mật khẩu

## Nâng cấp

1. Sao lưu D1, giữ nguyên Worker, tên miền, secrets và repository.
2. Giải nén, chép đè source V20 vào repository (không dùng --delete):
   ```bash
   rsync -av --exclude='.git' "$HOME/Downloads/Our-Grand-Line-V20/" ./
   npm test
   ```
3. Commit & Push origin. GitHub Actions > Deploy Cloudflare > Run workflow > main.
4. Nếu đã deploy V18/V19 và migration 0005 đã áp dụng, không cần tick apply_migrations. Nếu từ bản trước V18, cần áp dụng migration còn thiếu. V20 không thêm hoặc sửa migration.
5. Tải lại trang bằng Cmd+Shift+R. Không chạy auth:setup hay push:setup.

## Quản trị tài khoản

Quang Minh > Cài đặt > Quản trị tài khoản > chọn Quang Minh hoặc Khuê Nhã > nhập mật khẩu xác nhận của Quang Minh > tự nhập mật khẩu mới và nhập lại > đánh dấu đã lưu > xác nhận. Có thể bấm Tạo ngẫu nhiên để tạo 32 ký tự, nhưng ô mật khẩu vẫn chỉnh sửa được. Giao diện yêu cầu 12–256 ký tự, nên dùng từ 15 ký tự và không dùng thông tin dễ đoán. Không dùng tài khoản/mật khẩu mẫu trong chat. Không lưu password plaintext vào D1, repo hay localStorage.

Chỉ Quang Minh có quyền quản trị. Mật khẩu của cả hai vẫn dùng như cũ cho đến khi chủ tài khoản chủ động đổi. Chỉ phiên của tài khoản được đổi bị vô hiệu. Khi đặt lại mật khẩu thành viên, thông báo cho Nhã, chuyển mật khẩu riêng qua kênh an toàn, và Nhã có thể bật lại thông báo trên điện thoại sau khi đăng nhập.

## Thiết kế kỹ thuật và lưu ý

- Để không phụ thuộc thời gian CPU băm nặng của Workers Free, phiên bản V20 dùng Web Crypto PBKDF2-SHA256 600.000 vòng trên trình duyệt, salt ngẫu nhiên riêng mỗi lần đặt mật khẩu. Worker dùng HMAC với secret hiện tại trên giá trị đã dẫn xuất, lưu verifier có tiền tố phiên bản vào bảng auth_owner_password có sẵn. Giá trị dẫn xuất là bí mật tương đương mật khẩu, chỉ gửi qua HTTPS, không log hoặc lưu phía trình duyệt. Quy tắc độ dài/xác nhận áp dụng tại giao diện; API nhận giá trị dẫn xuất của quản trị viên đã xác thực, không đọc mật khẩu tự chọn để áp đặt độ dài.
- Endpoint tham số đăng nhập chỉ trả về scheme và salt (không trả verifier). Với tài khoản chưa chuyển định dạng, tiếp tục xác thực như V19; tài khoản không tồn tại nhận salt giả. Endpoint có thể phân biệt định dạng legacy và mới, không dùng như cơ chế giấu sự tồn tại tài khoản. Giữ nguyên giới hạn thử mật khẩu, reauth admin, ticket có thời hạn và CAS.
- Không rollback về V19 hoặc cũ hơn sau khi đổi mật khẩu bằng V20: phiên bản cũ không đọc verifier mới và có thể không đăng nhập được. Không đổi AUTH_USERS. Không xóa bảng lưu credential. Nếu cần sửa lỗi, fix-forward với V20+.
- Kiểm thử Node/SQLite và DOM mô phỏng bao gồm tương thích hai cách lưu password, tự nhập, phân quyền, session, dữ liệu và thiệp. Chưa deploy hoặc xác nhận trực tiếp trên Cloudflare hoặc iPhone.
- Tài liệu các phiên bản cũ ở dưới chỉ để tham khảo; giới hạn chỉ tạo mật khẩu ngẫu nhiên của V19 không còn áp dụng trên giao diện V20.

---

# Our Grand Line V19 — Quản trị hai tài khoản

## Nâng cấp tại repository đang dùng

1. Giữ nguyên D1, Worker, domain và secrets. Sao lưu D1 trước khi nâng cấp.
2. Giải nén và chép đè nội dung V19 vào repo, không xóa file cấu hình local:
   ```bash
   rsync -av --exclude='.git' "$HOME/Downloads/Our-Grand-Line-V19/" ./
   npm test
   ```
3. Commit và Push origin. GitHub Actions > Deploy Cloudflare > Run workflow > main.
4. Nếu V18 đã deploy và migration 0005 đã áp dụng, **không cần tick apply_migrations**. Nếu từ V17 hoặc cũ hơn, tick để áp dụng các migration còn thiếu sau khi xem SQL và sao lưu. V19 không thêm/sửa migration nào.
5. Đợi xanh, tải lại trang. Không chạy lại auth:setup hoặc push:setup. Không tạo DB/Worker mới.

## Cài đặt > Quản trị tài khoản

- Quang Minh đăng nhập và chọn tài khoản của mình hoặc Khuê Nhã. Chỉ tài khoản quản trị được truy cập API quản trị; tài khoản thành viên không được tự đổi mật khẩu theo cấu hình yêu cầu.
- Chọn Đổi mật khẩu hoặc Đặt lại mật khẩu, xác nhận bằng **mật khẩu hiện tại của Quang Minh**, không cần mật khẩu cũ của Nhã.
- Bấm Tạo mật khẩu mới, lưu mật khẩu ngẫu nhiên 32 ký tự trong password manager, đánh dấu đã lưu, rồi xác nhận. Vé tạo mật khẩu hết hạn sau 10 phút. Không hỗ trợ đặt mật khẩu tùy ý hoặc xem lại mật khẩu cũ.
- Đổi mật khẩu của mình: Quang Minh cần đăng nhập lại. Đặt lại mật khẩu thành viên: chỉ phiên của thành viên hết hiệu lực; Quang Minh vẫn đăng nhập. Thông báo cho Nhã và chuyển mật khẩu mới riêng, qua kênh an toàn, khi cô ấy đồng ý.
- Sau khi Nhã đăng nhập lại, nếu sử dụng Web Push, vào Cài đặt > Thông báo lời chúc trên điện thoại > Bật lại trên từng thiết bị muốn nhận. App xác minh đăng ký trên server với credential mới. Không đổi VAPID.
- Tất cả dữ liệu nhật ký, thiệp, cấu hình lời chúc và lịch gửi vẫn giữ nguyên. Hai tài khoản đã được tạo trong AUTH_USERS nay có thể có verifier mới lưu trong bảng 0005 của V18. Giữ nguyên AUTH_USERS, không chạy auth:setup và không rollback xuống V18 hoặc thấp hơn sau khi đổi mật khẩu thành viên (bản cũ không đọc verifier mới của thành viên).
- Test tự động với SQLite, API, client mock, push giả lập. Chưa kiểm thử live Cloudflare, trình duyệt hoặc iPhone thật.

---

## Tài liệu V18 và trước đó (chỉ tham khảo)

# Our Grand Line V18 — Đổi mật khẩu riêng cho Quang Minh

## Nâng cấp từ V17 (không tạo lại tài khoản)

1. Sao lưu D1. Giữ nguyên repository, Worker, database, domain và secrets.
2. Giải nén bản V18, chép đè lên repo hiện tại. Không dùng `--delete`:
   ```bash
   rsync -av --exclude='.git' "$HOME/Downloads/Our-Grand-Line-V18/" ./
   npm test
   ```
3. Commit `Release V18 - Owner password rotation` và Push origin trên GitHub Desktop.
4. GitHub Actions > Deploy Cloudflare > Run workflow > main > tick **apply_migrations** > Run workflow. Migration 0005_owner_password.sql chỉ tạo bảng mới; không thay đổi các bảng cũ. Các migration trước vẫn nguyên vẹn.
5. Đợi deploy xanh, tải lại trang. Không chạy lại `auth:setup`, `push:setup` hoặc `configure` nếu không cần thiết.

## Đổi mật khẩu

- Quang Minh đăng nhập bằng mật khẩu hiện có > Cài đặt > Đổi mật khẩu. Nhập mật khẩu hiện tại, tạo mật khẩu ngẫu nhiên 32 ký tự, sao chép và lưu vào password manager. Xác nhận đã lưu, rồi bấm Đổi mật khẩu & đăng nhập lại. Mật khẩu tạo trước khi xác nhận chỉ có hiệu lực 10 phút.
- Không nhập mật khẩu tùy ý: cơ chế hiện tại sử dụng mật khẩu ngẫu nhiên entropy cao thay vì mật khẩu do người dùng tự nghĩ (phù hợp thiết kế xác thực của các bản trước trên Workers Free).
- Chỉ tài khoản Quang Minh được đổi chính mật khẩu của mình; Khuê Nhã không thấy nút và API cũng từ chối tài khoản này. Không có đổi mật khẩu của Nhã, quên mật khẩu hay khôi phục tự động. Tiếp tục giữ mật khẩu của Nhã như cũ.
- Mật khẩu mới không ghi plaintext vào D1, GitHub hoặc localStorage; D1 lưu verifier có salt và HMAC bằng secret sẵn có. Phiên đăng nhập cũ của Quang Minh không còn hợp lệ sau đổi; Nhã không bị đăng xuất. Nếu mất kết nối khi xác nhận, hãy thử mật khẩu mới đã lưu trước.
- Không chạy lại auth:setup (sẽ cấp lại cả hai mật khẩu và vô hiệu override). Không rollback Worker xuống V17 hoặc cũ hơn sau khi đổi, vì bản cũ không đọc override này và có thể chấp nhận mật khẩu khởi tạo cũ. Giữ secret AUTH_USERS hiện tại khi redeploy V18+.
- Kiểm thử tự động trên SQLite mô phỏng D1: phân quyền, CSRF, xác nhận mật khẩu hiện tại, vé hết hạn/chỉnh sửa, đổi đồng thời, vô hiệu phiên và mật khẩu cũ, bảo toàn mật khẩu Nhã, dữ liệu nhật ký và thiệp. Chưa thử trên production hoặc trình duyệt thật.

---

## Tài liệu V17 và trước đó (tham khảo)

# Our Grand Line V17 — Hai popup độc lập

## Nâng cấp từ V16

1. Giữ nguyên repository, Worker, database D1, domain và tài khoản đang dùng. Sao lưu D1 trước khi áp dụng migration.
2. Giải nén ZIP rồi chép đè nội dung thư mục V17 vào repo hiện tại; không xóa .git, wrangler.jsonc, các secrets hoặc database. Ví dụ từ Terminal tại thư mục repo:
   ```bash
   rsync -av --exclude='.git' "$HOME/Downloads/Our-Grand-Line-V17/" ./
   npm test
   ```
3. GitHub Desktop: commit với tên `Release V17 - Independent login greetings and event cards`, rồi Push origin.
4. Vào GitHub Actions > Deploy Cloudflare > Run workflow > nhánh main > tick **apply_migrations** > Run workflow. Chờ xanh.
   - V17 thêm 0004_entry_greetings.sql (hai bảng độc lập mới). Nếu chưa lên V16, workflow chạy cả migration 0003 còn thiếu. Các migration 0000–0003 y nguyên.
   - Auto-deploy khi push có thể báo thiếu migration; chạy thủ công bước trên để áp dụng đúng quy trình. Không cần tạo DB mới, không chạy auth:setup.
5. Mở URL Worker hiện tại, Ctrl/Cmd+Shift+R. Đăng nhập bằng tài khoản Quang Minh để chỉnh, tài khoản Khuê Nhã để kiểm tra.
6. Nếu PUSH_VAPID đã tạo từ V16: **không chạy push:setup lại**. Nếu chưa tạo: làm theo mục thông báo V16 bên dưới (configure, cf:login nếu cần, push:setup một lần). Nhã cần đồng ý quyền trên thiết bị để nhận thông báo khi đóng app.

## Hai popup, hai luồng riêng

### Popup 1 – Lời chúc tự động khi vào app
- Chỉ xuất hiện trên tài khoản Khuê Nhã. Mặc định một lần mỗi phiên đăng nhập mới: reload trong cùng phiên không mở lại. Tài khoản Quang Minh không nhận popup này.
- Có 25 mẫu mặc định, năm nhóm: sáng, trưa/chiều, tối, đầu tuần, đầu tháng. Theo giờ Việt Nam; ngày 1 ưu tiên đầu tháng, thứ Hai ưu tiên đầu tuần. Mẫu luân phiên theo ngày/tuần/tháng. Các lời chúc cùng ngày và cùng nhóm nhất quán.
- Tần suất chọn mỗi lần đăng nhập mới, một lần mỗi ngày hoặc một lần mỗi buổi khi vào app (không tự bật khi đang dùng qua khung giờ). Không tạo thiệp sự kiện hoặc thông báo hệ điều hành.
- Quang Minh: Cài đặt > Lời chúc tự động. Bật/tắt popup 1, đổi tần suất, xem trước, thêm/xóa/sửa từng mẫu, phục hồi mẫu mặc định theo nhóm. Tối đa 10 mẫu/nhóm, tối thiểu 1. Bấm Lưu để cập nhật trên D1. Các cài đặt chỉ có owner được đọc/ghi ở API.
- Quyền hiển thị được ghi một lần khi hệ thống cấp lời chúc, không phải xác nhận đã đọc; nếu mất mạng đúng lúc nhận phản hồi có thể bỏ qua lời chúc đó. Không ghi vào nhật ký chung.

### Popup 2 – Thiệp sự kiện
- Quang Minh: Cài đặt > Thiệp sự kiện. Tất cả thiệp cũ, lịch lặp, lịch sử đọc và tin nhắn được giữ nguyên.
- Nếu có cả hai: tự mở popup 1 trước; sau khi đóng sẽ mở phong bì popup 2; Nhã bấm Mở thiệp của anh để đọc. Không chồng hai dialog. Đóng / Để sau không đánh dấu đã đọc; chỉ nút Đã đọc mới lưu trạng thái.
- Thiệp đã đến hạn vẫn xem được ở hộp thư. Có thể tắt riêng tự động hiện popup 2 và tắt riêng Web Push (không xóa thiệp). Lịch gửi thiệp vẫn thuộc quản trị thiệp sự kiện.
- Lời chúc đăng nhập không phát thông báo điện thoại. Chỉ thiệp sự kiện đến hạn mới có Web Push, nếu Nhã cho phép và chủ tài khoản bật. Cron kiểm tra 5 phút/lần, không bảo đảm đến đúng từng phút.
- Thông báo không chứa nội dung thư trên màn hình khóa; mở app để xem.

## Kiểm thử
`npm test` kiểm thử migration, quyền hai tài khoản, chống gửi hoặc hiển thị lặp, chọn lời chúc theo lịch Việt Nam, chỉnh sửa cấu hình có kiểm tra version, không trộn popup, hiệu lực tắt popup/push và VAPID mô phỏng. Test luồng client sử dụng DOM mô phỏng; chưa xác minh ảnh render trên trình duyệt thật hoặc gửi Web Push đến iPhone thật. Cần smoke test sau khi deploy.

---

## Tài liệu V16 và trước đó (tham khảo, không cài lại tài khoản)

# Our Grand Line V16 — Lời chúc theo dịp và popup mới

## Cập nhật từ V15 (giữ nguyên dữ liệu)

1. Sao lưu database hiện có trước khi chạy migration. Không tạo Worker hoặc D1 mới.
2. Giải nén và chép đè nội dung thư mục V16 vào repository hiện có (không xóa .git, wrangler.jsonc, secrets).
   - Từ thư mục repo trên Mac: `rsync -av --exclude='.git' "$HOME/Downloads/Our-Grand-Line-V16/" ./`
3. Chạy `npm test` (Node 24). Commit và Push trên GitHub Desktop.
4. GitHub Actions > Deploy Cloudflare > Run workflow > main > tick **apply_migrations** > Run workflow.
   - V16 thêm migration 0003_greetings_push.sql, chỉ thêm hai cột và hai bảng; không xóa thiệp cũ, tài khoản hay nhật ký.
   - Auto-deploy push có thể dừng vì migration chưa áp dụng, đây là chủ ý bảo vệ dữ liệu. Chạy workflow thủ công như trên.
5. Không chạy lại auth:setup. Giữ nguyên mật khẩu và tên miền. Tên chữ ký/hiển thị Quang Minh được sửa trực tiếp ở phần trình bày.
6. Chỉ khi muốn dùng thông báo đẩy: trên Mac, nếu chưa có wrangler.jsonc, chạy npm run configure với UUID D1 hiện tại. Chạy npm run cf:login nếu chưa đăng nhập Wrangler, rồi **npm run push:setup**, nhập YES in hoa. Chỉ chạy một lần (tạo lại khóa sẽ vô hiệu đăng ký cũ). Khóa chỉ đưa lên Worker secret, không commit.
7. Khuê Nhã đăng nhập > Cài đặt > Thông báo > Thông báo lời chúc trên điện thoại > Bật. Cần đồng ý quyền trình duyệt. iPhone iOS 16.4 trở lên: mở Safari > Chia sẻ > Thêm vào màn hình chính, mở app từ icon rồi bật. Đăng xuất sẽ tắt thông báo trên thiết bị; có thể bật lại.

## Dùng thiệp
- Chủ tài khoản Quang Minh mở Thiệp bí mật, chọn dịp, bấm Dùng lời chúc mẫu, chỉnh nội dung và giờ gửi, sau đó Lưu lịch gửi.
- Chào mừng: một lần. Đầu tuần: thứ Hai 08:00. Đầu tháng: ngày 1 lúc 08:00. Ngày lễ dương lịch và sinh nhật có thể lặp hằng năm. Lễ âm lịch, ngày chăm sóc, ngày đặc biệt chọn ngày thủ công, không tự dự đoán sức khỏe.
- Các mẫu không tự gửi trước khi người quản lý lưu. Lưu lịch gửi dành cho việc lặp đúng mốc; Gửi ngay sẽ lấy hôm nay làm mốc lặp.
- Thiệp đến hạn hiển thị nối tiếp, nút đóng ở trên và nút xác nhận/để sau luôn ở dưới; xác nhận mới lưu đã đọc. Thiệp chào mừng mới được ưu tiên đầu tiên.
- Web Push gửi nội dung chung, không hiện nội dung thiệp trên màn hình khóa. Cron kiểm tra mỗi 5 phút, có thể trễ theo hệ điều hành/mạng; khi Nhã mở app, kiểm tra hộp thư mỗi phút. Lời nhắc cũ không bị gửi lặp nếu đã gửi thành công cho cùng kỳ và thiết bị. Giới hạn 5 thiết bị, 200 thiệp.
- Đã kiểm thử lịch, quyền API, migration, VAPID và chống gửi trùng với dịch vụ push mô phỏng; chưa gửi thử trên thiết bị thật. Ưu tiên kiểm thử một thiệp hẹn gần sau deploy.

---

## Hướng dẫn bản V15 trở về trước (tham khảo lịch sử, không dùng để cài lại V16)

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

Ứng dụng riêng của Quang Minh và Khuê Nhã. Cloudflare Worker `our-grand-line`, D1 `grand-line-db`, GitHub Actions. Giữ nguyên dữ liệu V12 và owner `grand-line-private`. Không cần Cloudflare Zero Trust, Access OTP, VPS hay domain trả phí.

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
- auth:setup hỏi email thật của Quang Minh và Khuê Nhã, sau đó xác nhận YES.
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
