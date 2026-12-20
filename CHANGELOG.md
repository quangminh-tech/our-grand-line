# Changelog
## 13.0.0
- Email + password riêng cho hai tài khoản, không phụ thuộc Cloudflare Access.
- Salted hashes của password ngẫu nhiên trong Worker secret; server-side session D1, cookie HttpOnly/Secure/SameSite, thời hạn và logout.
- Giới hạn nhập sai theo IP, kiểm tra Origin, bảo vệ endpoint và asset riêng tư.
- Login responsive với artwork của dự án; nhận diện tài khoản đang dùng, tên người sửa cuối trong metadata.
- Giữ nguyên shared owner, D1 binding, migration V12 và quy trình CI/CD.
- Migration 0001_auth thêm bảng xác thực; không xóa bảng nhật ký.
## 12.0.0
- GitHub CI/CD, Wrangler config sinh từ secrets, migration có kiểm duyệt.
