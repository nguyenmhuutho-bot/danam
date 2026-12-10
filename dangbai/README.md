# Đăng bài – sửa ảnh

Hệ thống đăng bài Fanpage: một GAS riêng "Đăng bài Fanpage" (duyệt bài trên web, báo qua NTFY) + phần sửa ảnh chạy trên GitHub Actions.

- `sua_anh.py`: tìm dòng "DMX …" trên ảnh, xoá địa chỉ cũ, viết địa chỉ mới cùng màu/cỡ.
  Thử tại máy: `python sua_anh.py vao.jpg ra.jpg --lines "DMX 07|LÊ VĂN HIẾN|ĐÀ NẴNG"`
  (cần `tesseract-ocr` + `tesseract-ocr-vie`).
- `job.py`: GAS gọi workflow `.github/workflows/dangbai-sua-anh.yml` → lấy ảnh từ GAS → sửa → gửi về.
- `fonts/`: font Inter (giấy phép SIL OFL 1.1, xem `fonts/OFL.txt`).

- `gas/`: code của GAS riêng. Trong GAS chỉ dán `Loader.gs` (vào Code.gs) và `appsscript.json`; mỗi lần chạy Loader tự lấy `Code.gs` + `Index.html` mới nhất trong thư mục này (bộ nhớ đệm 10 phút, có bản dự phòng trong Drive). `copy.html`: trang copy bằng 1 nút cho điện thoại.

Repo công khai: không để token, link GAS hay mật khẩu trong thư mục này.
