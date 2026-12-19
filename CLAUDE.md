# Ghi nhớ dự án (Claude đọc file này đầu mỗi cuộc trò chuyện)

## Cách làm việc với anh
- Trả lời tiếng Việt, gọi người dùng là "anh", xưng "em". Anh dùng iPhone là chính: hướng dẫn từng bước ngắn, tránh bắt anh copy code dài.
- Đề xuất và hỏi trước những thay đổi lớn; việc nhỏ, rõ ràng thì làm luôn rồi báo.
- Chỉ dùng công cụ miễn phí.
- Web app Đăng bài ĐÃ BỎ mật khẩu (anh yêu cầu 11/12): `auth_` luôn cho qua, trang vào thẳng.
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

- Gắn vào ADMIN 1 của GAS 58250: dangbai tự ghi tóm tắt vào tab `DangBai` của sheet "58250 - AI - Dữ liệu" (`syncSum_`); bên 58250 có 2 file `dangbai/gas/58250/DangBai.gs` + `DangBaiAdmin.html` (anh dán tay, copy qua `copy.html?b=58250`) hiện thẻ "✅ Duyệt bài đăng gợi ý". 58250 KHÔNG dùng Loader: sửa 2 file đó thì anh phải dán lại + triển khai phiên bản mới.
- ADMIN 1 duyệt TRONG NGÀY: nút Bài sáng / Bài chiều (giờ trống đầu tiên hôm nay của ca) / Đăng ngay → `admin1DangBaiAct` (58250) gọi UrlFetch sang `doPost {bridge}` của dangbai (`bridge_`), kèm mã `BRIDGE_KEY` (chỉ nằm trong tab DangBai, không gửi xuống trình duyệt).
- Duyệt bài: chọn ngày + ca Sáng/Chiều (ca suy từ giờ: trước `shareSang` = sáng, trước `shareChieu` = chiều), lưu cột "Ca share". Bài vào "Bài share" (sheet Posts) đúng lúc Facebook đăng xong (`addShare_`).

## Dự án: Tuyến tờ rơi (thư mục `toroi/`), chuyển từ trang Claude sang GAS 12/12, sang app 58250 (Cloudflare) 19/12
- 19/12 (app 3.2.0): chuyển hẳn vào app 58250, bỏ GAS. Máy chủ `app/src/toroi.js` (POST `/api/tr` {fn,args}, cùng tên hàm appXxx như GAS cũ; bảng D1 `tr_doc` col|id|ver|d, migration 0005; khách hàng = col `lead`, không đồng bộ xuống máy). Trang `app/public/toroi.html` (mở bằng `/toroi?t=<tab>&m=adm|nv`, trong khung của bảng trượt) tải giao diện `toroi/gas/Index.html` (workflow chép thành `public/toroi-page.html`, không commit). Quyền: ADMIN app (cấp 2) = quản lý, không còn mật khẩu riêng; NV tự khớp tên đăng nhập app với danh sách NV tờ rơi. Ảnh vẫn lên thư mục Drive cũ qua kết nối Google của app. Telegram tờ rơi lưu props `TR_*` (nhập lại ở Tờ rơi › Cài đặt), báo cáo chạy trong cron 5 phút (`toroiCron`). Lần đầu ADMIN mở Tờ rơi trống dữ liệu → nút "Bắt đầu chuyển" chép từ Sheet "Tờ rơi - Dữ liệu" (`appImport`).
- Nút trong app: Công việc › ô Tờ rơi (NV: Tuyến tờ rơi, Khảo sát, Khách của tôi, Roadshow · ADMIN: Hôm nay, Theo dõi phát, Khảo sát, Roadshow, Lịch & tiến độ, Khách hàng, Báo cáo tuần); Quản trị (chỉ ADMIN): Đợt phát, Nhân viên, Bản đồ khu, Cài đặt Tờ rơi.
- Phần GAS bên dưới là cách cũ (giữ để tham khảo đến khi anh tắt GAS tờ rơi).
- Cùng mô hình Loader: anh dán `toroi/gas/Loader.gs` 1 lần (copy qua `copy.html?b=toroi`), GAS tự lấy `toroi/gas/Code.gs` + `Index.html` từ `main`. Tăng `APP_VER` mỗi lần sửa.
- Dữ liệu: Google Sheet "Tờ rơi - Dữ liệu" (GAS tự tìm theo tên; mỗi loại 1 tab, cột id|ver|at|json; ver = thời điểm ghi ms). Dữ liệu cũ từ trang Claude đã nạp sẵn.
- `Index.html` = trang cũ giữ nguyên + lớp giả lập `window.claude.use(...)` (đồng bộ ~12 giây). Dữ liệu bản đồ `toroi/data/*.json` tải qua jsDelivr.
- Quản lý = mật khẩu kiểm ở máy chủ (`appLogin`, token lưu máy). Quên: chạy `datLaiMatKhau`.
- Thêm mới: up hình trong trang + báo ảnh trùng (dHash ≤ 6 bit / MD5), Telegram (token, chat ID nhập ở Cài đặt › Hệ thống; tổng kết ngày qua trigger `tick`).
- App điện thoại `toroi/app/` (GitHub Pages): tải `toroi/gas/Index.html`, gọi GAS qua `doPost` {fn,args} (chỉ hàm appXxx). Link /exec chỉ nằm trong link `?g=ID` + bộ nhớ máy, không commit.
- Lịch làm việc: toroi chỉ ĐỌC (qua `appLich`) file Drive "58250 - QL LLV" (tab Trang tính1 = nhân viên, tab Luu_Tru_PG = PG) và file "1896 - LAYOUT" (tab "NV MỚI - LLV" = thực tập); không chép dữ liệu lịch vào repo.

## Dự án: Báo cáo bán hàng PG (thư mục `pg/`), GAS "DATA PG", chuyển lên GitHub 18/12
- Cùng mô hình Loader: anh dán `pg/gas/Loader.gs` + `appsscript.json` 1 lần (copy qua `copy.html?b=pg`), GAS tự lấy `pg/gas/Code.gs` + `Index.html` từ `main`. Tăng `APP_VER` mỗi lần sửa. Nút "🔄 Cập nhật code" ở ⚙ Admin › Hệ thống.
- Bí mật KHÔNG trong code: `SHEET_ID` (tự tìm Sheet "Báo cáo bán hàng PG - ĐMX"), `NTFY_TOPIC` (nhập ở Admin › Hệ thống), `ADMIN_PIN` (quên: chạy `datLaiMatKhau`, xem Nhật ký) đều nằm trong Script Properties.
- Trang gọi máy chủ qua `RUN().withSuccessHandler(..).appXxx(...)` (tự đi `api()` khi chạy qua Loader).
- Thống kê đọc lịch PG (chỉ đọc) tab `Luu_Tru_PG` của "58250 - QL LLV" để biết ngày làm / OFF / ST khác: báo động nhấp nháy chỉ cho PG có ca hôm nay mà chưa có đơn; bảng lịch theo dõi PG × ngày.

## Dự án: App 58250 độc lập (thư mục `app/`), bắt đầu 18/12 — thay dần GAS "58250 - AI"
- Anh muốn bỏ hẳn GAS 58250, chuyển mọi chức năng sang app riêng. Không liên kết GAS nào. Bỏ NTFY, chỉ giữ Telegram + LINE (+ thông báo đẩy của app).
- Nền tảng: Cloudflare (miễn phí): Worker `app/src/index.js` (API `/api/*`) + trang app `app/public/` (PWA, cài lên MH chính iPhone) + D1 `dmx58250` (bảng ở `app/migrations/`, thêm file mới khi đổi cấu trúc, không sửa file cũ).
- Thông báo đẩy: Web Push chuẩn tự làm (`app/src/push.js`, VAPID tự tạo lưu trong D1), không Firebase. Loại tin ở `app/src/kinds.js`; ADMIN chọn loại nào NV nhận.
- Giao diện (19/12): Thông báo là tab 🔔 trong trang chính (`app/public/tb.js`; `thongbao.html` chỉ còn chuyển hướng về `/#tb`). Thành phần Lucian dùng chung: `ux-toast.js` (#435 toast, `toast()`), `ux-btn.js` (#438 nút Lưu/Gửi: `ux438(nút, fn)`), `ux-upload.js` (#032 up ảnh), `ux-nav.js` (#041 thanh dưới), `ux-theme.js` (#447 công tắc sáng/tối). CSS thành phần để trong `<style data-keep>` để bộ đổi màu tối tự động bỏ qua.
- Bản 3.0 (19/12, thiết kế `app/THIET_KE.md`): khung mới ở `app/public/app3.js` (tông trắng, CSS `data-keep` tự lo sáng/tối, mặc định theo máy). Thanh dưới 3 tab `cv` Công việc · `tb` Thông báo · `db` Dashboard + nút tròn Góp ý. Công việc = lưới ô → thư mục → bảng trượt; màn cũ (`#tab-home` việc, `summary`, `vs`, `admin`, `bell` Tạo thông báo) nằm trong `#scrHold`, mở bằng `APP3.screen(tab)` (index: `setTab` chỉ cho 3 tab chính, `showScreen` vẽ màn cũ; `S.focus` = chỉ hiện 1 việc). Máy chủ mới ở `app/src/v3.js` (bảng D1 `migrations/0003_v3.sql`: nstat đã xem/hoàn tất, gopy, sched; cột notifs urgent/img/sender/due/need_img/closed): `/api/inbox`, `/api/nstat`, `/api/nsend` (khẩn, hẹn giờ, theo ca, giao việc), `/api/nremind`, `/api/gopy`, `/api/llv` (đọc "58250 - QL LLV" › Trang tính1), `/api/streak`. Cron 5 phút gửi tin hẹn giờ + nhắc tin khẩn mỗi 15 phút. Quyền: 0 NV · 1 Leader (CV Leader: nhắc, giao việc) · 2 ADMIN. Mật khẩu chung test: kv `master_pw`.
- Bản 3.1 (19/12): màu navy + vàng kim, font Big Shoulders cho số/tiêu đề. Trang chủ = thẻ tiến độ navy (nút "Nộp ảnh" mở thẳng chọn ảnh) + Hằng ngày 2 cột + Quản lý dạng danh sách (mục Sắp có ẩn). Bấm ô mở bảng trượt (`groupSheet`, bỏ thư mục). Thanh dưới `.tb4` 4 mục (Công việc · Thông báo · Dashboard · Góp ý = bảng trượt). Menu tài khoản = bảng trượt (tb.js `popOpen('menu')` → `APP3.sheet`). Đăng nhập toàn màn navy, không còn danh sách tên. Quên mật khẩu: `/api/pwreq` (bảng `pwreq`, migration 0004) → ADMIN duyệt ở Quản lý › Yêu cầu mật khẩu hoặc bấm thông báo đẩy (`/#pwreq`) → mật khẩu về mặc định. iPhone: không ghi lịch sử khi mở bảng + chặn vuốt mép (vuốt ngang không quay lại trang trước). sw.js lưu khung app (mở tức thì, tải bản mới ngầm; có bản mới thì lần mở lại tự tải).
- Migration mới KHÔNG tự chạy: sau khi triển khai phải chạy `wrangler d1 execute dmx58250 --remote --file migrations/000X_….sql`.
- 2 vai trò: ADMIN (mật khẩu đặt lần đầu, băm trong D1) nhận mọi tin + Cài đặt; Nhân viên chọn tên, chỉ nhận tin được cho phép.
- Đồng bộ: push `main` → `.github/workflows/app-deploy.yml` tự triển khai (cần secrets CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID). Tăng `VERSION` trong `index.js` mỗi lần sửa. Nếu GitHub Actions lỗi mã Cloudflare: Claude triển khai thẳng bằng `app/scripts/deploy_tructiep.sh <D1_ID>` (gói public/ vào Worker, dùng mã Cloudflare đã lưu trong môi trường cloud).
- Giai đoạn: 1 nền + app + đẩy + đăng nhập (xong 18/12) · 2 bot LINE · 3 điểm danh/share/vệ sinh/lịch tự động · 4 LLV, CVQL, đổ số, duyệt bài, sao lưu. Code GAS gốc đọc từ Drive (file script "58250 - AI"), KHÔNG commit code gốc.

## Dự án: Phiếu mua hàng (thư mục `phieu/`), làm 18/12
- GAS gắn vào sheet "1896 EVENT" (tìm theo tên nếu không gắn), cùng mô hình Loader: anh dán `phieu/gas/Loader.gs` + `appsscript.json` 1 lần (copy qua `copy.html?b=phieu`). Tăng `APP_VER` mỗi lần sửa; nút "🔄 Cập nhật code" ở cuối trang.
- MỌI tab (Trang tính1, DGD, …): cột A anh dán "Ngày dd/MM/yyyy : Mã Phiếu mua hàng N - dùng cho <Loại>: <MÃ>" (loại = sau "dùng cho", mã = sau dấu ":" cuối). GAS ghi B Trạng thái "Đã lấy" | C Mã NV | D Tên NV | E Giờ lấy | F lịch sử hoàn | G Mã đơn hàng (bắt buộc, đúng 01896SO + 11 số = 18 ký tự, kiểm cả ở trang lẫn máy chủ) | H Báo đã dùng.
- Báo phiếu đã dùng (hộp cuối trang, `appBaoDung`): nhập mã phiếu + đúng mã đơn → B = "Đã dùng (báo)", H ghi ai báo + ghi chú, tô đỏ dòng, mã bị khoá vĩnh viễn; cấp ngay 1 mã mới cùng loại cho đơn đó (hôm nay hết thì hỏi lấy ngày khác).
- NV nhập mã số → tên tự hiện từ "58250 - QL LLV" (Trang tính1, cột user/họ tên, chỉ đọc); không có thì tự gõ tên.
- Lấy mã: chỉ mã HÔM NAY; hết thì hỏi xác nhận mới lấy ngày khác (ngày tới → ngày trước). 1 mã đơn chỉ lấy 1 phiếu mỗi loại. Chỉ nhận dòng có chữ "Phiếu mua hàng".
- Hoàn trả: ai cũng hoàn được nhưng phải nhập lại đúng mã đơn đã dùng; mã quay lại kho. "Đã lấy gần đây": mã của chính NV đang nhập hiện đủ, của người khác bị che (trang gửi id băm, không gửi mã thật); nhập mã NV 58250 (`ADMIN_NV`) = toàn quyền xem đủ mã + QR của mọi người. Nút cập nhật code = logo nhỏ cuối trang. Ô mã đơn có nút "Dán" nhỏ bên trong (đọc clipboard, tự lọc ra 01896SO+11 số; không được phép thì nhắc chạm giữ để dán). Loại phiếu chọn bằng hộp chọn tự làm (điện thoại: bảng trượt từ đáy; laptop: thả dưới ô; mặc định trống, chia nhóm theo tên tab, không ghi số lượng trong tên); đầu trang có ô hướng dẫn 2 bước gọn, viền đỏ nhấp nháy (1. ERP › 535 › số 0584923319 ghi to, không nhấp nháy; 2. POS › Quản lý yêu cầu xuất hàng › dán MĐH › nhập vào Phiếu mua hàng MWG) + dòng lưu ý đóng khung nhấp nháy đỏ "ĐIỆN GIA DỤNG GIỚI HẠN SUẤT TẠO BẰNG SỐ ĐIỆN THOẠI KHÁCH". QR vẽ ở trình duyệt (qrcode-generator qua jsDelivr). Nút "🔄 Cập nhật mã" cạnh ô loại phiếu (đọc lại sheet sau khi anh thêm mã). Hộp "Số phiếu còn lại" đóng/mở được, theo tab + loại + ngày.
