// Bản 1 phút (anh chốt 26/12: giọng nam, đọc nhanh gấp đôi, ~1 phút, chức năng dễ hiểu thì chỉ lướt). Cách viết như kb-nv.mjs
import fs from 'fs'; import { phang } from './kb-nv.mjs';
const H = (h, loi, cham, r) => ({ h, loi: [].concat(loi), cham: !!cham, r });
export const NGAN = [{ ma: 'nv', vai: 'Nhân viên', ten: '3 việc cần nhớ', mo: ['Nhân viên nhớ 3 việc trên app {58250|năm tám hai năm không}.'], ds: ['Bật thông báo', 'Nhận triển khai', 'Hoàn tất công việc'], muc: [
  { ten: 'Bật thông báo', canh: [
   H('p:home', 'Một, bật thông báo. Mở app từ *màn hình chính*.', 1),
   H('p:yc_ios', 'Bấm *Bật thông báo*.', 1),
   H('p:hoi', 'Rồi chọn *Cho phép*.', 1),
   H('p:caidat', 'Lỡ chặn thì bật lại trong *Cài đặt* điện thoại.', 1)] },
  { ten: 'Nhận triển khai', canh: [
   H('p:line_han', 'Hai, nhận triển khai trong nhóm {LINE|lai}.'),
   H('p:line_nut', ['Đọc xong bấm *Đã nắm* trước giờ hạn.', 'Nhắn {OK|ô kê} không tính.'], 1)] },
  { ten: 'Hoàn tất công việc', canh: [
   H('a:viec.2', 'Ba, hoàn tất công việc. Việc *màu đỏ* là quá hạn, làm trước.'),
   H('a:share.2', 'Share bài thì gửi *ảnh*.', 1),
   H('a:tiktok.3', 'TikTok thì dán *link*.', 1),
   H('a:vs.3', 'Vệ sinh thì *tick đủ* rồi chụp ảnh.', 1),
   H('a:cca.2', 'Cuối ca thì gửi trước *{22:30|22 giờ 30}*.'),
   H('p:tin_mo', 'Việc được giao thì vào Thông báo, bấm *Hoàn tất*.', 1),
   H('p:tt_2', 'Hiện *Đã hoàn tất* là xong.')] },
  { ten: 'Các tính năng khác', canh: [
   H('a:q_bg.1', 'Các tính năng khác nằm ở mục *Công cụ*.', 0, [13, 340, 364, 362]),
   H('p:home_nv', 'Quên cách làm thì bấm *dấu hỏi*.', 1, [282, 5, 56, 55])] }],
  ket: { ten: 'Ghi nhớ', ds: ['28/12: bắt đầu làm thử', '01/01/2027: tính thật'], loi: ['{28/12|28 tháng 12} làm thử, {01/01|1 tháng 1} tính thật.'] } }];
for (const V of NGAN) { const C = phang(V, 'nv'); fs.writeFileSync(V.ma + '.json', JSON.stringify(C, null, 1)); console.log(V.ma, C.flatMap(c => c.loi).length, 'câu', C.flatMap(c => c.loi).map(x => x.d).join(' ').length, 'chữ'); }
