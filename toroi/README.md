# Tuyến tờ rơi · ĐMX 5 Lê Văn Hiến (bản Google Apps Script)

Chuyển từ trang Claude sang GAS, giữ nguyên tính năng. Thêm: **báo ảnh trùng** khi nhân viên up hình, **Telegram**.

## Cài 1 lần (trên điện thoại được)
1. Mở https://script.google.com → **Dự án mới**, đặt tên "Tuyến tờ rơi".
2. Mở https://nguyenmhuutho-bot.github.io/danam/dangbai/gas/copy.html?b=toroi
   - Copy **Loader.gs** → dán đè toàn bộ file `Code.gs` trong GAS.
   - ⚙️ Cài đặt dự án → bật "Hiện tệp appsscript.json" → copy **appsscript.json** → dán đè.
3. **Triển khai › Triển khai mới › Ứng dụng web**: Thực thi bằng *Tôi*, Ai có quyền truy cập *Bất kỳ ai* → Triển khai → cấp quyền.
4. Mở link /exec. Bấm ⚙️ → mật khẩu nhập lần đầu sẽ thành **mật khẩu quản lý**.
5. Thẻ **Bổ sung › Hệ thống**: cài Telegram (token bot + chat ID), bật tổng kết ngày.

Sau đó em sửa code trên GitHub → anh bấm **Tải code mới ngay** (thẻ Bổ sung › Hệ thống), không phải dán lại.

## Thành phần
- `gas/Loader.gs`: thứ duy nhất dán vào GAS; tự tải `Code.gs` + `Index.html` từ nhánh `main` (cache 10 phút, dự phòng Drive).
- `gas/Code.gs`: máy chủ. Dữ liệu ở Google Sheet **"Tờ rơi - Dữ liệu"** (mỗi loại 1 tab, cột `id | ver | at | json`). Ảnh ở Drive **"Ảnh tờ rơi - ĐMX 5 Lê Văn Hiến"**.
- `gas/Index.html`: giao diện cũ + lớp kết nối GAS (giả lập `claude.use("db"/"user"/"downloads"/"assets")`), đồng bộ ~12 giây.
- `data/*.json`: dữ liệu bản đồ, trang tải qua jsDelivr (dự phòng raw.githubusercontent).
  `roofs.json` dựng lại từ Microsoft Building Footprints (bản 2026-02) + OSM, gắn tuyến theo `core.json`; số tờ vẫn lấy từ `core.json`.

## Ảnh trùng
Mỗi ảnh được thu nhỏ trên điện thoại, tính **dHash 64 bit**; máy chủ so với mọi ảnh đã có (dHash lệch ≤ 6 bit, hoặc trùng MD5).
Trùng → nhân viên thấy cảnh báo trước khi up, phải tick "Vẫn up"; quản lý thấy ở thẻ **Theo dõi phát › Ảnh nhân viên** và nhận Telegram.

## Quên mật khẩu quản lý
Trong trình soạn thảo GAS chọn hàm `datLaiMatKhau` → Chạy. Lần vào sau đặt mật khẩu mới.
