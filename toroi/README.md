# Tuyến tờ rơi · ĐMX 07 Lê Văn Hiến (bản Google Apps Script)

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
- `gas/Code.gs`: máy chủ. Dữ liệu ở Google Sheet **"Tờ rơi - Dữ liệu"** (mỗi loại 1 tab, cột `id | ver | at | json`). Ảnh ở Drive **"Ảnh tờ rơi - ĐMX 07 Lê Văn Hiến"**.
- `gas/Index.html`: giao diện cũ + lớp kết nối GAS (giả lập `claude.use("db"/"user"/"downloads"/"assets")`), đồng bộ ~12 giây.
- `data/*.json`: dữ liệu bản đồ, trang tải qua jsDelivr (dự phòng raw.githubusercontent).
  `roofs.json` dựng lại từ Microsoft Building Footprints (bản 2026-02) + OSM, gắn tuyến theo `core.json`; số tờ vẫn lấy từ `core.json`.

## Ảnh trùng
Mỗi ảnh được thu nhỏ trên điện thoại, tính **dHash 64 bit**; máy chủ so với mọi ảnh đã có (dHash lệch ≤ 6 bit, hoặc trùng MD5).
Trùng → nhân viên thấy cảnh báo trước khi up, phải tick "Vẫn up"; quản lý thấy ở thẻ **Theo dõi phát › Ảnh nhân viên** và nhận Telegram.

## Quên mật khẩu quản lý
Trong trình soạn thảo GAS chọn hàm `datLaiMatKhau` → Chạy. Lần vào sau đặt mật khẩu mới.

## Bản 1.1 (13/12)
- Nhân viên: trang chọn tên chưa tải bản đồ; chọn tên xong bản đồ chỉ hiện (và chỉ kéo/thu nhỏ trong) khu mình phụ trách.
- Menu "Tuyến tờ rơi": bỏ bản đồ to; mỗi tuyến có nút 🗺 Bản đồ. Mỗi mục (mặt đường, kiệt) có 📷 Up · Chỉ đường (Google Maps) · Sửa.
- Hoàn tất mục = tự động khi đủ ảnh: số ảnh ≥ 80% số tờ thực tế (Cài đặt chung › "Số ảnh tối thiểu so với số tờ"). Ảnh trùng không tính.
- Ảnh nén 1024px (~100KB), up nền qua hàng đợi (IndexedDB), mất sóng tự up lại. Ghi vị trí (EXIF hoặc GPS máy) + giờ chụp; quản lý lọc "📍 Sai chỗ / ảnh cũ".
- Menu Roadshow cho nhân viên: lịch của mình + của bạn khác, khu vực, thứ tự đường, bản đồ lộ trình; bắt buộc 1 ảnh Strava + ≥ 5 ảnh roadshow mới bấm Hoàn tất.
- Telegram: báo khi xong cả tuyến / xong roadshow (không báo từng ảnh); tổng kết ngày có số tuyến xong.
- Tự xoá ảnh cũ hơn 90 ngày (đổi/tắt ở Bổ sung › Hệ thống), chạy 1–5 giờ sáng qua trigger `tick`.

## Bản 1.2 (13/12)
- Roadshow (quản lý): chọn khu thay cho bán kính/tên đường; lộ trình từ shop → chạy vòng trong khu → về shop, ưu tiên đường đông mái nhà và đoạn liền nhau. Lưu kèm khu vực + lộ trình (bản đồ cho nhân viên).
- Roadshow (nhân viên): ghi "Bạn + … (chạy cùng)".
- Điểm phát trong đợt (thẻ Tờ rơi): chợ / trường học / KCN (chọn từ dữ liệu hoặc dán link Google Maps), số tờ, ngày, nhân viên bất kỳ. Nhân viên up ≥ 5 ảnh (Cài đặt chung) là tự hoàn tất.
- Lịch làm việc: máy chủ đọc (chỉ đọc) file Drive "58250 - QL LLV", tab "Trang tính1" (`appLich`, cache 10 phút). Thẻ "Lịch làm việc tuần này" ở tab Tờ rơi; ca hiện cạnh tên khi chọn người (Sáng = Ca 1–3, Chiều = Ca 4–6). Khớp tên tự động, sửa tay lưu ở `staff.llv` (mã user).

## Bản 1.2.1 (13/12)
- "Chỉ đường" mở Google Maps chế độ **đi bộ** (đi xuyên kiệt, không bị kéo ra đường lớn như chế độ ô tô). Link roadshow đã lưu cũng tự đổi.
- Thêm điểm giữa tuyến/kiệt làm điểm dừng; roadshow dùng điểm giữa từng đường thay vì giao lộ.
- Nhắc nhân viên: lộ trình chuẩn là nét vẽ trên bản đồ tuyến trong app.

## Bản 1.3.0 (13/12)
- Tải nhanh hơn: code JS gửi luôn trong trang (base64), dữ liệu lưu sẵn trong máy (`dmx-snap1`) để lần sau hiện ngay rồi chỉ hỏi phần thay đổi; lần đầu chưa tải ảnh + nhật ký (tải sau ở nền: `appCols`). Máy chủ thêm `appInfo`, `appCols`, `appInit(token, lite)`.
- Bản đồ không còn lệch khi mở trang (canh lại khu khi khung bản đồ đổi kích thước).
- Nhân viên: thanh tiến độ 1 hàng (Khảo sát · Tờ rơi · Roadshow) ở đầu mọi menu; thẻ "Việc hôm nay"; tuyến sắp từ shop đi dần tuyến gần nhau; thẻ tuyến tờ rơi đánh số 1, 2, 3…; mục/tuyến đã xong thu gọn xuống cuối.
- Khu vực của tôi: số liệu gọn 1 hàng, bỏ nút Nhập khảo sát, nút Copy lên góc bảng Khảo sát.
- Up ảnh: chỉ chọn ảnh (bỏ nút chụp), nút UP kiểu mới có biểu tượng đám mây.

## Bản 1.4.0 (13/12)
- Màn "Bạn là ai": mỗi khu 1 khung màu riêng, tên nhân viên 3 cột (máy rộng 4 cột).
- Nút vào quản lý: biểu tượng bánh răng + người.
- Điểm phát: chỉ liệt kê chợ/trường/KCN trong các khu của shop (nhóm theo khu); thêm giờ tập trung + giờ phát đến (hiện ở bảng quản lý, thẻ nhân viên).
- Ca làm việc (lịch 58250) hiện cạnh tên ở mọi bảng của trang quản lý, theo đúng ngày của việc (roadshow, điểm phát; tuyến/tiến độ = hôm nay; Nhân viên = cả tuần). Nhân viên không thấy lịch.
- Telegram "Báo việc buổi sáng" (5–8 giờ, chọn ở Hệ thống): điểm phát + roadshow trong ngày, ai đi; không có việc thì không gửi.

## Bản 1.5.0 (13/12)
- Màn "Bạn là ai" gọn hơn (tiêu đề 1 dòng, khung khu nhỏ, nút tên thấp) để thấy hết không cần cuộn.
- Nút 📖 HD cạnh tên: hướng dẫn khoanh ô từng chỗ trên trang, ghi chú, bấm ‹ › để đi từng bước (17 bước, tự chuyển menu).
- Nút sáng / tối ở đầu trang (máy nhớ lựa chọn).
- Khu vực của tôi: bỏ bản đồ (trang nhân viên không còn bản đồ lớn, chỉ bản đồ từng tuyến); thêm "Người cùng khu".
- Nhập khảo sát: tuyến cố định theo nút Nhập đã bấm, nút × đóng ở góc, nút Lưu to ở cuối; tự lưu nháp trong máy.
- Lịch làm việc: thêm PG từ tab Luu_Tru_PG (đúng tuần, Sáng / Chiều / Gãy / OFF / ST khác + giờ).

## Bản 1.6.0 (13/12)
- Tab "Bổ sung" đổi thành "Cài đặt" (biểu tượng bánh răng): bỏ các bảng chung cư / trường học / thông tin bổ sung; gom về đây Cài đặt chung, Lịch làm việc, Hệ thống (Telegram, tự xoá ảnh, đổi mật khẩu, tải code mới).
- Lịch làm việc thêm nhân viên thực tập: đọc file "1896 - LAYOUT", tab "NV MỚI - LLV" (khối tuần có dòng ngày dd/MM, dòng "user - tên", ô ghi số ca như "123", OFF hoặc ghi chú như "Học VHCT").

## Bản 1.7.0 (13/12)
- Tab Tiến độ: bảng "📋 Lịch công việc" (Nhân viên + ca | Công việc | Tiến độ | Deadline | Trạng thái), gồm khảo sát (gộp theo NV + khu), phát tờ (đợt đang xem, gộp theo NV), điểm phát, roadshow. Xếp theo mức gấp (Quá hạn → Hôm nay → Sắp tới (≤3 ngày) → Còn xa), việc đã xong thu gọn; lọc Quá hạn / Hôm nay / Tuần này / theo nhân viên; bấm tên việc để mở menu tương ứng.
- Hạn khảo sát = ngày giao tuyến (`survey.planAt`) + N ngày (Cài đặt chung, mặc định 3). Tuyến giao trước bản này: lần đầu quản lý mở bảng sẽ lấy hôm nay làm ngày giao.

### 1.7.1
- Thẻ "Tuyến tờ rơi" của nhân viên: dòng mặt đường ghi "N · Đường chính"; kiệt đánh số N.1, N.2…
- Kiệt không tên ghi gọn "Kiệt không tên", kèm dòng nhỏ "📍 cách đầu đường X m · bên trái/phải" (đầu đường = điểm A của "Chỉ đường cả tuyến"). Kiệt rẽ từ kiệt khác ghi "rẽ từ kiệt khác".

### 1.8.0
- Tab Phân công › khu › danh sách khảo sát gọn lại: mỗi tuyến 1–2 dòng (tên, km, kiệt, mái + ô NV + trạng thái). Bấm tên tuyến mới mở số liệu; chưa có thì ghi "Chưa có số liệu khảo sát".
- Nút lọc nhanh: Tất cả / Chưa khảo sát / Đang / Xong / Chưa giao. Bấm ô của từng NV để chỉ xem tuyến của bạn đó.
- Nhóm theo NV, gập/mở được (mặc định gập; đang lọc thì tự mở).

### 1.8.1
- Trang quản lý: bản đồ chỉ hiện ở tab "Khu & tuyến"; các tab khác bỏ bản đồ, nội dung dùng hết chiều rộng (cả trên máy tính).
- Điện thoại: bảng có tiêu đề tự chuyển thành dạng thẻ (nhãn bên trái, giá trị bên phải) nên không phải cuộn ngang; nút lọc khảo sát tự xuống dòng.

### 1.8.2
- Dải tiến độ đầu trang nhân viên:
  - Tờ rơi: số tờ, số tuyến xong / tổng, số điểm phát theo loại (🛒 chợ, 🏫 trường…).
  - Khảo sát: thêm tổng km đường.
  - Roadshow: giờ bắt đầu–kết thúc, khu, "Buổi i/n".
- Thẻ Đợt (tab Tuyến tờ rơi) liệt kê điểm phát của bạn: tên, ngày, giờ tập trung–kết thúc, nút Chỉ đường.

### 1.9.0
- Bảng màu mới Navy + Vàng (cả trang nhân viên lẫn quản lý, có chế độ tối): chữ gần đen, nút chính navy, nút UP vàng chữ đen, tab đang chọn vàng.
- Menu quản lý gộp còn 5 tab có chữ: Bản đồ · Khảo sát · Tờ rơi (Đợt phát / Theo dõi phát) · Tiến độ · Thêm (Roadshow / Nhân viên / Cài đặt). Tab có nhiều mục thì có thanh chọn con ở đầu trang.
- Đầu trang quản lý còn 1 dòng: tên tab đang mở + sáng/tối + ⚙️. Nút Xuất Excel và Mở Google Sheet chuyển vào Cài đặt (thẻ "Dữ liệu").
- Tab Nhân viên dạng thẻ: tên, khu, số liệu gọn; bấm "✏️ Sửa" mới hiện đổi tên, màu, khu, đã nghỉ, xoá.
- Nhãn trong bảng dùng chung kiểu chữ của trang; chữ đều nét chỉ dùng cho số.

### 1.9.1 – 1.9.2
- Menu dưới (điện thoại, cả trang nhân viên và quản lý): thanh nổi bo tròn, nền trắng (tối: nền tối), tab đang chọn nhô lên thành vòng tròn vàng, phần dưới trong suốt.
- Lịch công việc: tên nhiều nhân viên kèm ca tự xuống dòng, không chồng chữ.

### 1.9.3
- Menu dưới: sửa lỗi iPhone hiện vòng tròn vàng ở nhiều tab sau khi bấm qua lại (bỏ hiệu ứng chuyển động, vẽ vòng tròn bằng lớp riêng). Vòng tròn thấp hơn, thanh menu sát đáy hơn.

### 1.9.4
- Tab Khảo sát (quản lý) › khu: thêm nút "🗑 Xoá danh sách giao" (hỏi lại trước khi xoá). Chỉ bỏ người được giao; số liệu và trạng thái khảo sát đã nhập vẫn giữ.

### 1.9.5
- Cài đặt chung: "Ẩn tuyến có ít hơn … mái nhà" (mặc định 10, 0 = hiện hết; tính cả tuyến kèm kiệt). Tuyến dưới ngưỡng ẩn khỏi bản đồ, danh sách khảo sát, giao khảo sát, chia tờ và các tổng. Tuyến đã giao / đã có số liệu / đã nằm trong đợt phát thì vẫn hiện để không mất dữ liệu.

### 1.9.6
- Trang nhân viên: "Việc hôm nay" lên trên cùng, hiện ở cả 3 menu; dạng gọn với biểu tượng vuông bo góc (vàng = roadshow, xanh lá = phát tờ, navy = khảo sát).
- "Khu vực của tôi" bỏ bảng Phát tờ, chỉ còn Người cùng khu + Khảo sát.

### 1.9.7
- Ngưỡng "Ẩn tuyến ít mái nhà" áp dụng cả cho từng kiệt: kiệt dưới ngưỡng không hiện khi chia tờ / theo dõi (kiệt đã chia trong đợt trước vẫn giữ).

### 1.10.0
- Tạo đợt phát › Cách chia: thêm "Chia đều cho từng bạn". Nhập tổng số tờ + tick nhân viên → bấm "⚖️ Gợi ý chia đều": mỗi bạn ~ tổng/N tờ, tuyến gần shop trước rồi nối liền nhau trong khu bạn đó phụ trách (thiếu thì lấy thêm ở khu khác đã chọn). Tuyến cuối có thể giao 1 phần (mặt đường + kiệt tới khi đủ, mục cuối giảm số tờ, có nhãn "1 phần"). Kết quả hiện trong màn chọn tuyến để sửa tay trước khi Lưu đợt.

### 1.10.1
- Màn chọn tuyến khi chia tờ: nhóm theo nhân viên (mỗi bạn 1 khối: số tờ / mức chia đều, còn hoặc vượt bao nhiêu, thanh tiến độ; tuyến xếp theo thứ tự đi gần shop trước). Đổi người ở 1 tuyến thì tuyến chuyển khối.
- Thanh số tờ từng bạn dính trên đầu khi cuộn (xanh = đủ, đỏ = vượt).
- Tuyến chưa chọn gom vào mục "➕ Tuyến chưa chọn" ở cuối (theo khu), tick là tuyến lên khối của bạn được chọn.

## 1.10.2
- Màn chọn tuyến (chia tờ / tự chọn): mỗi tuyến có nút 🗺 mở bản đồ nhỏ ngay dưới tuyến. Mặt đường nét liền, kiệt nét đứt có nhãn số kiệt, A/B điểm đầu/cuối. Đoạn đã tick vẽ màu nhân viên, đoạn bỏ tick màu xám; tick/bỏ thì map đổi ngay, đoạn vừa đổi vẽ đậm hơn.

## 1.11.0
- Roadshow: cạnh tên mỗi nhân viên (ô lưu kế hoạch) có số 🎤 = số buổi roadshow trong tháng của ngày đang chọn; bạn ít nhất tô xanh, nhiều nhất tô cam.
- Lịch sử roadshow: nút ✏️ Sửa mở form sửa ngày, giờ, nhân viên, khu vực (lộ trình giữ nguyên).

## 1.11.1
- Sửa lỗi đọc lịch làm việc: trước đây mỗi ngày đọc lấn sang Ca 1, Ca 2 của ngày hôm sau (VD Vũ T4 ca 1–3 bị hiện "Ca 1,1,2,2,3"). Giờ mỗi ngày chỉ đọc đúng 6 cột ca của ngày đó.

## 1.12.0
- Roadshow (lưu kế hoạch + form sửa): ô nhân viên chia nhóm theo ca của ngày đang chọn: ☀️ Sáng · 🌙 Chiều · 🔁 Cả ngày/Gãy · ⛔ Nghỉ/ST khác · ❔ Chưa có lịch; trong nhóm bạn ít 🎤 lên trước. Đổi ngày thì xếp lại.
- Dòng đếm bên dưới: "Đã chọn N" + từng nhóm (số người: tên). Chọn bạn đang nghỉ/đi ST khác thì báo đỏ.

## 1.13.0
- Roadshow: thêm **điểm dừng** khi gợi ý lộ trình. Mỗi điểm: dán link Google Maps (link rút gọn maps.app.goo.gl do máy chủ `appMapLL` mở ra lấy toạ độ; link dài / toạ độ thì đọc ngay trên máy), tên chỗ, số phút dừng.
- Lộ trình tự xếp thứ tự các điểm cho gần, đi qua từng điểm rồi về shop; quãng đường dư chia cho từng chặng theo độ dài. Thời gian dừng **cộng thêm** vào thời lượng chạy (VD 30′ chạy + 2×5′ dừng = 40′).
- Hiện điểm dừng: ghim đỏ có số + phút trên bản đồ, chèn "⏸ Dừng i" trong thứ tự đường, danh sách + nút 📍 Maps ở thẻ roadshow của nhân viên và Lịch sử.

## 1.14.0
- Tạo/sửa đợt phát tờ: bỏ ô cũ "Bỏ qua tuyến đã phát ở đợt gần nhất", thay bằng **🔒 Lọc kiệt đã có ở đợt khác**: tick các đợt cần tránh (mặc định các đợt còn hạn) + chọn bỏ kiệt **đang chờ phát** / **đã phát**. Lọc theo từng kiệt/mặt đường, áp dụng cả 3 cách chia.
- Màn chọn tuyến: mục bị lọc ẩn đi; tuyến còn phần trống có nút "🔒 N" để hiện lại (kèm nhãn "Đợt 1 · Nhung · chờ phát/đã phát"); tuyến bị lọc hết gom vào mục gập "🔒 Đã có ở đợt khác", vẫn tick được.

## 1.14.1
- Hiện số km đoạn đường (📏) theo phần được giao: màn chọn tuyến khi tạo đợt (mỗi kiệt, mỗi tuyến = tổng các mục đang tick, đầu khối nhân viên = tổng km) và trang nhân viên (mỗi tuyến + mỗi mục). Giao 1 phần thì km tính theo tỉ lệ số tờ.

## 1.14.2
- Thêm điểm phát: ô nhân viên chia nhóm theo ca của Ngày phát (☀️ Sáng · 🌙 Chiều · 🔁 Cả ngày/Gãy · ⛔ Nghỉ/ST khác · ❔ Chưa có lịch) + dòng đếm người đã chọn, giống Roadshow.
- Cạnh tên có 📍 số buổi điểm phát trong tháng (mọi đợt); ít nhất xanh, nhiều nhất cam; trong nhóm bạn ít buổi lên trước.

## 1.15.0 — xếp người cho ca tập trung (Roadshow + Điểm phát)
- **Giờ ca 1–6** sửa ở Cài đặt (mặc định 07:30-09:00, 09:00-12:00, 12:00-15:00, 15:00-18:00, 18:00-21:00, 21:00-22:00). PG dùng giờ ghi trong lịch.
- Ô nhân viên (lưu kế hoạch roadshow, sửa roadshow, thêm điểm phát) xếp theo **giờ** của buổi: ✅ Rảnh đúng giờ · ⚠️ Chỉ rảnh một phần · 🔴 Trùng lịch khác (roadshow/điểm phát chồng giờ) · ⛔ Không trong ca/nghỉ · ❔ Chưa có lịch; ghi lý do cạnh tên. Lưu mà có người 🔴/⛔ thì hỏi lại.
- Số đếm gộp **📣 roadshow + 📍 điểm phát** trong tháng; nút **✨ Gợi ý người** (nhập số người cần): tự tick bạn đúng ca, không trùng, ít buổi nhất.
- **📅 Lịch tập trung theo tuần** (thẻ Roadshow + dưới Điểm phát): hàng = nhân viên, cột = T2…CN, ô = ca + các buổi; chuyển tuần ‹ ›.

## 1.15.1
- Roadshow (lưu kế hoạch + sửa): chạy ngoài giờ làm nên ô nhân viên chia theo **ca** của ngày đó, nhóm ưu tiên lên đầu (viền vàng): roadshow **trước 12:00** ưu tiên bạn **làm chiều**, sau 12:00 ưu tiên bạn **làm sáng**. Trùng giờ với roadshow/điểm phát khác vẫn ghi đỏ cạnh tên.
- ✨ Gợi ý người (roadshow): lấy nhóm ưu tiên → cùng ca → cả ngày/gãy → chưa có lịch; bỏ người nghỉ và người trùng lịch; ít buổi trước. Lưu mà có người nghỉ / trùng lịch thì hỏi lại.
- Điểm phát vẫn xếp theo giờ (rảnh đúng giờ / một phần / trùng / ngoài ca).

## 1.15.2
- Ghép phát chợ + roadshow cùng buổi (trước 12:00 = sáng): thêm roadshow → nhóm đầu "🤝 Đã có lịch phát chợ buổi sáng/chiều hôm đó"; thêm điểm phát → nhóm đầu "🤝 Đã có roadshow buổi … hôm đó". Không cần trùng giờ; chồng giờ thật thì vẫn báo trùng.
- ✨ Gợi ý người lấy nhóm 🤝 trước, rồi theo luật cũ (roadshow: ca ngược → cùng ca → cả ngày; điểm phát: rảnh đúng giờ → một phần).

## 1.15.3
- Sửa: trang nhân viên chỉ thấy đợt mới nhất. Giờ nhân viên thấy **mọi đợt còn việc của mình** (hạn chưa quá 30 ngày), đợt gần hạn ở trên, mỗi đợt 1 khối; đợt đã xong hết thì ẩn (không còn đợt nào thì hiện đợt mới nhất). Dữ liệu phát (`track`) tải cho tất cả các đợt đó.
- Ô tiến độ "Tờ rơi" và "Việc hôm nay" của nhân viên tính gộp các đợt.

## 1.15.4
- Trang nhân viên: menu dưới + ô tiến độ đổi thứ tự **Tuyến tờ rơi – Roadshow – Khảo sát** (đổi tên "Khu vực của tôi" → "Khảo sát"); thoát quản lý thì về Tuyến tờ rơi.
- Đầu trang nhân viên: dòng nhỏ "Khu vực phụ trách", dòng to = tên khu bạn đó phụ trách (nhiều khu thì cách dấu phẩy; chưa giao thì "Chưa giao khu").

## 1.15.5
- Trang nhân viên: bỏ thẻ "Việc hôm nay".
- 3 ô tổng ghi rõ: **Tờ rơi** % chung + từng đợt "Đợt 1: 0/200 tờ · 10 tuyến" + số chợ/điểm phát; **Roadshow** số buổi sắp tới + "RS 1 · 06:45 16/12" (tối đa 3 dòng); **Khảo sát** chưa giao thì "Chưa có".

## 1.15.6
- Trang nhân viên (Tuyến tờ rơi): hộp thông báo đổi thành **hộp đỏ nhấp nháy**: "⚠️ Bạn có N đợt tờ rơi, M lần roadshow gần tới hạn" (đợt còn việc + roadshow chưa chạy từ hôm nay), dòng nhỏ ghi hạn từng đợt. Máy bật "giảm chuyển động" thì không nháy.

## 1.15.7 – Điểm phát tập trung (trang NV)
- Đổi tiêu đề "Điểm phát của bạn" → "📍 Điểm phát tập trung".
- Chỉ hiện "⏰ ngày · tập trung từ HH:MM" (bỏ "phát đến").
- Đồng đội tách dòng riêng "👥 Đồng đội (N)", mỗi tên 1 thẻ cho dễ xem.

## 1.16.0 – Lịch công việc tuần
- Đổi "Lịch tập trung theo tuần" → "📅 Lịch công việc tuần".
- Chỉ hiện ngày có roadshow/điểm phát và NV có việc; ẩn ngày đã qua (xem tuần trước thì hiện đủ).
- Ô: ca tô màu (Sáng xanh lá, Chiều xanh dương, Cả ngày cam) + "📣 RS HH:MM" / "📍 tên điểm HH:MM". Cột "Số buổi".
- Nút "📋 Copy ảnh": html2canvas (cdnjs) chụp bảng kèm tiêu đề "ĐMX 07 Lê Văn Hiến · Lịch công việc …", copy vào bộ nhớ tạm; máy không cho copy thì hiện ảnh để nhấn giữ.

## 1.16.1 – Trang NV: tách khung từng đợt
- Mỗi đợt 1 khung viền màu (Đợt 1 vàng, 2 xanh dương, 3 xanh lá, 4 tím, 5 hồng, lặp lại); tên đợt cùng màu.
- Điểm phát tập trung gom 1 khung viền cam cuối trang, mỗi điểm ghi nhãn tên đợt.

## 1.16.2 – Trang NV: thẻ roadshow bố trí lại
- Khung viền: buổi sáng (trước 12:00) xanh lá, chiều xanh dương, đã chạy xám.
- Tiêu đề: "📍 Khu vực" + dòng "Tập trung HH:MM dd/mm".
- "👥 Chạy cùng (N)" dạng thẻ tên; "⏱ Dự kiến X phút (giờ–giờ) · Y km" (bỏ mái nhà).
- "Thứ tự đường" → "🛣 Gợi ý tuyến đường".

## 1.16.3 – Thẻ roadshow NV
- Dòng tiêu đề phụ: "Tập trung HH:MM dd/mm · Tốc độ xe N km/h" (tốc độ tô đỏ).
- "⏱ Dự kiến X phút - Y km".
- "Lịch của các bạn khác" thu gọn, bấm để mở (nhớ trạng thái khi trang vẽ lại).

## 1.16.4 – Tiến độ: Lịch công việc gọn
- Gom theo việc: mỗi việc 1 khung (tên · hạn · còn N ngày · trạng thái), viền trái theo mức gấp.
- Phát tờ / khảo sát: lưới ô nhỏ mỗi NV (tên + ca, thanh %, tuyến/tờ), % thấp lên đầu.
- Roadshow / điểm phát: 1 thanh % + danh sách NV.
- Việc đã xong thu vào "✓ Đã xong"; bỏ dòng ghi chú cuối.

## 1.16.5 – Menu quản lý
- Roadshow ra menu chính, nằm sau Tờ rơi (Bản đồ · Khảo sát · Tờ rơi · Roadshow · Tiến độ · Thêm). "Thêm" còn Nhân viên + Cài đặt.

## 1.16.6 – Tải code mới tự tải lại trang
- Bấm "🔄 Tải code mới ngay": xoá bộ nhớ đệm rồi tự mở lại trang (link web app lấy qua `appUrl`).
- Nếu trình duyệt chặn tự chuyển trang, hiện hộp "🔄 Tải lại trang" để bấm 1 lần.

## 1.17.0 – Khách hàng xin được khi phát tờ
- Trang NV: nút "🗺 Bản đồ" ở mỗi tuyến bỏ, thay bằng "📋 Khách a/b". Hộp nhập: SĐT, Tên, Nhu cầu (chọn nhóm hàng), ô "🏪 Khách sẽ ghé cửa hàng", ghi chú. Lưu kèm ngày, tuyến, đợt, khu, NV, GPS + khoảng cách tới tuyến.
- Rule: chỉ khách tick "sẽ ghé" mới tính. Cần ≥ % số tờ của tuyến (mặc định 10%, làm tròn lên; Cài đặt chung › "Khách cần xin mỗi tuyến", 0 = tắt). Chưa đủ thì tuyến không tính hoàn tất, hiện nhắc đỏ.
- SĐT kiểm định dạng VN, trùng thì báo, không tính thêm.
- Dữ liệu ở tab `lead` của Sheet, KHÔNG đồng bộ xuống máy NV (NV chỉ thấy khách mình nhập, SĐT che bớt). Số khách mỗi tuyến ghi vào `track.leadN`.
- Quản lý: Tiến độ › Khách hàng: lọc đợt/NV/trạng thái; tổng khách, khách/100 tờ, sẽ ghé, đã gọi, đã mua, doanh số; theo nhu cầu, theo khu/tuyến/NV; bản đồ GPS; danh sách sửa trạng thái (Mới/Đã gọi/Đã mua/Không mua), doanh số, sẽ ghé; xoá; xuất Excel.
- Hàm máy chủ mới: appLeadAdd, appLeadMine, appLeads, appLeadUpd, appLeadDel.

## 1.17.1 – Đo lường khách hàng
- 🔻 Phễu chuyển đổi: tờ đã phát → khách → sẽ ghé → đã gọi → đã mua → doanh số (khách/100 tờ, % mỗi bước, DS/1.000 tờ).
- 🏆 Xếp hạng khu / tuyến / NV: gồm cả nơi đã phát mà 0 khách; cột DS/1.000 tờ; đánh giá so với trung vị khách/100 tờ (≥1,3× "Nên phát lại", ≤0,7× "Kém hiệu quả", <50 tờ "Ít dữ liệu").
- 🗺 Bản đồ "Hiệu quả theo tuyến": tô màu tuyến theo đánh giá.
- Sửa lỗi bản đồ GPS khách không vẽ (trùng tên biến L).

## 1.17.2 – Tiến độ / Khách hàng: copy ảnh + sắp xếp, lọc bảng
- Mỗi bảng có nút "📋 Copy" ở góc: chụp riêng bảng đó (html2canvas), tiêu đề ảnh "ĐMX 07 Lê Văn Hiến · tên bảng · ngày", copy vào bộ nhớ tạm (không được thì hiện ảnh để nhấn giữ). Bảng có bản đồ thì không có nút.
- Bấm tiêu đề cột để sắp xếp (lần 1: số giảm dần / chữ A→Z, bấm lại đảo chiều, mũi tên ↑↓).
- Bảng từ 4 dòng có ô "🔍 Lọc trong bảng…". Sắp xếp + lọc giữ nguyên khi trang tự làm mới.

## 1.17.3 – Sửa nút Copy chụp thiếu
- Bảng có khung cuộn (max-height) bị cắt: ảnh giờ bỏ giới hạn chiều cao/cuộn, chụp đủ mọi dòng (bảng rất dài tự giảm độ nét để vừa).

## 1.17.4 – Sửa báo ảnh trùng sai
- Nguyên nhân (soát 1.288 ảnh thật): cả 34 ảnh bị báo trùng đều là CÙNG 1 file (md5 giống hệt), cùng NV, cùng tuyến/mục, cách nhau 7 giây–19 phút → máy tự up lại khi mạng chập chờn (máy chủ đã lưu nhưng điện thoại không nhận được trả lời), bản up lại bị so với chính bản đầu.
- Sửa: mỗi lần up gửi kèm mã hàng đợi `qid`; máy chủ gặp lại qid đó, hoặc cùng file + cùng NV + cùng mục, thì trả lại ảnh cũ (`again`), không tạo file mới, không báo trùng. Trang hiện "↩️ Ảnh này đã up rồi (tính 1 lần)".
- Vẫn báo trùng khi: ảnh giống ảnh của NV khác, hoặc dùng lại ảnh cho tuyến/mục khác.

## 1.18.0 — Bố cục lại trang Khách hàng + menu "Khách của tôi" cho NV
- Tiến độ › Khách hàng: phần đầu là bộ lọc (đợt, NV, trạng thái, Hôm nay / 7 ngày / Tất cả) + 6 số tổng. Dưới có 3 thẻ con: 📇 Danh sách · 📊 Hiệu quả (phễu + xếp hạng NV/khu/tuyến) · 🗺 Bản đồ.
- Danh sách: cột "Nhân viên" riêng (chấm màu, bấm để lọc), ô tìm tên/SĐT/NV/tuyến, nút Gọi · Zalo · SMS. Trên điện thoại hiện dạng thẻ. Hiện ghi chú NV ghi sau khi gọi.
- Menu NV "Khách của tôi" (`appLeadMy`): NV xem đủ SĐT khách mình nhập (không lưu trên máy), gọi/Zalo/SMS, bấm "✅ Đã gọi" và ghi chú (`appLeadCall`, chỉ khách của chính NV). Đã mua / doanh số vẫn do quản lý nhập.

## 1.18.1 — Ô "Đã gọi" dạng checkbox, menu NV sang phải, sửa SMS
- "Khách của tôi": ô ☑ Đã gọi, tick thì hỏi xác nhận; bấm nhầm bỏ tick được trong 60 phút (`appLeadCall` với `called:false`), quá 60 phút khoá 🔒.
- Menu "Khách của tôi" nằm ngoài cùng bên phải.
- Nút Gọi / SMS mở bằng `target="_top"` (trong khung GAS link sms: bị chặn).

## 1.18.2 — Đổi hạn đợt không cần chia lại tuyến
- Tờ rơi › Đợt phát › "Sửa / chia lại": thêm nút "📅 Chỉ lưu tên & ngày (giữ tuyến)". Chỉ ghi name/start/deadline, tuyến và nhân viên giữ nguyên.

## 1.19.0 — Sắp lại trang quản lý
- Tab đầu tiên **Hôm nay**: số việc quá hạn, việc hôm nay, tờ đã phát hôm nay, khách mới hôm nay; danh sách việc quá hạn (mọi đợt), việc hôm nay, 3 bạn phát tờ chậm nhất, ai đã phát gì hôm nay. Bản đồ chuyển vào **Thêm › Bản đồ**.
- Bỏ "đợt đang xem" dùng chung: Lịch công việc, Hôm nay, Nhân viên tính **gộp mọi đợt còn hạn hoặc quá hạn chưa xong** (đợt hạn trong 30 ngày). Máy quản lý tải kết quả phát của các đợt đó. Màn nào cần 1 đợt thì có ô chọn đợt riêng (Tiến độ, Theo dõi phát).
- Bấm tên / ô nhân viên ở Hôm nay, Tiến độ, Khách hàng → mở việc của bạn đó ở thẻ Nhân viên (`goNV`).
- **Theo dõi phát = màn duyệt**: lọc nhanh Chờ duyệt / Chưa phát xong / Làm lại / Đã duyệt + chọn NV. Mỗi tuyến hiện ảnh, 📍 xa tuyến, ảnh trùng/cũ, số khách; nút **✅ Đạt** / **↩️ Làm lại** (ghi lý do, lưu `track.rv`). Nhập tay gập trong "✏️ Nhập tay / sửa số liệu".
  - Làm lại: tuyến tính lại "Đang phát"; NV thấy hộp đỏ + lý do trên tuyến, bấm "✅ Đã làm lại xong" → về Chờ duyệt.
- **Roadshow**: "Sắp chạy" lên đầu, nút "+ Tạo roadshow" mới mở form; "Đã chạy" gập lại. Form và Bản đồ chỉ hiện các khu của shop, khu khác gập trong "Khu khác ngoài địa bàn".
- Đợt phát: cột % đã phát + số tuyến xong, nhãn **Quá hạn**; ô số NV ghi "tờ". Khảo sát: tên phụ trách tự xuống dòng.
- Khách hàng: trạng thái mới **"Sai số / không nghe"** (máy chủ nhận `sai`); bảng **📞 Khách gọi được** theo NV (% gọi được, dưới 70% tô đỏ).

### App trên điện thoại (1.21.0)
- App độc lập: https://nguyenmhuutho-bot.github.io/danam/toroi/app/ (`toroi/app/index.html`). Trang tải giao diện `toroi/gas/Index.html` từ GitHub Pages, gọi máy chủ GAS qua `doPost` (POST `{fn:"appXxx",args}` → `{ok,r|error}`), giả lập `google.script.run`. Chạy toàn màn hình, có logo, không bị màn trắng như khi mở trang GAS ở chế độ web app.
- Lần đầu (quản lý): mở `…/toroi/app/?setup=1`, dán link GAS /exec → ra link `?g=ID` gửi nhân viên. Link GAS không lưu trong repo.
- Cài: mở link bằng Safari › Chia sẻ › Thêm vào MH chính (để BẬT "Mở dưới dạng ứng dụng web").
- GAS phải triển khai cho "Bất kỳ ai" truy cập (không cần đăng nhập Google).
- IPA (`toroi/ios/`, workflow `toroi-ios`): tạm dừng, máy Mac của GitHub không nhận việc.

### 1.22.0
- Tiến độ › Báo cáo tuần: 🎯 Mục tiêu tháng (tờ, khách, buổi roadshow; vạch "nên đạt tới hôm nay", thanh đỏ = chậm; cũng hiện ở Hôm nay) + 📋 Bảng điểm tháng mỗi NV (đúng hạn, ảnh đúng chỗ, gọi được, trừ điểm làm lại).
- Telegram "Nhắc NV chưa hoạt động" (chọn giờ ở Cài đặt › Hệ thống): ai có việc tới hạn/quá hạn mà từ 0h chưa làm gì.
- Cài đặt › Hệ thống: nút "📲 Copy link cài app".

### 1.21.0
- `doPost` + `appReload` cho app điện thoại (GitHub Pages).

### 1.20.0 — Quản lý tổng quan hơn
- Roadshow (quản lý): 4 số tháng (đã chạy, sắp chạy, quá giờ/làm lại, km) + 4 mục Danh sách · Lịch tuần · Tạo mới · Thống kê. Thẻ gọn bấm mở: ✅ Đạt / ↩️ Làm lại / ✓ Đánh dấu đã chạy / ✏️ Sửa (có ghi chú) / Xoá. Thứ tự: quá giờ → hôm nay → sắp tới → chờ duyệt. Thống kê: số buổi mỗi người trong tháng, khu lâu chưa chạy.
- Nhân viên thấy khung đỏ "Làm lại" + lý do trên roadshow và điểm phát; làm xong thì vào lại Chờ duyệt.
- Điểm phát: duyệt Đạt / Làm lại ở Theo dõi phát (có ảnh, số ảnh xa điểm, trùng).
- Hôm nay: "💤 Có việc nhưng chưa hoạt động" + "🕑 Hoạt động hôm nay" (cập nhật tuyến, ảnh up, roadshow).
- Tiến độ › Báo cáo tuần: chọn tuần, tổng tờ/tuyến/điểm/khách/roadshow so với tuần trước, xếp hạng NV, Copy ảnh, nút gửi Telegram. Tự gửi Telegram mỗi Chủ nhật vào giờ tổng kết ngày.
- Báo sáng Telegram thêm "⚠️ Quá hạn chưa xong" (đợt quá hạn theo NV, roadshow quá ngày).

### 1.19.1 — Trang nhân viên gọn hơn trên điện thoại
- Thẻ tuyến: tên tuyến 1 dòng riêng (không còn bẻ từng chữ), nhãn trạng thái + nút "📋 Khách" xuống dòng dưới.
- Mỗi mục (mặt đường, kiệt): tên + số tờ/ảnh ở trên, hàng nút UP · Chỉ đường · Sửa ở dưới. Điểm phát: tên đồng đội xếp nối nhau.
- Đầu trang ghi "Khu phụ trách" (không bị cắt); ô "Chưa có" dùng chữ thường thay chữ số.
