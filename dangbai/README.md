# Đăng bài – sửa ảnh

Phần chạy trên GitHub Actions của hệ thống đăng bài Fanpage (GAS "58250 - AI").

- `sua_anh.py`: tìm dòng "DMX …" trên ảnh, xoá địa chỉ cũ, viết địa chỉ mới cùng màu/cỡ.
  Thử tại máy: `python sua_anh.py vao.jpg ra.jpg --lines "DMX 07|LÊ VĂN HIẾN|ĐÀ NẴNG"`
  (cần `tesseract-ocr` + `tesseract-ocr-vie`).
- `job.py`: GAS gọi workflow `.github/workflows/dangbai-sua-anh.yml` → lấy ảnh từ GAS → sửa → gửi về.
- `fonts/`: font Inter (giấy phép SIL OFL 1.1, xem `fonts/OFL.txt`).

- `gas/`: code GAS (`DangBai.gs`, `DangBaiAdmin.html`) và 3 dòng cần chèn vào `Mã.gs` (`gas/CHEN_VAO_MA_GS.md`).

Repo công khai: không để token, link GAS hay mật khẩu trong thư mục này.
