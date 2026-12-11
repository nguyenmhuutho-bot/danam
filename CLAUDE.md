# Ghi nhớ dự án (Claude đọc file này đầu mỗi cuộc trò chuyện)

## Cách làm việc với anh
- Trả lời tiếng Việt, gọi người dùng là "anh", xưng "em". Anh dùng iPhone là chính: hướng dẫn từng bước ngắn, tránh bắt anh copy code dài.
- Đề xuất và hỏi trước những thay đổi lớn; việc nhỏ, rõ ràng thì làm luôn rồi báo.
- Chỉ dùng công cụ miễn phí.
- Repo công khai: KHÔNG commit token, key, mật khẩu, link GAS /exec, code GAS "58250 - AI" (có mật khẩu admin). Không bao giờ bảo anh dán key vào chat — key chỉ nhập trong trang Cài đặt của GAS.
- Làm xong thì push cả nhánh làm việc lẫn `main` (GAS tự lấy code từ `main`).

## Dự án: đăng bài Fanpage tự động (thư mục `dangbai/`)
Cửa hàng: Điện Máy Xanh 07 Lê Văn Hiến, Ngũ Hành Sơn, Đà Nẵng.

Luồng: rss.app (trang nguồn) → GAS lấy bài mỗi 30 phút → Gemini viết lại caption → GitHub Actions làm nét ảnh → NTFY báo → anh duyệt trên web app (lưới 2 cột) → đăng/hẹn giờ lên Fanpage qua Graph API.

- `dangbai/gas/Loader.gs`: thứ DUY NHẤT dán trong GAS (file Code.gs của GAS). Nó tự tải `Code.gs` + `Index.html` từ nhánh `main` (cache 10 phút, dự phòng trong Drive). Sửa code ở repo → anh bấm Cài đặt › "Tải code mới ngay".
- `dangbai/gas/Code.gs`: máy chủ. Hàm gọi từ trang phải tên `appXxx` (Loader chỉ cho gọi các hàm này qua `api()`). Tăng `APP_VER` mỗi lần sửa để anh kiểm tra ở Cài đặt › Phiên bản.
- `dangbai/gas/Index.html`: giao diện (font Be Vietnam Pro, gọi máy chủ qua `gsr()`/`call()`, xác nhận bằng `ask()` trong trang — không dùng `confirm()`).
- `dangbai/gas/copy.html`: trang copy 1 chạm cho điện thoại (GitHub Pages).
- `dangbai/lam_net.py` + `dangbai/job.py` + `.github/workflows/dangbai-sua-anh.yml`: làm nét ảnh < 1080px bằng Real-ESRGAN (realesr-general-x4v3, CPU) ra 2048px.
- Tính năng sửa địa chỉ trên ảnh đã BỎ (anh không cần). Địa chỉ trong caption vẫn tự sửa bằng `fixAddr_`.

Việc để sau: ghép thẻ "Bài chờ đăng Fanpage" vào Admin 1 của GAS 58250 khi GAS này đã ổn định.
