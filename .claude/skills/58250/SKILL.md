---
name: "58250"
description: "Sổ tay làm việc của app 58250 (Điện Máy Xanh 07 Lê Văn Hiến) và các dự án trong repo danam. Mở TRƯỚC khi trả lời, sửa hay tra bất cứ phần nào của app: triển khai bản mới, D1, bot LINE, tin nhắn khách và bot Facebook/Zalo, máy chạy MWG (gán đơn, xếp ca, phép, chấm công, kiểm quỹ, tiện ích Chrome), Số liệu, Event, thông báo, nhắc việc, lịch, phân công, vệ sinh, share, TikTok, cuối ca, kiểm kê, Quỹ ST, VPP, công nợ, báo giá, bảo hành, popup giá, VTB, Jobcard, cam kết, tờ rơi, roadshow, bán hàng PG, phiếu mua hàng, đăng bài Fanpage. Dùng cả khi anh chỉ báo lỗi hoặc gửi ảnh chụp màn hình app mà không nhắc tên skill."
---
# Sổ tay app 58250

## Bước 1: đọc đúng phần
Mở tệp khớp với việc đang làm (việc dính nhiều phần thì mở đủ). Không chắc nằm ở đâu thì `grep -n "<tên nút, tên hàm, kv>" .claude/skills/58250/*.md`.

| Việc | Tệp |
|---|---|
| Triển khai, D1, migration, tốc độ, giảm lượt đọc | `trien-khai.md` |
| Bot LINE: hiểu câu, thẻ, Đã nắm, hướng dẫn NV | `bot-line.md` |
| Tin nhắn khách, bot Facebook/Zalo, bình luận Fanpage | `tin-khach.md` |
| Script CVQL, tiện ích Chrome, điền lịch và phép lên MWG, chấm công, kiểm quỹ, giữ tiền | `may-mwg.md` |
| Số liệu, đọc ảnh, thi đua, Event, so sánh tuần, ảnh báo cáo | `so-lieu.md` |
| Trang Hôm nay, menu, thanh dưới, ô tìm, hướng dẫn "?", cài app, copy hình | `giao-dien.md` |
| Thông báo, nhắc việc, gom tin, theo dõi tin | `thong-bao.md` |
| Lịch, ca, OFF, xếp ca, phân công, quyền, đăng nhập, vi phạm, cam kết, kèm cặp, thêm/nghỉ NV | `nhan-su.md` |
| Share, bài gấp, TikTok, livestream PG, vệ sinh, thay giá, cuối ca, việc định kỳ, miễn việc | `viec-hang-ngay.md` |
| Kiểm kê, Quỹ ST, VPP, Sổ nhắc việc, popup giá, công nợ, báo giá, bảo hành, VTB, Kế hoạch, Jobcard, Phiếu mua hàng, Quy trình, Nhà mới (combo) | `cong-cu.md` |
| Tờ rơi, roadshow | `to-roi.md` |
| Bán hàng PG | `ban-hang-pg.md` |
| GAS: Đăng bài Fanpage, Phiếu mua hàng cũ, kiểm kê cũ | `gas-cu.md` |

Các dòng ghi theo số bản và ngày. **Hai dòng trái nhau thì bản mới hơn đúng**, bất kể dòng nào nằm trước. Chữ "bên trên", "bên dưới", "mục 4.x" có thể chỉ sang tệp khác: dùng grep. Ghi chú có thể cũ hơn mã, nên xem lại mã trước khi sửa.

## Sửa và triển khai app
1. `git fetch origin main && git merge origin/main`, rồi mới chọn số bản và số migration (nhiều phiên cùng làm).
2. Sửa mã. Tăng `VERSION` trong `app/src/index.js`; đổi tệp trong `public/` thì tăng cả `?v=` trong `index.html`.
3. Thử (bảng dưới). Đổi giao diện thì chụp màn điện thoại, xem cả nền sáng lẫn tối.
4. Có migration thì chạy TRƯỚC khi triển khai, cách làm trong `trien-khai.md`.
5. `cd app && ./scripts/deploy_tructiep.sh <D1_ID>`. Mã D1 lấy từ API Cloudflare `/accounts/<id>/d1/database`, tên `dmx58250`; không ghi mã này vào repo. Sửa `liff.html` thì triển khai thêm `app/nam`.
6. Mở `/api/boot` xem đúng số bản, thử lại đúng chỗ vừa sửa.
7. Ghi chú vào tệp ở bảng trên, commit, push nhánh làm việc và `main` ngay.

| Sửa phần | Chạy thử, phải "Đạt cả" |
|---|---|
| Bot LINE | `node app/tools/thu-line.mjs` |
| Biên bản vi phạm 4 bậc | `thu-bienban.mjs` |
| Bot tin nhắn khách | `node app/tools/thu-bot.mjs`, tăng `BOT_VER` |
| Script CVQL | `node app/tools/thu-cvql.cjs <tệp script>` |
| Phép | `thu-phep.mjs`, `thu-mwgphep.cjs` |
| Lịch từ MWG, luật Leader ngày | `thu-lich.mjs` |
| Xếp ca tự động | `thu-xepca.mjs` |
| Cập nhật lịch lên MWG (`mwgtu.js`) | `thu-mwgca.cjs` |
| So sánh tuần, đạt số từng ngày | `thu-tuan.mjs` |
| Thay giá | `thu-thaygia.mjs` |
| Livestream PG | `thu-live.mjs` |
| Thống kê bán hàng PG | `thu-pgs.mjs` |
| Phiếu mua hàng | `thu-pmh.mjs`, `thu-mwgmail.cjs` |
| Quy trình, tiện ích đọc link công ty | `thu-quytrinh.mjs` |
| Nhà mới (combo) | `thu-nhamoi.mjs` |
| Kèm cặp / Jobcard / thôi nhắc | `thu-kem.mjs` / `thu-jobcard.mjs` / `thu-lap.mjs` |
| Roadshow độc lập | `thu-rsd.mjs` |
| CV Vùng / ảnh truyền thông gửi Vùng | `thu-cvv.mjs` / `thu-ttvung.mjs` |
| Báo cáo ngày Truyền thông Tết | `thu-bctet.mjs` |
| Hộp thư, số đỏ thông báo | `thu-hopthu.mjs`, `thu-demtin.mjs` |
| Giao diện có trong hướng dẫn "?" | `app/tools/hd/kiem.sh`, xem `giao-dien.md` |

## Bot LINE hiểu sai hoặc cần thêm câu
1. Đọc kv `line_la` (300 câu anh nhắn gần nhất, `kq` = việc bot đã hiểu); bot im thì đọc `line_loi` trước.
2. Câu hiểu sai: thêm vào đúng dòng `KHO` (`src/line/kho.js`) và 1 dòng vào `app/tools/line-de.mjs`.
3. Việc mới thì sửa thêm `HELP` và câu mở đầu trong `le.js`. Không thêm lại AI, không thêm nút ra lệnh trên thẻ.
4. `node app/tools/thu-line.mjs` đạt cả rồi triển khai. Không nhắn thử vào nhóm thật.

## Thêm chức năng mới: đừng sót
- Quản lý: 1 dòng `T(...)` trong `mnGroups()` + `tileGo`/`qlGo`. NV, PG: `tiles()`, và `MN_AN` (overview.js) + `G` trong `mnAnSheet`. PG có được thấy không thì hỏi anh nếu chưa rõ.
- Việc của NV: 1 khối trong `gom()` của `viec.js`, không thêm dòng riêng ở trang Hôm nay.
- Tin nhắc: loại tin ở `kinds.js`, thêm `lap` và `gom` cho `notify()`; quản lý phải xử lý thì thêm vào `qlGrp`.
- Link `/#…`: khai đủ 3 chỗ trong `app3.js` (`openHash`, `hashId`, chỗ đọc `location.hash`).
- Có mã đơn, SĐT khách: thêm nguồn vào `src/tim.js`, tự lọc quyền ở máy chủ.
- Việc giao theo tên: thêm vào `/api/nv/do` và `/api/nv/nghi`. Bảng số từng người: lọc bằng `maHien`.
- Bảng, danh sách: thêm `data-cp` để có nút copy hình. Bài hướng dẫn: `hd-bai.js`, tăng `HD_V`.
- Mỗi lượt gọi tối đa 50 truy vấn D1; không đọc cả bảng trong cron.

## Ghi chú sau khi làm xong
Ghi vào tệp đúng phần, KHÔNG ghi vào `CLAUDE.md`. Sửa thẳng dòng cũ nếu luật đã đổi, đừng để hai luật trái nhau. Mỗi ý 1–3 câu: anh chốt gì, tệp hoặc hàm nào, bẫy nào đã gặp. Không ghi khoá, mật khẩu, link sheet, SĐT, tên khách: repo công khai.
