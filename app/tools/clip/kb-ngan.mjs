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
const DAU = NGAN[0].muc.slice(0, 2), KET = NGAN[0].ket;
NGAN.push({ ma: 'pg', vai: 'PG', ten: '3 việc cần nhớ', mo: ['Bạn nhớ 3 việc trên app {58250|năm tám hai năm không}.'], ds: NGAN[0].ds, muc: [...DAU,
  { ten: 'Hoàn tất công việc', canh: [
   H('a:viec.2', 'Ba, hoàn tất công việc. Việc gần *giờ hạn* thì làm trước.'),
   H('a:bh.1', 'Bán được đơn nào, vào *Bán hàng* nhập đơn đó.', 1),
   H('a:bh.5', 'Chọn nhân viên, máy, giá rồi bấm *Lưu*.', 1),
   H('a:share.2', 'Share bài thì gửi *ảnh*.', 1),
   H('a:tiktok.3', 'TikTok thì dán *link*.', 1),
   H('a:nv_vs.3', 'Vệ sinh thì *tick đủ* rồi chụp ảnh.', 1),
   H('p:pg_tin', 'Việc được giao thì vào Thông báo, bấm *Hoàn tất*.', 1),
   H('p:pg_tt2', 'Hiện *Đã hoàn tất* là xong.')] },
  { ten: 'Các tính năng khác', canh: [
   H('a:pgca.3', 'Chọn ca tuần sau trước *{8:00|8 giờ} sáng Chủ nhật*.', 1),
   H('a:pgca.1', 'Các tính năng khác nằm ở mục *Công cụ*.', 0, [13, 262, 364, 212]),
   H('p:home_pg', 'Quên cách làm thì bấm *dấu hỏi*.', 1, [282, 5, 56, 55])] }],
  ket: KET });
NGAN.push({ ma: 'ld', vai: 'Leader', ten: 'Tới lượt Leader', mo: ['Tới lượt Leader thì làm gì?'], ds: ['Leader ngày', 'Leader hình ảnh', 'Gửi báo cáo'], muc: [
  { ten: 'Leader ngày', canh: [
   H('p:ln_chip', 'Một, Leader ngày. Có *huy hiệu* này là tới lượt bạn.'),
   H('p:ln_dong', 'Bấm vào *Cuối ca Leader ngày*.', 1),
   H('p:ln_l1', 'Xử lý hết mail rồi gửi *ảnh hộp thư*.', 1),
   H('p:ln_chat', 'Trả lời hết khách *Facebook, Zalo*, cũng gửi ảnh.', 1),
   H('p:ln_l3', 'Truyền thông mạng xã hội xong thì bấm *Xong*.', 1)] },
  { ten: 'Leader hình ảnh', canh: [
   H('p:lh_dong', 'Hai, Leader hình ảnh. Hai bạn làm chung *1 bảng*.', 1),
   H('p:lh_h4', 'Chụp *4 khu*: quầy, điện thoại, gia dụng, điện máy.', 0, [13, 176, 364, 422]),
   H('p:lh_h6', 'Nhắc các bạn sửa *chỗ sai*, rồi bấm Xong.', 1),
   H('p:lh_team', 'Xem *ảnh vệ sinh* cả team đã nộp.', 1),
   H('p:lh_dat', 'Ảnh tốt thì bấm *Đã đạt*.', 1),
   H('p:lh_dat', 'Chưa đạt thì ghi tên bạn đó.', 1, [14, 576, 177, 48])] },
  { ten: 'Gửi báo cáo', canh: [
   H('p:lh_h6', 'Ba, gửi báo cáo. Việc chưa làm được thì bấm *Chưa*, ghi lý do.', 1, [216, 451, 146, 44]),
   H('p:lh_gui', 'Đủ việc thì bấm *Gửi báo cáo*.', 1),
   H('p:lh_gui', 'Hạn gửi là *30 phút* sau khi hết ca.', 0, [13, 174, 362, 132])] },
  { ten: 'Quyền của Leader', canh: [
   H('a:ld_nhac.1', 'Leader được nhắc, giao việc và *thêm bài share*.', 0, [13, 340, 364, 118])] }],
  ket: { ten: 'Ghi nhớ', ds: ['Có huy hiệu là tới lượt bạn', 'Hạn: 30 phút sau khi hết ca', '01/01/2027: gửi trễ là tính lỗi'], loi: ['Từ {01/01|1 tháng 1}, gửi trễ là tính lỗi.'] } });
for (const V of NGAN) { const C = phang(V, V.ma); fs.writeFileSync(V.ma + '.json', JSON.stringify(C, null, 1)); console.log(V.ma, C.flatMap(c => c.loi).length, 'câu', C.flatMap(c => c.loi).map(x => x.d).join(' ').length, 'chữ'); }
