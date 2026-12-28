# Ghi nhớ dự án (Claude đọc file này đầu mỗi cuộc trò chuyện)

## Cách làm việc với anh
- Trả lời tiếng Việt, gọi người dùng là "anh", xưng "em". Anh dùng iPhone là chính: hướng dẫn từng bước ngắn, tránh bắt anh copy code dài.
- Đề xuất và hỏi trước những thay đổi lớn; việc nhỏ, rõ ràng thì làm luôn rồi báo.
- Chỉ dùng công cụ miễn phí.
- Web app Đăng bài ĐÃ BỎ mật khẩu (anh yêu cầu 11/12): `auth_` luôn cho qua, trang vào thẳng.
- Repo công khai: KHÔNG commit token, key, mật khẩu, link GAS /exec, code GAS "58250 - AI" (có mật khẩu admin). Không bao giờ bảo anh dán key vào chat — key chỉ nhập trong trang Cài đặt của GAS.
- Làm xong thì push cả nhánh làm việc lẫn `main` (GAS tự lấy code từ `main`).

## Chi tiết nằm trong skill `58250`
**Việc nào đụng tới app hoặc các dự án bên dưới (kể cả anh chỉ hỏi hoặc báo lỗi) thì mở skill `58250` trước**, rồi đọc đúng tệp trong `.claude/skills/58250/` theo bảng ở đó. Không mở được skill thì đọc thẳng `.claude/skills/58250/SKILL.md`.
Ghi chú mới ghi vào tệp trong skill, KHÔNG ghi vào file này; file này chỉ giữ cách làm việc với anh và luật chung.

## Các dự án
Cửa hàng: Điện Máy Xanh 07 Lê Văn Hiến, Ngũ Hành Sơn, Đà Nẵng (mã siêu thị 1896).
- `app/`: **app 58250**, dự án chính. Cloudflare Worker + D1 `dmx58250` + trang app cài trên điện thoại. Đã thay GAS 58250, tờ rơi, bán hàng PG, kiểm kê.
- `dangbai/`: đăng bài Fanpage tự động (GAS). `phieu/`: phiếu mua hàng (GAS). Còn dùng.
- `toroi/`, `pg/`, `kiemke/`: GAS cũ. ĐỪNG xoá: app vẫn dùng `pg/gas/Index.html`, `toroi/data/` là bản gốc của bản đồ.

## Luật chung
- Trước khi sửa: `git fetch origin main` rồi merge, vì nhiều phiên cùng làm. Push `main` KHÔNG tự triển khai app; triển khai bằng `app/scripts/deploy_tructiep.sh`, chạy migration trước.
- Repo công khai: link Google Sheet, tên và SĐT khách, dữ liệu MWG, số tài khoản chỉ nằm trong D1.
- Bot nói với khách: không tự báo giá, không nói còn hay hết hàng, không bịa mẫu, không nêu tên nhân viên.
- Bot LINE: không dùng AI, chỉ quản lý ra lệnh, làm luôn không hỏi lại, thẻ không có nút ra lệnh.
- Không gửi thử vào nhóm LINE thật, sheet hệ thống thật hay trang MWG thật.
- Dữ liệu ghi theo TÊN nhân viên nên không đổi tên; PG và NV có quyền khác nhau.
