# Kế hoạch app 58250 bản 4 (anh chốt 19/12)

Mục tiêu: quản lý không phải đi hỏi — mỗi việc có người làm, có hạn, có bằng chứng; app tự nhắc, tự ghi lỗi, tự báo cáo.

## Quản lý (ADMIN)
- Trang chính, từ trên xuống: **Việc sai** (mỗi dòng 1 nút xử lý: Nhắc / Gán / Duyệt; không có gì thì 1 dòng "Mọi việc đúng hạn") → **4 số kinh doanh** (doanh số ngày / target, luỹ kế tháng / target, PG hôm nay, top 3 / bét 3 NV) → công cụ điều hành.
- Mỗi thông tin chỉ xuất hiện 1 lần. Icon 1 màu navy; đỏ chỉ dùng cho việc sai.
- Báo cáo tự động: 07:30 đầu ngày · 22:00 cuối ngày · tối CN tổng kết tuần · ngày cuối tháng tổng kết tháng.

## Kiểu giao diện (anh chọn 19/12)
- QL: thẻ KPI + biểu đồ (kiểu app ngân hàng): thẻ lớn Doanh số tháng (số, thanh tiến độ, cần X/ngày, biểu đồ nhỏ 7 ngày) → 2 thẻ nhỏ Ngày / Việc → Việc sai = thẻ đỏ trượt ngang (mỗi thẻ 1 nút xử lý) → Top / bét.
- NV/PG: thẻ việc lớn "Việc cần làm ngay" (đếm ngược + nút Chụp ảnh nộp) + dòng số tháng (DS / hạng / chuyên cần) → dòng thời gian việc trong ngày theo giờ (xong thì mờ) → Sắp tới (việc định kỳ).
- Thanh dưới 4 tab: Hôm nay · Thông báo · Số liệu · Tôi.
- Gu anh: TƯƠNG PHẢN CAO, RÕ RÀNG (chữ đậm, số to, nền/viền dứt khoát, đạt chuẩn tương phản WCAG AAA cho chữ chính). Thiết kế đợt 1 dùng skill ui-ux-pro-max + frontend-design.
- ĐỒNG BỘ LIỀN MẠCH: 1 bộ màu, font, bo góc, icon, nút cho MỌI màn (kể cả trang nhúng Tờ rơi, Bán hàng PG, Dashboard, bảng trượt); chuyển màn mượt, không chớp trắng.
- Màn đăng nhập phải tinh tế: hiện bị lệch xuống dưới + viền trắng trên cùng (thanh trạng thái iPhone) → căn giữa, tràn màu tới mép trên (safe-area, status bar trong suốt).

## Nhắc việc + vi phạm + chuyên cần
- Nhắc 3 bậc: trước hạn 30' nhắc NV → trễ báo Leader trong ngày → trễ quá 1 giờ báo Quản lý.
- Tự ghi vi phạm luôn: nộp quá hạn hoặc không nộp = 1 lỗi (OFF / đã báo nghỉ không tính). NV muốn huỷ thì khiếu nại.
- Điểm chuyên cần = % việc đúng hạn; bảng xếp hạng CÔNG KHAI theo tuần + tháng; tối CN báo top 3 tuần.

## Chi tiết đã chốt (đợt 2–3)
- Chuyên cần = % việc đúng hạn − 5 điểm mỗi vi phạm (kể cả tác phong). Hậu quả chỉ là điểm + ghi tab ViPham + báo cáo (phạt thế nào anh tự quyết ngoài app).
- Thưởng: huy hiệu + vinh danh top 3 tuần/tháng, chuỗi ngày đúng hạn.
- Giờ hạn việc hằng ngày: giữ như cài đặt hiện tại của app.
- Kiểm quỹ tự động: 15 phút sau mỗi giờ kết ca (12:00, 15:00, 18:00, 21:00, 22:00), chỉ xét NV vừa hết ca.
- Báo cáo 07:30 (gửi QL): doanh số hôm qua + cần bán/ngày, việc định kỳ hôm nay.
- Top / bét NV: theo % đạt target doanh số riêng từng NV.

- Báo cáo cuối ngày: việc đúng hạn / trễ + tên, doanh số ngày (+PG), tiền + đơn còn tồn, việc ngày mai.
- Tổng kết tuần (tối CN) + tháng: bảng chuyên cần + vi phạm, doanh số so target, NV cần nhắc nhở, hiệu quả tờ rơi / roadshow.
- GỬI THEO CA: báo cáo + tin cho QL / Trưởng ca chỉ gửi khi người đó đang trong ca (đọc lịch); ngoài ca thì giữ lại, gửi đầu ca kế tiếp. Báo cáo cuối ngày gửi người trong ca lúc đóng ca, không cố định 22:00.

- Tin gửi ngay kể cả ngoài ca (Khẩn): NV báo nghỉ đột xuất, tiền giữ quá lớn sau giờ đóng ca (trên 20 triệu), script CVQL ngừng trong giờ làm.
- Tab Thông báo chia nhóm (có số chưa đọc). QL: Khẩn · Cần xử lý (trễ, khiếu nại, đổi giờ ca, đơn chưa gán) · Báo cáo · Tiền & đơn (kiểm quỹ, gán đơn, CVQL) · Tin chung (thông báo, lịch, phân công). NV: Việc của tôi · Tin chung.

- PG: thẻ việc có thêm nút "Nhập đơn" + số đơn hôm nay; có ca mà 15:00 chưa có đơn = việc trễ.
- Tab Số liệu của NV: số của mình + bảng xếp hạng (chuyên cần, % target) CÓ hiện số của người khác để thi đua.

## Ghi nhận NV (tác phong, đồng phục, điện thoại, thái độ KH…)
- Chỉ QL + Trưởng ca ghi. Nút "Ghi nhận" (trang Hôm nay / hồ sơ NV): chọn NV → lỗi có sẵn (anh sửa danh sách) → ảnh tuỳ chọn → mức Nhắc nhở (lưu, chưa tính lỗi) hoặc Vi phạm (ghi lỗi, trừ chuyên cần).
- Yêu cầu khắc phục tuỳ chọn (VD 15 phút, cần ảnh): NV bấm Đã khắc phục + ảnh → QL duyệt; quá hạn → tự thành vi phạm.
- Cùng 1 lỗi bị nhắc LẦN 2 trong tháng → tự ghi vi phạm.
- Riêng tư: chỉ NV đó + QL thấy; chỉ ảnh hưởng điểm chuyên cần. Làm ở đợt 2.

## Nhân viên + PG (chung giao diện)
- Đầu trang: ca hôm nay + việc tiếp theo + nút làm ngay; 1 dòng nhỏ: doanh số tháng / target · hạng doanh số · hạng chuyên cần.
- Bên dưới: việc trong ngày xếp theo giờ hạn, xong thì gạch.
- Việc mới: nộp tiền cuối ca = theo kiểm quỹ tự động (script kiểm sau giờ kết ca từng NV; còn giữ → nhắc; 30' sau còn giữ → ghi lỗi + báo QL). NV không phải bấm.
- Leader trong ngày (trực MXH + 8NTTT): nhận báo trễ bậc 2, xem việc cả nhóm, nhắc + giao việc.

## Thanh dưới
Hôm nay · Thông báo · Số liệu (Dashboard + xếp hạng chuyên cần) · Tôi (lịch, vi phạm, góp ý, tài khoản; QL có thêm Quản lý).

## Việc định kỳ
- Mẫu chung, Quản lý + Trưởng ca tạo/sửa trong app: chu kỳ (tuần / tháng / ngày chọn), ai làm, chia phần, bằng chứng (ảnh trước/sau, checklist, nhập số), hạn, báo trước tối hôm trước. Cùng luật nhắc 3 bậc / lỗi / chuyên cần.
- Ai làm: chọn từng việc — tự xoay vòng, hoặc toàn bộ. "Toàn bộ" chọn khi tạo: chỉ ai có ca ngày đó, hoặc tất cả kể cả OFF.
- Toàn bộ cùng làm: anh đặt danh sách khu (VS kính) / ngành hàng (kiểm kê), app chia đều, mỗi người nộp phần mình. Kiểm kê có chênh lệch → báo QL ngay.
- Mẫu tạo sẵn: Tổng VS kính (tuần), Kiểm kê (tháng), Đợt tờ rơi + Roadshow.
- Tờ rơi + Roadshow: GIỮ trang hiện có (tuyến, bản đồ); mỗi đợt phát / buổi roadshow tự thành việc trong danh sách hôm nay của NV (hạn, nhắc, lỗi, chuyên cần). Khách tiếp cận theo dõi đến đơn: NV nhập khách (tên, SĐT, khu) → khách mua thì bấm Đã mua + mã đơn → báo cáo khu / buổi nào ra đơn.

## Dự báo cuối tháng
- Từ doanh số luỹ kế: "cần bán thêm X / ngày" cho siêu thị, từng ngành hàng, từng NV; hiện ở trang QL (ô số kinh doanh) và dòng số của NV.
- Số ngành hàng lấy từ ẢNH báo cáo (anh up như Dashboard, Gemini đọc). Chưa làm: chấm giờ vào ca, đơn giao trễ, khiếu nại khách, CTKM, kèm NV mới.

## LINE (app chính của anh)
- Đã có nhóm siêu thị + bot (đang chạy trên GAS cũ: đăng nhắc + tổng kết vào nhóm, trả lời lệnh).
- Dựng sẵn bot trên app (webhook Cloudflare, mã kênh nhập ở Cài đặt app, không qua chat); app ổn định mới chuyển webhook từ GAS sang.
- NV nộp việc qua LINE hoặc app: gửi ảnh cho bot → bot hỏi việc gì → bấm chọn → app ghi nhận (trả lời = không tốn hạn mức tin).
- Bot trả lời lệnh như bot cũ (đọc danh sách lệnh từ code GAS trên Drive, không commit).
- KHÔNG đăng báo cáo 07:30 / 22:00 vào nhóm LINE. Báo cáo + tên người trễ chỉ gửi Quản lý (thông báo app). Không checklist mở/đóng ca.
- Nhắc từng NV qua thông báo app (không giới hạn); LINE gói miễn phí giới hạn tin chủ động.

## Script CVQL
- Máy tính mở trang Điều phối suốt giờ làm. Không lưu mật khẩu công ty lên máy chủ. Script im quá 15 phút → app báo Quản lý.

## Sơ đồ vệ sinh (chuyển từ GAS, anh chốt 19/12)
- TÁCH HẲN khỏi Sheet: sơ đồ (lưới ô, khu, tên khu), người phụ trách, tiêu chí đều lưu và sửa trong app (D1/kv `vs_map`). Không đọc Sheet nữa.
- Chép 1 lần lúc chuyển: bố cục + tiêu chí từ Sheet "1896 - LAYOUT" (LAYOUT A2:R29 + MÔ TẢ CV); người phụ trách lấy từ bản lưu tạm sơ đồ cũ trên máy anh; thiếu khu nào anh gán tay.
- Sửa sơ đồ trong app (QL): lưới ô, chạm ô đầu + ô cuối = khoanh khu (hình chữ nhật) → đặt tên, chọn người, chọn nhóm tiêu chí; gộp / tách / xoá khu; khu chung (không ai phụ trách). Sửa nhóm tiêu chí (3 chung + nhóm riêng).
- NV: sơ đồ, khu của mình tô nổi → tick đủ tiêu chí mới được chụp ảnh nộp. Nằm trong dòng thời gian bản 4.
- QL/Trưởng ca: sơ đồ cả ST tô màu theo trạng thái (xong · trễ · chưa làm · trống · khu chung), bấm khu xem người, ảnh, giờ.
- Người phụ trách nghỉ (OFF / báo nghỉ): KHÔNG giao thay, khu trống chỉ ghi vào báo cáo cuối ngày. Khu hay trễ / bỏ sót trong tháng vào báo cáo tuần/tháng.

## Thứ tự làm (mỗi đợt anh duyệt ảnh mẫu trước)
1. Giao diện mới: Quản lý, NV/PG, thanh dưới.
2. Nhắc 3 bậc + tự ghi vi phạm + chuyên cần + việc định kỳ.
3. Kiểm quỹ theo ca + cảnh báo script im lặng + 4 báo cáo + theo dõi khách đến đơn + dự báo cuối tháng theo ngành hàng.
