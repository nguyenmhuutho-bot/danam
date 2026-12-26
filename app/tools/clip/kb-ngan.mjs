// Bản 1 phút (anh chốt 26/12: giọng nam, đọc nhanh gấp đôi, ~1 phút, chức năng dễ hiểu thì chỉ lướt). Cách viết như kb-nv.mjs
import fs from 'fs'; import { phang } from './kb-nv.mjs';
const H = (h, loi, cham, r) => ({ h, loi: [].concat(loi), cham: !!cham, r });
export const NGAN = [{ ma: 'nv', vai: 'Nhân viên', ten: '3 việc cần biết', mo: ['Nhân viên cần biết 3 việc trên app {58250|năm tám hai năm không}.'], ds: ['Bật thông báo', 'Nhận triển khai', 'Hoàn tất công việc'], muc: [
  { ten: 'Bật thông báo', canh: [
   H('p:home', 'Một, bật thông báo. Mở app từ biểu tượng ngoài *màn hình chính*.', 1),
   H('p:yc_ios', 'Bấm *Bật thông báo*.', 1),
   H('p:hoi', 'Điện thoại hỏi thì chọn *Cho phép*.', 1),
   H('p:caidat', 'Lỡ chặn rồi thì vào Cài đặt điện thoại, mục Thông báo, bật lại cho app.', 1)] },
  { ten: 'Nhận triển khai', canh: [
   H('p:line_han', 'Hai, nhận triển khai. Quản lý gửi trong nhóm {LINE|lai}, có ghi giờ hạn.'),
   H('p:line_nut', ['Đọc hết rồi bấm *Đã nắm*.', 'Nhắn {OK|ô kê} hay thả tim đều không tính.'], 1),
   H('p:dn_ok', 'Hiện chữ *Đúng hạn* là xong.')] },
  { ten: 'Hoàn tất công việc', canh: [
   H('a:viec.2', 'Ba, hoàn tất công việc. Việc xếp theo giờ hạn, chữ đỏ là quá hạn.'),
   H('a:share.1', 'Bấm vào việc cần làm, ví dụ *Share sáng*.', 1),
   H('a:share.2', 'Chọn ảnh bài đã share, app tự gửi.', 1),
   H('a:tiktok.3', 'TikTok thì dán link, bấm *Hoàn tất*.', 1),
   H('a:vs.3', 'Vệ sinh thì tick đủ từng mục rồi chụp ảnh.', 1),
   H('a:cca.2', 'Tới lượt Cuối ca thì chọn đủ từng việc, gửi trước {22:30|22 giờ 30}.'),
   H('p:tin_mo', 'Việc Quản lý giao nằm trong Thông báo, làm xong cũng bấm *Hoàn tất*.', 1),
   H('p:tt_2', 'Hiện *Đã hoàn tất* là app đã ghi nhận.')] },
  { ten: 'Các tính năng khác', canh: [
   H('a:q_bg.1', 'Báo giá, bảo hành, in popup, tờ rơi, kiểm kê, xem ca, đăng ký {OFF|óp} đều nằm ở mục *Công cụ*.', 0, [13, 340, 364, 362]),
   H('p:home_nv', 'Quên cách làm thì bấm *dấu hỏi* ở đầu trang, app chỉ từng bước.', 1, [282, 5, 56, 55])] }],
  ket: { ten: 'Ghi nhớ', ds: ['28/12: bắt đầu làm thử', '01/01/2027: tính thật', 'Quên cách làm: bấm dấu ?'], loi: ['{28/12|28 tháng 12} bắt đầu làm thử, {01/01|1 tháng 1} tính thật nhé.'] } }];
for (const V of NGAN) { const C = phang(V, 'nv'); fs.writeFileSync(V.ma + '.json', JSON.stringify(C, null, 1)); console.log(V.ma, C.flatMap(c => c.loi).length, 'câu', C.flatMap(c => c.loi).map(x => x.d).join(' ').length, 'chữ'); }
