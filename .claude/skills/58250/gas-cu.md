# GAS: Đăng bài Fanpage, Phiếu mua hàng, Kiểm kê cũ, khoá GAS cũ

## Dự án: đăng bài Fanpage tự động (thư mục `dangbai/`)

Cửa hàng: Điện Máy Xanh 07 Lê Văn Hiến, Ngũ Hành Sơn, Đà Nẵng.
Luồng: rss.app (trang nguồn) → GAS lấy bài mỗi 30 phút → Gemini viết lại caption → GitHub Actions làm nét ảnh → NTFY báo → anh duyệt trên web app (lưới 2 cột) → đăng/hẹn giờ lên Fanpage qua Graph API.
- `dangbai/gas/Loader.gs`: thứ DUY NHẤT dán trong GAS (file Code.gs của GAS). Nó tự tải `Code.gs` + `Index.html` từ nhánh `main` (cache 10 phút, dự phòng trong Drive). Sửa code ở repo → anh bấm Cài đặt › "Tải code mới ngay".
- `dangbai/gas/Code.gs`: máy chủ. Hàm gọi từ trang phải tên `appXxx` (Loader chỉ cho gọi các hàm này qua `api()`). Tăng `APP_VER` mỗi lần sửa để anh kiểm tra ở Cài đặt › Phiên bản.
- `dangbai/gas/Index.html`: giao diện (font Be Vietnam Pro, gọi máy chủ qua `gsr()`/`call()`, xác nhận bằng `ask()` trong trang — không dùng `confirm()`).
- `dangbai/gas/copy.html`: trang copy 1 chạm cho điện thoại (GitHub Pages).
- `dangbai/lam_net.py` + `dangbai/job.py` + `.github/workflows/dangbai-sua-anh.yml`: làm nét ảnh < 1080px bằng Real-ESRGAN (realesr-general-x4v3, CPU) ra 2048px.
- Tính năng sửa địa chỉ trên ảnh đã BỎ (anh không cần). Địa chỉ trong caption vẫn tự sửa bằng `fixAddr_`.
- Gắn vào ADMIN 1 của GAS 58250: dangbai tự ghi tóm tắt vào tab `DangBai` của sheet "58250 - AI - Dữ liệu" (`syncSum_`); bên 58250 có 2 file `dangbai/gas/58250/DangBai.gs` + `DangBaiAdmin.html` (anh dán tay, copy qua `copy.html?b=58250`) hiện thẻ "✅ Duyệt bài đăng gợi ý". 58250 KHÔNG dùng Loader: sửa 2 file đó thì anh phải dán lại + triển khai phiên bản mới.
- ADMIN 1 duyệt TRONG NGÀY: nút Bài sáng / Bài chiều (giờ trống đầu tiên hôm nay của ca) / Đăng ngay → `admin1DangBaiAct` (58250) gọi UrlFetch sang `doPost {bridge}` của dangbai (`bridge_`), kèm mã `BRIDGE_KEY` (chỉ nằm trong tab DangBai, không gửi xuống trình duyệt).
- Duyệt bài: chọn ngày + ca Sáng/Chiều (ca suy từ giờ: trước `shareSang` = sáng, trước `shareChieu` = chiều), lưu cột "Ca share". Bài vào "Bài share" (sheet Posts) đúng lúc Facebook đăng xong (`addShare_`).
- **Khoá 3 GAS cũ từ 01/01/2027 (26/12, anh yêu cầu)**: (27/12 anh đổi: **58250 - AI và Bán hàng PG khoá từ 06:00 28/12/2026**, cùng lúc bot LINE chạy chính thức; chỉ Tờ rơi vẫn 01/01/2027.) trang cũ chỉ còn báo "đã chuyển sang app 58250", mọi lệnh gọi từ trang bị chặn, không nhắc, không gửi tin. Tự khoá theo ngày; xem trước trang khoá: thêm `?khoa=1` vào link.
  - Bán hàng PG: `khoa_()`, `daKhoa_()`, `trangKhoa_()` trong `pg/gas/Code.gs` (KHÔNG đặt trong `pg/gas/Index.html`, app dùng chung tệp đó). Tờ rơi: đã khoá từ 24/12, từ 01/01 chặn nốt phần xem, chỉ chừa `appUpload` gửi nốt ảnh trên máy.
  - 58250 - AI: `dangbai/gas/58250/KhoaApp.gs`, anh DÁN TAY 1 lần (`copy.html?b=khoa`) + triển khai phiên bản mới, tệp phải nằm cuối danh sách. Vẫn chừa `weeklyCleanup` vì app dùng chung thư mục ảnh ngày trên Drive. Từ ngày khoá: nút "Trả bot về GAS" trong app không dùng được nữa (GAS im), thẻ "Duyệt bài đăng gợi ý" ở ADMIN 1 cũng khoá, duyệt ở trang Đăng bài.
  - Tới 26/12 PG vẫn nhập đơn ở GAS: đã chép 118 đơn thiếu (19–26/12) vào `pg_don` bằng INSERT OR IGNORE, KHÔNG dùng `appImport` vì nó ghi đè chỉ tiêu + nhóm hàng; sáng 28/12 đã chép nốt 22 đơn của 26–27/12, 2 bên khớp 231 đơn; bài share vẫn ghi ở Sheet cũ (tab Posts), app KHÔNG đọc Sheet này.

## Dự án: Phiếu mua hàng (thư mục `phieu/`), làm 18/12

- **01/01/2027 (4.122.0): ĐÃ THAY bằng màn trong app, xem `cong-cu.md`.** Mã, lịch sử cũ không chuyển, app không còn mở trang này. Giữ thư mục để tham khảo.

- GAS gắn vào sheet "1896 EVENT" (tìm theo tên nếu không gắn), cùng mô hình Loader: anh dán `phieu/gas/Loader.gs` + `appsscript.json` 1 lần (copy qua `copy.html?b=phieu`). Tăng `APP_VER` mỗi lần sửa; nút "🔄 Cập nhật code" ở cuối trang.
- MỌI tab (Trang tính1, DGD, …): cột A anh dán "Ngày dd/MM/yyyy : Mã Phiếu mua hàng N - dùng cho <Loại>: <MÃ>" (loại = sau "dùng cho", mã = sau dấu ":" cuối). GAS ghi B Trạng thái "Đã lấy" | C Mã NV | D Tên NV | E Giờ lấy | F lịch sử hoàn | G Mã đơn hàng (bắt buộc, đúng 01896SO + 11 số = 18 ký tự, kiểm cả ở trang lẫn máy chủ) | H Báo đã dùng.
- Báo phiếu đã dùng (hộp cuối trang, `appBaoDung`): nhập mã phiếu + đúng mã đơn → B = "Đã dùng (báo)", H ghi ai báo + ghi chú, tô đỏ dòng, mã bị khoá vĩnh viễn; cấp ngay 1 mã mới cùng loại cho đơn đó (hôm nay hết thì hỏi lấy ngày khác).
- NV nhập mã số → tên tự hiện từ "58250 - QL LLV" (Trang tính1, cột user/họ tên, chỉ đọc); không có thì tự gõ tên.
- Lấy mã: chỉ mã HÔM NAY; hết thì hỏi xác nhận mới lấy ngày khác (ngày tới → ngày trước). 1 mã đơn chỉ lấy 1 phiếu mỗi loại. Chỉ nhận dòng có chữ "Phiếu mua hàng".
- Hoàn trả: ai cũng hoàn được nhưng phải nhập lại đúng mã đơn đã dùng; mã quay lại kho. "Đã lấy gần đây": mã của chính NV đang nhập hiện đủ, của người khác bị che (trang gửi id băm, không gửi mã thật); nhập mã NV 58250 (`ADMIN_NV`) = toàn quyền xem đủ mã + QR của mọi người. Nút cập nhật code = logo nhỏ cuối trang. Ô mã đơn có nút "Dán" nhỏ bên trong (đọc clipboard, tự lọc ra 01896SO+11 số; không được phép thì nhắc chạm giữ để dán). Loại phiếu chọn bằng hộp chọn tự làm (điện thoại: bảng trượt từ đáy; laptop: thả dưới ô; mặc định trống, chia nhóm theo tên tab, không ghi số lượng trong tên); đầu trang có ô hướng dẫn 2 bước gọn, viền đỏ nhấp nháy (1. ERP › 535 › số 0584923319 ghi to, không nhấp nháy; 2. POS › Quản lý yêu cầu xuất hàng › dán MĐH › nhập vào Phiếu mua hàng MWG) + dòng lưu ý đóng khung nhấp nháy đỏ "ĐIỆN GIA DỤNG GIỚI HẠN SUẤT TẠO BẰNG SỐ ĐIỆN THOẠI KHÁCH". QR vẽ ở trình duyệt (qrcode-generator qua jsDelivr). Nút "🔄 Cập nhật mã" cạnh ô loại phiếu (đọc lại sheet sau khi anh thêm mã). Hộp "Số phiếu còn lại" đóng/mở được, theo tab + loại + ngày.

## Dự án: Kiểm kê 1896 (thư mục `kiemke/`), GAS riêng, làm 20/12

- 22/12 (app 4.28.0): ĐÃ CHUYỂN vào app 58250, xem mục "Kiểm kê trong app". Phần dưới là cách cũ, anh sẽ bỏ GAS.
- GAS gắn sheet "1896 - LỊCH KIỂM KÊ" (tìm theo tên nếu không gắn), mô hình Loader: anh dán `kiemke/gas/Loader.gs` + `appsscript.json` 1 lần (copy qua `copy.html?b=kiemke`). Tăng `APP_VER` mỗi lần sửa; nút "Cập nhật code" ở chân trang Quản lý.
- Chỉ chia kiểm kê + theo dõi hạn chót + hoàn tất/chưa (KHÔNG nhập thừa/thiếu). Không Telegram.
- Tab NH (có sẵn, chỉ đọc): A ngành, C nhóm hàng. Tab KK cũ giữ nguyên. GAS tự tạo: `KK_KY` (kỳ: ngày, hạn ms, ngành, ghi chú, đóng), `KK_CHIA` (kỳ, nhóm, NV, giờ xong, câu xác nhận, lịch sử), `KK_NV` (bản dự phòng danh sách NV).
- Nhân viên (1.1.0): đọc "58250 - QL LLV" › Trang tính1 (B mã, C họ tên, chỉ đọc, cache 10 phút); tên ngắn = chữ cuối, trùng thêm 3 số cuối mã ("Huy (118)"). Quản lý › Nhân viên chỉ xem + "Đọc lại".
- NV chọn tên (máy nhớ), chọn nhóm đã kiểm → hộp "Bạn chắc chắn…" phải tick cam kết chịu trách nhiệm mới hoàn tất; không tự huỷ, ADMIN "Mở lại". Quá hạn vẫn bấm được, ghi TRỄ HẠN.
- Quản lý: nút Quản lý + mật khẩu (băm trong Script Properties, lần đăng nhập đầu tiên = đặt mật khẩu; quên: chạy `datLaiMatKhau`). Tab Đang chạy (đồng hồ, số liệu, chia tay/Tự chia đều theo khối liền nhau, thêm nhóm, sửa hạn, đóng kỳ) · Tạo kỳ (chọn ngành → nhóm) · Nhân viên · Lịch sử.
