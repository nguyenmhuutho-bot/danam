// Bản 1 phút (anh chốt 26/12: giọng nam, đọc nhanh gấp đôi, ~1 phút, chức năng dễ hiểu thì chỉ lướt). Cách viết như kb-nv.mjs
import fs from 'fs'; import { phang } from './kb-nv.mjs';
const H = (h, loi, cham, r) => ({ h, loi: [].concat(loi), cham: !!cham, r });
export const NGAN = [{ ma: 'nv', vai: 'Nhân viên', ten: '3 việc cần nhớ', mo: ['Các con vợ ơi! App mới của Anh, nhớ cho Anh 3 việc thôi.'], ds: ['Bật thông báo', 'Nhận triển khai', 'Hoàn tất công việc'], muc: [
  { ten: 'Bật thông báo', canh: [
   H('p:home', 'Một, bật thông báo. Mở app từ *màn hình chính* nha.', 1),
   H('p:yc_ios', 'Hiện cái này thì bấm *Bật thông báo* cho Anh.', 1),
   H('p:hoi', 'Rồi chọn *Cho phép*, đừng có từ chối Anh.', 1),
   H('p:caidat', 'Lỡ từ chối rồi thì vào *Cài đặt* bật lại.', 1)] },
  { ten: 'Nhận triển khai', canh: [
   H('p:line_han', 'Hai, Anh triển khai gì trong nhóm {LINE|lai} thì đọc cho kỹ.'),
   H('p:line_nut', ['Đọc xong bấm *Đã nắm*, đúng giờ nha.', 'Thả tim cho Anh thì vui, nhưng không tính.'], 1)] },
  { ten: 'Hoàn tất công việc', canh: [
   H('a:viec.2', 'Ba, làm xong việc. Thấy *màu đỏ* là trễ rồi đó, làm trước đi.'),
   H('a:share.2', 'Share bài xong thì gửi *ảnh* lên đây.', 1),
   H('a:tiktok.3', 'Quay TikTok xong thì dán *link* vào.', 1),
   H('a:vs.3', 'Dọn vệ sinh thì *tick cho đủ*, rồi chụp ảnh.', 1),
   H('a:cca.2', 'Cuối ca thì gửi trước *{22:30|22 giờ 30}*, rồi hãy về.'),
   H('p:tin_mo', 'Anh giao việc gì thì vào Thông báo, làm xong bấm *Hoàn tất*.', 1),
   H('p:tt_2', 'Hiện *Đã hoàn tất* là Anh vui rồi.')] },
  { ten: 'Các tính năng khác', canh: [
   H('a:q_bg.1', 'Còn mấy món đồ nghề khác nằm hết trong *Công cụ*.', 0, [13, 340, 364, 362]),
   H('p:home_nv', 'Quên thì bấm *dấu hỏi*, đừng hỏi Anh nữa nha.', 1, [282, 5, 56, 55])] }],
  ket: { ten: 'Nhớ nha!', ds: ['28/12: bắt đầu làm thử', '01/01/2027: tính thật'], loi: ['{28/12|28 tháng 12} làm thử, qua {01/01|1 tháng 1} là tính thật đó.'] } }];
const DAU = NGAN[0].muc.slice(0, 2), KET = NGAN[0].ket;
NGAN.push({ ma: 'pg', vai: 'PG', ten: '3 việc cần nhớ', mo: ['Các con vợ ơi! App mới của Anh, nhớ cho Anh 3 việc thôi.'], ds: NGAN[0].ds, muc: [...DAU,
  { ten: 'Hoàn tất công việc', canh: [
   H('a:viec.2', 'Ba, làm xong việc. Việc nào gần *tới giờ* thì làm trước.'),
   H('a:bh.1', 'Bán được đơn nào thì vào *Bán hàng* khoe đơn đó.', 1),
   H('a:bh.5', 'Chọn nhân viên, máy, giá, rồi bấm *Lưu*.', 1),
   H('a:share.2', 'Share bài xong thì gửi *ảnh* lên đây.', 1),
   H('a:tiktok.3', 'Quay TikTok xong thì dán *link* vào.', 1),
   H('a:nv_vs.3', 'Dọn vệ sinh thì *tick cho đủ*, rồi chụp ảnh.', 1),
   H('p:pg_tin', 'Anh giao việc gì thì vào Thông báo, làm xong bấm *Hoàn tất*.', 1),
   H('p:pg_tt2', 'Hiện *Đã hoàn tất* là Anh vui rồi.')] },
  { ten: 'Các tính năng khác', canh: [
   H('a:pgca.3', 'Ca tuần sau thì chọn trước *{8:00|8 giờ} sáng Chủ nhật*.', 1),
   H('a:pgca.1', 'Còn mấy món đồ nghề khác nằm hết trong *Công cụ*.', 0, [13, 262, 364, 212]),
   H('p:home_pg', 'Quên thì bấm *dấu hỏi*, đừng hỏi Anh nữa nha.', 1, [282, 5, 56, 55])] }],
  ket: KET });
NGAN.push({ ma: 'ld', vai: 'Leader', ten: 'Tới lượt Leader', mo: ['Các con vợ ơi! Hôm nay ai làm Leader, nghe Anh dặn nè.'], ds: ['Leader ngày', 'Leader hình ảnh', 'Gửi báo cáo'], muc: [
  { ten: 'Leader ngày', canh: [
   H('p:ln_chip', 'Một, Leader ngày. Thấy *huy hiệu* này là tới lượt rồi đó.'),
   H('p:ln_dong', 'Bấm vào *đây* để coi việc phải làm.', 1),
   H('p:ln_l1', 'Mail thì xử lý cho hết, rồi gửi *ảnh hộp thư*.', 1),
   H('p:ln_chat', 'Khách nhắn *Facebook, Zalo* thì trả lời hết, đừng để khách chờ.', 1),
   H('p:ln_l3', 'Đăng bài truyền thông xong thì bấm *Xong*.', 1)] },
  { ten: 'Leader hình ảnh', canh: [
   H('p:lh_dong', 'Hai, Leader hình ảnh. Hai con vợ làm chung *1 bảng* nha.', 1),
   H('p:lh_h4', 'Chụp đủ *4 khu*: quầy, điện thoại, gia dụng, điện máy.', 0, [13, 176, 364, 422]),
   H('p:lh_h6', 'Thấy *chỗ sai* thì nhắc sửa liền, rồi bấm Xong.', 1),
   H('p:lh_team', 'Coi giùm Anh *ảnh vệ sinh* cả team.', 1),
   H('p:lh_dat', 'Sạch đẹp thì bấm *Đã đạt*.', 1),
   H('p:lh_dat', 'Chưa sạch thì bấm nút này, ghi *tên bạn đó*.', 1, [14, 576, 177, 48])] },
  { ten: 'Gửi báo cáo', canh: [
   H('p:lh_h6', 'Ba, gửi báo cáo. Việc nào chưa làm thì bấm *Chưa*, ghi lý do cho Anh.', 1, [216, 451, 146, 44]),
   H('p:lh_gui', 'Đủ hết rồi thì bấm *Gửi báo cáo*.', 1),
   H('p:lh_gui', 'Hết ca *30 phút* là hết hạn, đừng để Anh nhắc.', 0, [13, 174, 362, 132])] },
  { ten: 'Quyền của Leader', canh: [
   H('a:ld_nhac.1', 'Làm Leader là có quyền nha: *nhắc việc, giao việc*, thêm bài share.', 0, [13, 340, 364, 118])] }],
  ket: { ten: 'Nhớ nha!', ds: ['Có huy hiệu là tới lượt bạn', 'Hạn: 30 phút sau khi hết ca', '01/01/2027: gửi trễ là tính lỗi'], loi: ['Từ {01/01|1 tháng 1}, gửi trễ là Anh tính lỗi đó nha.'] } });
const BIA = { nv: ['p:home_nv', ['#1D4ED8','#0B1B3F'], '3 việc phải nhớ', 'Nhân viên'], pg: ['p:home_pg', ['#C2410C','#431407'], '3 việc phải nhớ', 'PG'], ld: ['p:lh_dat', ['#A16207','#422006'], 'Leader ngày · Leader hình ảnh', 'Leader'] };
for (const V of NGAN) { [V.bia, V.mau, V.vai, V.ten] = BIA[V.ma]; const C = phang(V, V.ma); fs.writeFileSync(V.ma + '.json', JSON.stringify(C, null, 1)); console.log(V.ma, C.flatMap(c => c.loi).length, 'câu', C.flatMap(c => c.loi).map(x => x.d).join(' ').length, 'chữ'); }
