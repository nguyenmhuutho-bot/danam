# Quy chuẩn thông báo — App 58250 (anh chốt 21/12)

Áp dụng cho MỌI tin: tin tự động, nhắc việc, báo cáo, tin ADMIN gửi (tin ADMIN soạn được viết tự do).

## 1. Nguyên tắc chung
- Người gửi luôn ghi: **58250 - AI**.
- Kênh duy nhất: thông báo của app (đẩy điện thoại + hộp thư trong app). Không Telegram, LINE, NTFY.
- **Việc ai nấy nhận.** NV chỉ nhận tin về chính mình, cộng Tin chung. Leader nhận tin về nhiệm vụ hôm nay và về bản thân. Trưởng ca nhận tin về ca mình. ADMIN nhận tất cả.
- Không gửi tin "đã làm xong" cho quản lý. Chỉ báo khi **trễ, sai hoặc cần duyệt**.
- Gọi NV bằng tên app, giọng nhắc nhẹ. VD: "Huy (118), còn 30 phút nộp Share sáng nhé".
- Không emoji, không viết hoa cả câu, không ký tự trang trí.

## 2. Bốn mức tin
| Mức | Khi nào | Đẩy điện thoại | Giờ im lặng 22:30–07:00 |
|---|---|---|---|
| **Khẩn** | Phải xử lý trong 15 phút | Có tiếng, 15 phút nhắc lại đến khi xử lý | Vẫn đẩy |
| **Cần làm** | Có hạn chót / cần duyệt | Có tiếng | Giữ lại, 07:00 gửi |
| **Báo cáo** | Để nắm tình hình | Im lặng | Giữ lại, 07:00 gửi |
| **Thông tin** | Tin chung, lịch mới | Im lặng | Giữ lại, 07:00 gửi |

Web app trên iPhone không đổi được tiếng chuông, nên chỉ có 2 kiểu: có tiếng / im lặng.

**Các tin Khẩn:**
- Khách khiếu nại
- Tổng tiền NV giữ > 20 tr lúc 22:00
- Script CVQL ngừng chạy > 15 phút
- Mất kết nối Facebook / Zalo
- NV báo nghỉ đột xuất trong ngày

## 3. Bảy nhóm (thay 24 loại cũ)
| Nhóm | Gồm loại cũ |
|---|---|
| Việc hằng ngày | sang, chieu, vesinh, rem, nhac, pgs, summary (phần việc) |
| Việc định kỳ | dk, Phân công (lich → `/#pcm`), roadshow |
| Tiền & đơn | quy, cvql |
| Nhân sự | lich, nghi, vp, gn, pwreq, gopy |
| Khách hàng | chat |
| Báo cáo | bc4, summary, tt, bc |
| Hệ thống | err, watch, test |
| *(Tin chung)* | msg, tb, dangbai |

ADMIN bật/tắt nhóm cho NV. NV không tự tắt được.

## 4. Ai nhận gì
| Người | Nhận |
|---|---|
| NV / PG | Việc của mình (nhắc, trễ, vi phạm, lịch, khiếu nại, tiền mình giữ, đơn mình được gán) + Tin chung. Ngày OFF vẫn nhận Tin chung. |
| Leader trực MXH | + Tin nhắn khách, Share / TikTok của cả nhóm (trong ngày trực) |
| Leader 8NTTT | + Vệ sinh, hình ảnh của cả nhóm (trong ngày được giao) |
| Trưởng ca | + Tiền, đơn giao, NV trễ việc trong ca mình |
| ADMIN | Tất cả + Báo cáo + Hệ thống |

Tin Tiền & đơn gửi: NV liên quan + Trưởng ca đang ca + ADMIN.

## 5. Mẫu một tin
| Phần | Giới hạn | Nơi hiện |
|---|---|---|
| **Tiêu đề** | ≤ 40 ký tự, dạng `Nhóm · Vấn đề · số` | Điện thoại + app |
| **Tóm tắt** | ≤ 90 ký tự: ai · cái gì · hạn chót | Điện thoại + app |
| **Chi tiết** | Danh sách, số liệu, vòng tròn | Chỉ trong app |
| **Nút** | Tối đa 2 | Trong app |

Cách viết:
- Tiền: `28,4 tr`.
- Giờ: `15:00`.
- Ngày: `T2 22/12`.
- Tên ngắn: `Huy (118)`.
- Đếm: `3 NV`, `5 đơn`.

Nút:
- NV: **Mở việc** · **Đã xong**
- Quản lý: **Nhắc** · **Xem chi tiết**

## 6. Nhắc, gộp, xác nhận, lưu
- **Nhắc việc NV**: 30 phút trước hạn, rồi đúng giờ hạn. Hai lần rồi dừng, sau đó chỉ báo quản lý.
- **Gộp tin cho quản lý**: nhiều người cùng một việc thì gộp 1 tin. VD "Trễ việc · Share sáng · 5 NV".
- **NV nhận đủ mọi tin**, không giới hạn số tin mỗi ngày.
- **Đã nắm**:
  - Tin ADMIN soạn mặc định bắt bấm Đã nắm, ADMIN tắt được.
  - Tin tự động mặc định bắt bấm Đã nắm: lịch tuần mới, vi phạm / ghi nhận.
- **Đã xong**: việc đã xử lý (đơn đã gán, tiền đã nộp, khách đã trả lời…) thì tin giữ lại, gạch ngang, gắn nhãn "Đã xong".
- **Lưu**: tin thường 30 ngày; báo cáo và vi phạm 12 tháng.

## 7. Danh mục tin (mẫu chuẩn)
| Tin | Mức | Người nhận | Tiêu đề | Tóm tắt |
|---|---|---|---|---|
| Nhắc trước hạn | Cần làm | NV | `Share sáng · còn 30 phút` | `Huy (118), nhớ nộp Share sáng trước 09:30 nhé` |
| Đến hạn chưa làm | Cần làm | NV | `Share sáng · đến hạn` | `Huy (118), Share sáng hết hạn lúc 09:30, bạn nộp ngay nhé` |
| Trễ việc (gộp) | Cần làm | QL theo nhiệm vụ | `Trễ việc · Share sáng · 5 NV` | `Huy (118), Lý, Hà… quá hạn 09:30` |
| PG chưa có đơn | Cần làm | PG + QL | `Bán hàng · chưa có đơn` | `Hà, đã 15:00 mà chưa có đơn hôm nay` |
| Việc định kỳ | Cần làm | Người được giao | `Định kỳ · Kiểm kê` | `Huy (118), phần của bạn: nhóm Tủ lạnh · hạn 17:00` |
| Phân công | Cần làm | Người được giao | `Phân công · trực MXH hôm nay` | `Huy (118), hôm nay bạn trực BCNB - MXH, hạn 21:00` |
| Kiểm quỹ | Cần làm | NV + TC + ADMIN | `Kiểm quỹ · 3 NV giữ 28,4 tr` | `Huy 12 tr · Lý 9,4 tr · Hà 7 tr — nộp trước 22:15` |
| Tiền > 20 tr | **Khẩn** | TC + ADMIN | `Khẩn · tiền giữ 24,6 tr` | `Tổng tiền NV giữ lúc 22:00 vượt 20 tr` |
| Đơn chưa gán | Cần làm | TC + ADMIN | `Đơn giao · 5 đơn chưa gán` | `Sớm nhất 14:00 · NVBH: Huy (118)` |
| CVQL ngừng | **Khẩn** | ADMIN | `Khẩn · CVQL ngừng 18 phút` | `Máy chạy script không gửi tín hiệu từ 15:42` |
| Khách chờ | Cần làm | Người trực | `Khách · Nguyễn Lan chờ 6 phút` | `"Máy lạnh 1 HP còn hàng không ạ?"` |
| Khách khiếu nại | **Khẩn** | Người trực + TC + ADMIN | `Khẩn · khách khiếu nại` | `Nguyễn Lan: "Giao trễ 2 ngày chưa thấy…"` |
| Lịch tuần mới | Thông tin · Đã nắm | Mọi người | `Lịch · tuần 22/12 đã có` | `Huy (118), xem ca của bạn tuần này` |
| Nhắc đăng ký lịch | Cần làm | NV chưa đăng ký | `Lịch · nhắc đăng ký OFF` | `Huy (118), khoá đăng ký lúc 08:00 T6` |
| Báo nghỉ đột xuất | **Khẩn** | TC + ADMIN | `Khẩn · Huy (118) nghỉ hôm nay` | `Lý do: ốm · ca 2–4 trống người` |
| Vi phạm / ghi nhận | Cần làm · Đã nắm | NV + ADMIN | `Vi phạm · trễ Share sáng` | `Huy (118), ghi lỗi ngày 21/12. Khiếu nại trong app nếu chưa đúng` |
| Kết quả khiếu nại | Thông tin | NV | `Khiếu nại · được chấp nhận` | `Huy (118), lỗi ngày 21/12 đã huỷ` |
| Yêu cầu mật khẩu | Cần làm | ADMIN | `Mật khẩu · Huy (118) xin đặt lại` | `Bấm để duyệt` |
| Góp ý mới | Thông tin | ADMIN | `Góp ý · từ Huy (118)` | 90 ký tự đầu góp ý |
| Mất kết nối | **Khẩn** | ADMIN | `Khẩn · Zalo OA mất kết nối` | `Vào Hệ thống › Zalo để kết nối lại` |
| Tin ADMIN | Tự chọn | Theo chọn | Tự do | Tự do |

## 8. Báo cáo
Mọi báo cáo theo một thứ tự: **Kết luận 1 dòng → Số chính → Vấn đề → Việc cần làm.**

Khi đẩy lên điện thoại, báo cáo chỉ có chữ. Mở trong app thì hiện **vòng tròn số liệu** (% đúng hạn, % doanh số). Không còn báo cáo đầu ngày. NV không nhận báo cáo riêng; số liệu doanh số và thi đua NV tự xem ở Số liệu.

### Kết ngày — 22:05 (ADMIN + Trưởng ca)
- Tiêu đề: `Kết ngày 21/12 · đúng hạn 92%`
- Nội dung 5 dòng:
  1. Điểm ngày: đúng hạn 92% (23/25 việc)
  2. Việc sai: Share chiều 2 NV, Vệ sinh 1 khu
  3. Tiền · đơn: 3 NV giữ 12,4 tr · 0 đơn chưa gán
  4. Khách: 18 khách, chờ lâu nhất 12 phút, chốt 2
  5. Doanh số: lũy kế 78% · cần 45 tr/ngày
- Trong app: vòng Đúng hạn · vòng Doanh số + danh sách chi tiết từng dòng.

### Tuần — T2 07:30 (cho tuần trước)
- Tiêu đề: `Tuần 15–21/12 · đúng hạn 89% (▲3%)`
- Nội dung: đúng hạn so với tuần trước · top 3 / bét 3 chuyên cần · vi phạm · doanh số tuần · khách.
- Trong app: vòng Đúng hạn, vòng Doanh số, cột 7 ngày.

### Tháng — ngày 1, 07:30 (cho tháng trước)
- Tiêu đề: `Tháng 12 · DS 96% target`
- Nội dung: doanh số / target · thi đua ST · chuyên cần top / bét · vi phạm theo loại · việc cần sửa tháng tới.
- Trong app: vòng Doanh số, vòng Chuyên cần, so sánh với tháng trước.

## 9. Việc cần sửa code — đã làm ở bản 4.14.0 (21/12)
1. Thêm `level` (khan | lam | bc | tt) và `group` cho từng loại tin trong `kinds.js`; gộp các loại trùng.
2. `notify()`:
   - ép người gửi "58250 - AI";
   - kiểm độ dài tiêu đề và tóm tắt;
   - đẩy im lặng tin Báo cáo / Thông tin;
   - giữ lại tin không Khẩn trong 22:30–07:00 (`b4_hold`);
   - nhắc lại tin Khẩn mỗi 15 phút.
3. Viết lại tiêu đề và nội dung mọi tin theo mục 7 (chat, lich, b4, cvql, vipham, phancong, pgsales, v3…).
4. Người nhận theo nhiệm vụ: Leader theo Phân công hôm nay, Trưởng ca theo ca.
5. Gộp tin trễ cho quản lý; nhắc NV 2 lần.
6. Đã nắm mặc định bật; nhãn "Đã xong" gạch ngang.
7. Dọn tin: thường 30 ngày, báo cáo và vi phạm 12 tháng.
8. Dời báo cáo tuần sang T2 07:30, báo cáo tháng sang ngày 1 lúc 07:30; bỏ báo cáo đầu ngày.
9. Màn báo cáo trong app có vòng tròn số liệu.
