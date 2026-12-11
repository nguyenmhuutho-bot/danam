# Đăng bài – làm nét ảnh

Hệ thống đăng bài Fanpage: một GAS riêng "Đăng bài Fanpage" (duyệt bài trên web, báo qua NTFY) + phần làm nét ảnh chạy trên GitHub Actions.

- `lam_net.py`: làm nét ảnh nhỏ (< 1080px) bằng Real-ESRGAN `realesr-general-x4v3` (CPU, vài giây/ảnh), ra cạnh dài 2048px.
  Thử tại máy: `python lam_net.py vao.jpg ra.jpg` (cần `torch`, mô hình tự tải về `.model/`).
- `job.py`: GAS gọi workflow `.github/workflows/dangbai-sua-anh.yml` → lấy ảnh từ GAS → làm nét → gửi về.

- `gas/`: code của GAS riêng. Trong GAS chỉ dán `Loader.gs` (vào Code.gs) và `appsscript.json`; mỗi lần chạy Loader tự lấy `Code.gs` + `Index.html` mới nhất trong thư mục này (bộ nhớ đệm 10 phút, có bản dự phòng trong Drive). `copy.html`: trang copy bằng 1 nút cho điện thoại.

Repo công khai: không để token, link GAS hay mật khẩu trong thư mục này.
