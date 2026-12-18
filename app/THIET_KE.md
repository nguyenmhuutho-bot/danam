# Thiết kế app "1896 Công việc" bản mới (chốt với anh 18/12/2026)

Làm thẳng vào app (NV chưa dùng). Giữ hiệu ứng nút cũ (#438 Lưu/Gửi, #041 thanh khoét lõm, #447 sáng/tối, #435 toast, #032 up ảnh). Áp chuẩn UI/UX Pro Max (`.claude/skills/ui-ux-pro-max`):
nút ≥ 44 điểm, chữ nhỏ nhất 12px, ô nhập 16px, chữ xám đủ tương phản 4.5:1, icon nét SVG đồng bộ (bỏ emoji làm icon), tôn trọng "Giảm chuyển động".

## Chung
- Tông TRẮNG tối giản, nhấn xanh ĐMX `#1F6FEB` + vàng nhấn phụ (huy hiệu, chuỗi ngày, pháo giấy). Chế độ tối: đen xám kiểu iPhone. Mặc định theo máy, công tắc #447 ở đầu trang.
- Font Be Vietnam Pro.
- Logo: trong app dùng `public/logo-t.png` (nền trong suốt). Icon màn hình chính: logo trên nền xanh ĐMX (`icon-180/192/512.png`).
- Hiệu ứng nhiều, mượt kiểu iPhone: ô nảy khi bấm, lưới hiện lần lượt, thư mục phóng ra từ đúng ô, bảng trượt có đà, số đếm chạy.
- Kéo xuống làm mới: logo 1896 xoay theo tay.
- Mất mạng: dải "Đang mất mạng", ảnh chờ gửi giữ lại, có mạng tự gửi tiếp.
- Âm thanh: "ting" khi hoàn tất, chuông 2 hồi tin khẩn; tắt được trong menu tài khoản.
- Lần đầu mở bản mới: hướng dẫn 3 bước (Công việc → Thông báo → Góp ý), bỏ qua được.

## Đăng nhập
- Giữ hiệu ứng. Nền trắng + 2 vệt sáng xanh/vàng mờ trôi chậm, khung kính trắng, nút xanh ĐMX. Câu chúc mỗi ngày.
- Màn chào sau đăng nhập: ảnh phóng ra, "Xin chào, Nhung — Hôm nay N việc" + câu chúc, ~1 giây.

## Đầu trang
- Trắng: ảnh đại diện (mặc định logo) + "Chào, tên" + công tắc sáng/tối. BỎ chuông.
- Cuộn xuống: thu thành thanh mỏng mờ kính dính trên cùng.
- Bấm ảnh đại diện → menu: đổi ảnh, dùng logo, thông báo máy này, âm thanh, đổi mật khẩu, đăng xuất.

## Thanh dưới (giữ hiệu ứng #041)
Công việc (icon cặp) · Thông báo (chuông, số tin) · Dashboard (biểu đồ) · Chat (đợt 4, chỉ ADMIN/Leader/NV đang trong giờ ca theo LLV) + nút tròn trắng nhỏ Góp ý (bong bóng chat) tách bên phải.

## Công việc
- Trên cùng: thẻ tiến độ hôm nay gọn (vòng tiến độ "3/4", việc sắp tới hạn; bấm → mở việc còn thiếu). Sắp hết hạn: ô lắc nhẹ + đếm ngược, cam → đỏ khi trễ. Đủ 4/4: pháo giấy to + "Xuất sắc hôm nay" + chuỗi ngày 🔥 (hiện nhỏ cạnh tên ở Tổng hợp).
- Lưới 3 cột, ô trắng bo góc, icon nét trên nền pastel, số đỏ góc ô + vòng tiến độ quanh icon. Thứ tự cố định:
  Truyền thông · Vệ sinh · Ca làm việc · Tổng hợp · Tờ rơi · Roadshow · Khu vực phụ trách · (CV Leader) · (Tạo thông báo · Quản trị — ADMIN). Ô chưa có: mờ + "Sắp có".
- Bấm ô → kiểu THƯ MỤC iPhone (khung nổi giữa màn, nền mờ) chứa ô con. Bấm ô con → BẢNG TRƯỢT từ dưới lên (thanh nắm, 2 nấc nửa/full, kéo xuống đóng, nền sau mờ + thu nhỏ). Màn lớn (Tổng hợp, Tạo thông báo, Quản trị, Sơ đồ VS) = bảng trượt gần full.
- Truyền thông: Share sáng · Share chiều · TikTok. Hoàn tất → pháo giấy → tự đóng → ô ✓ xanh.
- Vệ sinh: Báo cáo vệ sinh · Sơ đồ vệ sinh (phóng to 2 ngón, khu của mình sáng lên).
- Ca làm việc: trước mắt XEM ca tuần của mình + cả nhóm, đọc (chỉ đọc) file Drive "58250 - QL LLV"; cũng dùng cho Chat (NV trực ca) và gửi tin theo ca. Đăng ký ca: anh bổ sung sau. Khu vực phụ trách = khu dân cư phát tờ rơi (sắp có). Tờ rơi, Roadshow: sắp có.
- Tổng hợp (mọi NV xem): mỗi NV 1 hàng to (ảnh, tên, 🔥, 4 chấm trạng thái); bấm hàng → bảng chi tiết + ảnh. ADMIN + Leader có nút "Nhắc".
- ADMIN: ô Truyền thông/Vệ sinh = xem tiến độ cả nhóm + ảnh + Nhắc.
- Leader (= quyền "ADMIN 1" cũ đổi tên, bỏ công tắc TT riêng): vẫn làm việc như NV + ô CV Leader gồm Đăng bài Fanpage (sắp có) · Nhắc NV chưa làm · Giao việc nhanh (hạn chót giờ; công tắc "Cần ảnh" từng việc, ảnh lưu Google Drive).
- Quản trị cũ: đợt này chỉ bọc vào bảng trượt.
- Ảnh: lưới nhỏ → bấm phóng to kiểu Photos, vuốt ngang/xuống.

## Thông báo
- NV: 2 mục Cần làm · Đã xong (giữ 30 ngày). MỌI tin có ✓ Hoàn tất; mở tin = đã xem. Tin nhắc tự động tự hoàn tất khi NV làm xong việc. Không trả lời tin (phản hồi dùng Góp ý).
- ADMIN (và Leader với tin mình gửi): trên mỗi tin "✓ 12/19 · 👁 17/19"; bấm → bảng 3 nhóm Chưa xem · Đã xem · Đã hoàn tất (giờ) + nút nhắc lại.
- Soạn tin: công tắc 🚨 Khẩn, hẹn giờ gửi, mẫu tin, kèm ảnh, gửi theo ca (sáng/chiều từ LLV).
- Tin thường đến khi đang mở app: đảo kiểu Dynamic Island thả từ trên, bấm nở to xem + ✓ Hoàn tất.
- Tin khẩn: khung đỏ phủ giữa màn (rung nhẹ, ⚠ nhấp nháy), phải bấm Đã hiểu/Hoàn tất; chưa hoàn tất thì nhắc lại mỗi 15 phút (khung + đẩy); gửi cả LINE/Telegram nếu bật.

## Dashboard
Khung biểu đồ dạng xương lấp lánh + "Sắp có" (anh bổ sung số liệu sau).

## Góp ý
NV chọn có tên / ẩn danh, 4 loại (Công việc · Hàng hóa/trưng bày · Khách hàng · App/khác), kèm ảnh. ADMIN nhận đẩy + số đỏ trên nút, xem danh sách Mới/Đang xử lý/Đã xử lý, trả lời → NV nhận đẩy + thấy trong nút Góp ý (ẩn danh: chỉ máy gửi thấy).

## Đợt sau
- Đợt 4 Chat: gộp tin nhắn Fanpage FB (Graph API, miễn phí; cần Meta duyệt app). Zalo OA thêm khi anh chấp nhận gói trả phí.
- Đợt 5 Bot: chuyển các câu lệnh bot LINE từ GAS 58250 sang app; Telegram dùng chung bộ lệnh. Token nhập ở Cài đặt (hiện chưa nhập, công tắc gửi LINE/Telegram đang tắt).
