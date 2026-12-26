// Clip từng chức năng trong menu, kiểu vui TikTok, xưng "Anh" gọi "các con vợ" (anh yêu cầu 26/12: ngắn, trọng tâm, dễ nhớ; giọng Minh Đức, tốc độ 1.25, nghỉ rõ giữa câu). node kb-menu.mjs → <ma>.json
import fs from 'fs'; import { phang } from './kb-nv.mjs';
const H = (h, loi, cham, r) => ({ h, loi: [].concat(loi), cham: !!cham, r }), CA2 = 'Nhân viên và PG', V = (ma, vai, ten, mo, ds, canh, ket, keu) => ({ ma, vai, ten, mo: [mo], ds, muc: [{ ten, canh }], ket: { ten: 'Nhớ nha!', ds: ket, loi: [].concat(keu) } });
export const MENU = [
 V('m-bg', 'Nhân viên', 'Báo giá', 'Các con vợ ơi! Khách hỏi báo giá, đừng ngồi ghi tay nữa nha!', ['Điền khách, máy, giá', 'Gửi qua Zalo', 'App nhắc gọi lại khách'], [
  H('a:q_bg.1', 'Vào Công cụ, bấm *Báo giá* cho Anh.', 1), H('a:q_bg.3', 'Rồi bấm nút *màu xanh* này để tạo mới.', 1), H('a:q_bg.4', 'Số điện thoại, *tên khách*. Đừng có ghi là anh đẹp trai nha.'), H('a:q_bg.5', 'Tên máy, *giá bán*, *giá sau giảm*, điền cho đủ.'),
  H('a:q_bg.6', 'Có *khuyến mãi* thì chọn, giấu làm chi.', 1), H('a:q_bg.7', 'Nhìn lại *tổng tiền*, thiếu một số không là Anh khóc đó.', 1), H('a:q_bg.8', 'Tờ báo giá đẹp như thế này đây.'), H('a:q_bg.9', 'Bấm gửi, chọn *Zalo*, là khách nhận được liền.', 1),
  H('a:q_bg.10', ['Khách im re hả? Hôm sau app nhắc các con vợ gọi lại.', 'Mua hay không mua, nhớ bấm vào *đây*.'], 1)],
  ['Soát giá trước', 'Gửi khách sau'], 'Nhớ nha các con vợ: soát giá trước, gửi khách sau!'),
 V('m-pbh', 'Nhân viên', 'Bảo hành khách', 'Các con vợ ơi! Bán xong đừng quên khách nha, gửi khách cái bảo hành.', ['Chụp phiếu bán hàng', 'App ra ảnh bảo hành', 'Gửi Zalo cho khách'], [
  H('a:q_pbh.1', 'Vào Công cụ, bấm *Bảo hành khách*.', 1), H('a:q_pbh.2', 'Chụp cái *phiếu bán hàng*, chụp rõ nha, đừng run tay.', 1), H('a:q_pbh.3', 'Phiếu mờ quá thì bấm *Nhập tay*.', 1), H('a:q_pbh.4', 'Coi lại số điện thoại với *tên khách*.'), H('p:pbh_sp', 'Coi luôn tên máy, bảo hành *mấy tháng*.'),
  H('a:q_pbh.7', 'Xong thì bấm nút *màu vàng*.', 1), H('p:pbh_anh', 'Khách nhận tấm ảnh này, nhìn là *tin liền*.'), H('p:pbh_zalo', 'Bấm nút này, app mở Zalo của khách, *dán ảnh* vô là xong.', 1)],
  ['Khách gọi lại: gõ SĐT là ra phiếu', '30 ngày đầu: app nhắc hỏi thăm'], 'Khách gọi lại thì gõ số điện thoại, phiếu hiện ra liền.'),
 V('m-pop', CA2, 'In popup giá', 'Các con vợ ơi! Quầy mà thiếu bảng giá là khách đi ngang luôn đó!', ['Chụp bảng giá', 'Kiểm lại giá', 'Bấm In'], [
  H('a:q_pop.1', 'Vào Công cụ, bấm *In popup giá*.', 1), H('a:q_pop.2', 'Chụp *bảng giá*, máy tự đọc, khỏi gõ mỏi tay.', 1), H('a:q_pop.3', 'Muốn khách đứng xa cũng thấy thì chọn loại *{EVENT|sự kiện}*, số to đùng.', 1), H('a:q_pop.4', 'Chọn *khổ giấy*, to nhỏ tuỳ các con vợ.', 1), H('a:q_pop.5', 'Khúc này Anh dặn kỹ nè: *kiểm lại giá*, sai thì bấm vào sửa.'),
  H('a:q_pop.6', 'Xem thử ở đây, thấy sao là in ra y vậy.'), H('a:q_pop.8', 'Bỏ *giấy vàng* vào máy, rồi bấm *In*.', 1)],
  ['Kiểm giá trước khi in', 'In xong hãy tắt app'], 'In xong hãy tắt app nha, tắt trước là mất danh sách đó.'),
 V('m-pmh', CA2, 'Phiếu mua hàng', 'Các con vợ ơi! Khách đòi giảm giá hả? Có phiếu mua hàng nè!', ['Tạo đơn trước', 'Lấy mã phiếu', 'Nhập mã vào đơn'], [
  H('a:q_pmh.1', 'Vào Công cụ, bấm *Phiếu mua hàng*.', 1), H('p:pm_hd', 'Tạo đơn trước đã nha, *cách tạo* ghi sẵn ở đây.'), H('p:pm_ma', 'Gõ *mã nhân viên*, tên các con vợ tự hiện.'), H('p:pm_loai', 'Khách mua món gì thì chọn *loại phiếu* của món đó.', 1), H('p:pm_don', 'Dán *mã đơn hàng* vào.'), H('p:pm_lay', 'Bấm *Lấy mã*, có liền.', 1),
  H('p:pm_kq', 'Mã đây rồi, đem nhập vào *đơn của khách*.'), H('p:pm_hoan', 'Khách đổi ý thì bấm *Hoàn trả*, đừng ôm luôn nha.', 1)],
  ['Mỗi đơn 1 phiếu cho mỗi loại', 'Không dùng thì trả lại'], 'Không dùng thì trả lại, để bạn khác còn mã nha các con vợ.'),
 V('m-snv', 'Nhân viên', 'Sổ nhắc việc', 'Các con vợ ơi! Hứa với khách rồi quên, là khách giận đó nha!', ['Ghi việc đã hứa', 'Chọn ngày', 'App nhắc giùm'], [
  H('a:q_snv.1', 'Vào Công cụ, bấm *Sổ nhắc việc*.', 1), H('a:q_snv.2', 'Bấm *Tạo nhắc việc*.', 1), H('a:q_snv.3', 'Hứa cái gì? Nợ quà, bao giá hay chờ hàng về, *chọn một cái*.', 1), H('a:q_snv.4', 'Dán *mã đơn*, ghi rõ hứa gì, đừng ghi cho có.'), H('a:q_snv.5', 'Chọn *ngày*. App nhắc trước một ngày, tới ngày nhắc nữa.'), H('a:q_snv.6', 'Bấm *Lưu*, rồi yên tâm bán tiếp.', 1)],
  ['Làm xong: bấm Hoàn tất', 'Gửi kèm 1 ảnh'], 'Làm xong nhớ bấm Hoàn tất, kèm một tấm ảnh nha các con vợ.'),
 V('m-tr', CA2, 'Tờ rơi', 'Các con vợ ơi! Tới đợt phát tờ rơi rồi, mang giày vô đi!', ['Xem tuyến của bạn', 'Gửi ảnh khi phát', 'Ghi và gọi khách'], [
  H('a:tr.1', 'Vào Công cụ, bấm *Tờ rơi*.', 1), H('a:tr.3', 'Hôm nay đi *đường nào*, mấy tờ, ghi sẵn ở đây.'), H('a:tr.4', 'Ra tới nơi thì mở mục *Tuyến*.', 1), H('a:tr.5', 'Bấm nút vàng để gửi ảnh. Mỗi tuyến *10 ảnh*, nhớ bật định vị.', 1), H('a:tr.6', 'Gặp khách quan tâm, xin số liền, bấm *Khách* để ghi lại.', 1), H('a:tr.8', 'Xin số rồi thì *gọi trong 24 giờ*, để lâu là khách quên mình đó.')],
  ['Mỗi ảnh chụp 1 chỗ khác nhau', 'Gọi khách trong 24 giờ'], 'Đừng đứng một chỗ chụp 10 tấm nha, Anh biết hết đó.'),
 V('m-kk', CA2, 'Kiểm kê', 'Các con vợ ơi! Tới giờ đi đếm hàng rồi nha!', ['Xem nhóm được chia', 'Kiểm xong thì chọn', 'Bấm Hoàn tất'], [
  H('a:q_kk.1', 'Có việc *Kiểm kê* là app hiện ở đây, kèm ngày hạn.', 1), H('a:q_kk.2', 'Đếm xong nhóm nào thì chạm *nhóm đó*. Đếm thật cho Anh nha.', 1), H('a:q_kk.3', 'Bấm *Hoàn tất*, tick cam kết là xong.', 1)],
  ['Đếm thật rồi mới bấm', 'Bấm rồi không tự huỷ được'], 'Bấm rồi là không rút lại được, nên đếm kỹ nha các con vợ.'),
 V('m-qst', CA2, 'Quỹ siêu thị', 'Các con vợ ơi! Mua đồ cho siêu thị thì đừng móc tiền túi luôn nha!', ['Nhập khoản đã chi', 'Hoặc xin tạm ứng', 'Nhận tiền, bấm Đã nhận'], [
  H('a:q_qst.1', 'Vào Công cụ, bấm *{Quỹ ST|Quỹ siêu thị}*.', 1), H('a:q_qst.2', 'Lỡ trả tiền rồi thì bấm *Nhập khoản chi*.', 1), H('a:q_qst.3', 'Hết *bao nhiêu*, chi vào việc gì.'), H('a:q_qst.4', 'Chụp *hoá đơn* rồi gửi thủ quỹ. Không ảnh là không có tiền.', 1), H('a:q_qst.5', 'Chưa có tiền mua thì bấm *Xin tạm ứng*.', 1), H('a:q_qst.6', 'Tiền về tay rồi, vào đây bấm *Đã nhận*.', 0, [9, 505, 372, 74])],
  ['Từ 500.000đ: Quản lý duyệt trước', 'Tạm ứng: nộp hoá đơn trong 2 ngày'], ['Từ {500.000đ|năm trăm nghìn} thì chờ Quản lý duyệt.', 'Tạm ứng thì hai ngày sau phải nộp hoá đơn nha.']),
 V('m-vpp', 'Nhân viên', 'Đặt văn phòng phẩm', 'Các con vợ ơi! Hết giấy, hết bút, hết nước lau sàn thì vào đây nè!', ['Chọn món', 'Bấm dấu +', 'Xem lại đơn chung'], [
  H('a:q_vpp.1', 'Vào Công cụ, bấm *{Đặt VPP|Đặt văn phòng phẩm}*.', 1), H('a:q_vpp.2', 'Chọn *nhóm hàng*, y như đi chợ.', 1), H('a:q_vpp.3', 'Cần món nào thì bấm *dấu cộng* món đó.', 1), H('a:q_vpp.4', 'Vào đây coi *trong đơn* có gì, khỏi đặt trùng.', 1)],
  ['Cả siêu thị đặt chung 1 đơn', 'Quản lý chốt đơn'], 'Cả siêu thị chung một đơn, đặt vừa đủ xài thôi nha các con vợ.'),
 V('m-ca', 'Nhân viên', 'Lịch làm việc', 'Các con vợ ơi! Muốn nghỉ thì đăng ký sớm, đừng đợi Anh nhắc!', ['Xem ca của tôi', 'Đăng ký ngày OFF', 'Báo nghỉ đột xuất'], [
  H('a:lich.1', 'Vào Công cụ, bấm *Lịch làm việc*.', 1), H('a:lich.2', 'Coi mình đi ca nào thì bấm *Ca của tôi*.', 1), H('a:lich.3', 'Cột tô đậm là *hôm nay*, khỏi nhìn nhầm.'), H('a:off.2', 'Muốn nghỉ tuần sau thì bấm *Đăng ký lịch*.', 1), H('a:off.3', 'Chạm *một ngày* thôi nha, đừng tham.', 1),
  H('a:off.4', 'Doanh thu dự kiến đủ *{100%|một trăm phần trăm}* là được nghỉ luôn. Chưa đủ thì chờ Quản lý duyệt.', 0, [13, 170, 364, 152]), H('a:nghi.2', 'Bệnh hay có việc gấp thì bấm *Báo nghỉ đột xuất*.', 1), H('a:nghi.4', 'Ghi lý do, rồi bấm nút *màu đỏ*.', 1)],
  ['Đăng ký trước 08:00 thứ 6', 'Không chọn = đi làm bình thường'], 'Trước 8 giờ sáng thứ 6 nha, trễ là khoá đó!'),
 V('m-pgbh', 'PG', 'Nhập đơn bán hàng', 'Các con vợ ơi! Bán được đơn nào thì khoe ngay đơn đó nha!', ['Chọn nhân viên, máy', 'Nhập giá', 'Bấm Lưu'], [
  H('a:bh.1', 'Nút *Bán hàng* nằm ngay cuối màn hình.', 1), H('a:bh.2', 'Ai bán chung với mình thì chọn *bạn đó*.', 1), H('a:bh.3', 'Bán máy gì thì chọn *nhóm đó*.', 1), H('a:bh.4', 'Ghi *tên máy* với *giá bán*.'), H('a:bh.4', 'Khách mua thêm món nữa hả? Giỏi, Anh thương! Chọn ở *Bán thêm*.', 1, [13, 522, 364, 204]), H('a:bh.5', 'Coi lại lần nữa, rồi bấm *Lưu*.', 1), H('a:bh.6', 'Bấm *Thống kê* coi hôm nay bán được bao nhiêu.', 1)],
  ['Bán đơn nào nhập đơn đó', 'Quên nhập: 15:00, 19:00 app nhắc'], 'Quên nhập là {15:00|15 giờ} với {19:00|19 giờ} app nhắc liền đó.'),
 V('m-pgca', 'PG', 'Chọn ca, báo nghỉ', 'Các con vợ ơi! Chọn ca tuần sau lẹ lên, chậm là hết ca đẹp đó!', ['Chọn ca từng ngày', 'Xin đổi giờ ca', 'Báo nghỉ đột xuất'], [
  H('a:pgca.1', 'Vào Công cụ, bấm *Lịch làm việc*.', 1), H('a:pgca.2', 'Bấm *Đăng ký lịch*.', 1), H('a:pgca.3', 'Chạm từng ngày: *Sáng, Chiều, Gãy* hay nghỉ, tuỳ các con vợ.', 1), H('a:pgca.4', 'Mà ngày nào cũng phải có người làm *sáng*, người làm *tối* nha.', 0, [21, 478, 348, 44]), H('a:pgca.5', 'Muốn đổi giờ làm thì bấm *Xin đổi giờ ca*.', 1), H('a:nghi.2', 'Bệnh hay có việc gấp thì bấm *Báo nghỉ đột xuất*.', 1), H('a:nghi.4', 'Ghi lý do, rồi bấm nút *màu đỏ*.', 1)],
  ['Chọn ca trước 08:00 Chủ nhật'], 'Trước *{8:00|8 giờ} sáng Chủ nhật* nha, trễ là khoá đó!')];
const BIA = { // màn hiện trên bìa, màu riêng từng clip
  'm-bg': ['a:q_bg.8', ['#15803D','#052E16']],
  'm-pbh': ['p:pbh_anh', ['#0369A1','#082F49']],
  'm-pop': ['a:q_pop.6', ['#B91C1C','#450A0A']],
  'm-pmh': ['p:pm_kq', ['#BE185D','#500724']],
  'm-snv': ['a:q_snv.2', ['#6D28D9','#2E1065']],
  'm-tr': ['a:tr.5', ['#4D7C0F','#1A2E05']],
  'm-kk': ['a:q_kk.3', ['#0F766E','#042F2E']],
  'm-qst': ['a:q_qst.5', ['#A16207','#422006']],
  'm-vpp': ['a:q_vpp.3', ['#4338CA','#1E1B4B']],
  'm-ca': ['a:lich.3', ['#334155','#0F172A']],
  'm-pgbh': ['a:bh.3', ['#C2410C','#431407']],
  'm-pgca': ['a:pgca.3', ['#BE185D','#500724']] };
for (const v of MENU) { [v.bia, v.mau] = BIA[v.ma]; const C = phang(v, /^m-pg/.test(v.ma) ? 'pg' : 'nv'); fs.writeFileSync(v.ma + '.json', JSON.stringify(C, null, 1)); console.log(v.ma, C.flatMap(c => c.loi).length); }
