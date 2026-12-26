// Clip từng chức năng trong menu (anh yêu cầu 26/12: ngắn, trọng tâm, cho biết cách hoạt động). Cách viết như kb-nv.mjs. node kb-menu.mjs → <ma>.json
import fs from 'fs'; import { phang } from './kb-nv.mjs';
const H = (h, loi, cham, r) => ({ h, loi: [].concat(loi), cham: !!cham, r }), CA2 = 'Nhân viên và PG', V = (ma, vai, ten, mo, ds, canh, ket, keu) => ({ ma, vai, ten, mo: [mo], ds, muc: [{ ten, canh }], ket: { ten: 'Ghi nhớ', ds: ket, loi: [].concat(keu) } }), mo = (h, t) => H(h, `Ở mục Công cụ, bấm *${t}*.`, 1);
export const MENU = [
 V('m-bg', 'Nhân viên', 'Báo giá', 'Báo giá gửi khách, làm ngay trên điện thoại.', ['Nhập khách, máy, giá', 'Gửi Zalo hoặc mail', 'App nhắc gọi lại khách'], [
  mo('a:q_bg.1', 'Báo giá'), H('a:q_bg.3', 'Rồi bấm *Lập báo giá* để tạo mới.', 1), H('a:q_bg.4', 'Nhập số điện thoại và *tên khách*.'), H('a:q_bg.5', 'Ghi tên máy, *giá bán* và *giá sau giảm*.'), H('a:q_bg.6', 'Chọn *khuyến mãi* muốn in lên báo giá.', 1),
  H('a:q_bg.7', 'Kiểm lại tổng tiền, bấm *Xem báo giá*.', 1), H('a:q_bg.8', 'App ra tờ báo giá như thế này.'), H('a:q_bg.9', 'Bấm *Gửi {PDF|pi đi ép}*, chọn Zalo hoặc mail.', 1), H('a:q_bg.10', 'Hôm sau app nhắc gọi lại. Khách trả lời thì bấm *Khách chốt* hoặc *Khách không mua*.')],
  ['Giá do bạn tự nhập', 'Soát lại giá trước khi gửi'], 'Giá do bạn tự nhập, nhớ soát lại trước khi gửi.'),
 V('m-pbh', 'Nhân viên', 'Bảo hành khách', 'Khách mua xong, gửi khách 1 ảnh thông tin bảo hành.', ['Chụp phiếu bán hàng', 'App ra ảnh bảo hành', 'Gửi Zalo cho khách'], [
  mo('a:q_pbh.1', 'Bảo hành khách'), H('a:q_pbh.2', 'Chụp rõ *phiếu bán hàng*, app tự đọc.', 1), H('a:q_pbh.3', 'Phiếu mờ thì bấm *Nhập tay*.', 1), H('a:q_pbh.4', 'Kiểm lại số điện thoại, *tên khách* và ngày mua.'), H('p:pbh_sp', 'Kiểm tên máy và *số tháng bảo hành*.'),
  H('a:q_pbh.7', 'Bấm *Tạo ảnh gửi khách*.', 1), H('p:pbh_anh', 'Khách nhận ảnh này: *ngày mua* và bảo hành mấy năm.'), H('p:pbh_zalo', 'Bấm *Gửi Zalo khách*, vào khung chat rồi *Dán*.', 1)],
  ['Khách gọi lại: gõ SĐT là ra phiếu', '30 ngày đầu: app nhắc hỏi thăm'], 'Khách gọi lại, bạn gõ số điện thoại là ra phiếu.'),
 V('m-pop', CA2, 'In popup giá', 'In bảng giá để quầy, chỉ cần chụp ảnh.', ['Chụp bảng giá', 'Kiểm lại giá', 'Bấm In'], [
  mo('a:q_pop.1', 'In popup giá'), H('a:q_pop.2', 'Chụp *bảng giá*, máy tự đọc tên và giá.', 1), H('a:q_pop.3', 'Chọn popup *thường*, hoặc loại *{EVENT|sự kiện}* số thật to.', 1), H('a:q_pop.4', 'Chọn *khổ giấy*.', 1), H('a:q_pop.5', 'Kiểm lại *giá* rồi xác nhận. Sai thì bấm vào sửa.'),
  H('a:q_pop.6', 'Đây là bản in thử, giống hệt tờ giấy in ra.'), H('a:q_pop.8', 'Bỏ *giấy vàng* vào máy in, rồi bấm *In*.', 1)],
  ['Kiểm giá trước khi in', 'Tắt app là mất danh sách'], 'In xong hãy tắt app, vì tắt là mất danh sách.'),
 V('m-pmh', CA2, 'Phiếu mua hàng', 'Lấy mã giảm giá cho đơn của khách.', ['Tạo đơn trên ERP', 'Lấy mã phiếu', 'Nhập mã trên POS'], [
  mo('a:q_pmh.1', 'Phiếu mua hàng'), H('p:pm_hd', 'Trước tiên, *tạo đơn* theo hướng dẫn ở đây.'), H('p:pm_ma', 'Nhập *mã nhân viên*, tên tự hiện.'), H('p:pm_loai', 'Chọn *loại phiếu* khách cần.', 1), H('p:pm_don', 'Dán *mã đơn hàng* vào.'), H('p:pm_lay', 'Rồi bấm *Lấy mã*.', 1),
  H('p:pm_kq', 'Có mã rồi, nhập vào ô *Phiếu mua hàng* trên máy bán hàng.'), H('p:pm_hoan', 'Khách không dùng thì bấm *Hoàn trả*, để bạn khác còn mã.', 1)],
  ['Mỗi đơn 1 phiếu cho mỗi loại', 'Không dùng thì hoàn trả ngay'], 'Mỗi đơn chỉ lấy 1 phiếu cho mỗi loại.'),
 V('m-snv', 'Nhân viên', 'Sổ nhắc việc', 'Hứa gì với khách thì ghi vào đây, app nhắc giúp bạn.', ['Ghi việc đã hứa', 'Chọn ngày', 'App nhắc trước 1 ngày'], [
  mo('a:q_snv.1', 'Sổ nhắc việc'), H('a:q_snv.2', 'Bấm *Tạo nhắc việc*.', 1), H('a:q_snv.3', 'Chọn loại: nợ khuyến mãi, bao giá, khách hẹn, chờ hàng về.', 1), H('a:q_snv.4', 'Dán *mã đơn*, ghi rõ nội dung.'), H('a:q_snv.5', 'Chọn *ngày*. App nhắc trước 1 ngày và đúng ngày đó.'), H('a:q_snv.6', 'Bấm *Lưu nhắc việc*.', 1)],
  ['Làm xong: bấm Hoàn tất', 'Gửi kèm 1 ảnh'], 'Làm xong thì mở lại, bấm Hoàn tất và gửi 1 ảnh.'),
 V('m-tr', CA2, 'Tờ rơi', 'Có đợt phát tờ rơi thì xem tuyến và gửi ảnh ở đây.', ['Xem tuyến của bạn', 'Gửi ảnh khi phát', 'Ghi và gọi khách'], [
  mo('a:tr.1', 'Tờ rơi'), H('a:tr.3', 'Mục Nhiệm vụ ghi hôm nay bạn phát *tuyến nào*, mấy tờ.'), H('a:tr.4', 'Khi đi phát thì mở mục *Tuyến*.', 1), H('a:tr.5', 'Bấm *{UP|úp}* để gửi ảnh. Mỗi tuyến *10 ảnh*, nhớ bật định vị.', 1), H('a:tr.6', 'Gặp khách quan tâm thì bấm *Khách*, ghi tên và số điện thoại.', 1), H('a:tr.8', 'Gọi khách trong *24 giờ*, rồi bấm khách trả lời sao.')],
  ['Mỗi ảnh chụp 1 chỗ khác nhau', 'Gọi khách trong 24 giờ'], 'Mỗi ảnh chụp một chỗ khác nhau, ảnh trùng là app phát hiện.'),
 V('m-kk', CA2, 'Kiểm kê', 'Được chia nhóm kiểm kê thì bạn làm ở đây.', ['Xem nhóm được chia', 'Kiểm xong thì chọn', 'Bấm Hoàn tất'], [
  H('a:q_kk.1', 'Việc *Kiểm kê* hiện trong danh sách, có ngày hạn.', 1), H('a:q_kk.2', 'Kiểm thật xong nhóm nào thì chạm vào *nhóm đó*.', 1), H('a:q_kk.3', 'Bấm *Hoàn tất*, rồi tick cam kết đã kiểm đúng.', 1)],
  ['Hoàn tất rồi không tự huỷ được', 'Kiểm kỹ trước khi bấm'], 'Hoàn tất rồi thì không tự huỷ được, nên kiểm kỹ trước khi bấm.'),
 V('m-qst', CA2, 'Quỹ siêu thị', 'Mua đồ chung cho siêu thị thì nhận lại tiền ở đây.', ['Nhập khoản đã chi', 'Hoặc xin tạm ứng', 'Nhận tiền, bấm Đã nhận'], [
  mo('a:q_qst.1', '{Quỹ ST|Quỹ siêu thị}'), H('a:q_qst.2', 'Đã mua bằng tiền của mình thì bấm *Nhập khoản chi*.', 1), H('a:q_qst.3', 'Nhập *số tiền*, chọn mục chi.'), H('a:q_qst.4', 'Ghi mua gì, chụp *hoá đơn*, rồi gửi thủ quỹ.', 1), H('a:q_qst.5', 'Cần tiền trước thì bấm *Xin tạm ứng*.', 1), H('a:q_qst.6', 'Khoản của bạn nằm ở đây. Nhận được tiền thì bấm *Đã nhận*.')],
  ['Từ 500.000đ: Quản lý duyệt trước', 'Tạm ứng: nộp hoá đơn trong 2 ngày'], ['Từ {500.000đ|năm trăm nghìn} thì Quản lý duyệt trước.', 'Tạm ứng thì nộp hoá đơn trong 2 ngày.']),
 V('m-vpp', 'Nhân viên', 'Đặt văn phòng phẩm', 'Siêu thị cần giấy, bút, dụng cụ vệ sinh thì đặt ở đây.', ['Chọn món', 'Bấm dấu +', 'Xem lại đơn chung'], [
  mo('a:q_vpp.1', '{Đặt VPP|Đặt văn phòng phẩm}'), H('a:q_vpp.2', 'Chọn *nhóm hàng*, hoặc gõ tên món để tìm.', 1), H('a:q_vpp.3', 'Bấm *dấu cộng* ở món cần đặt.', 1), H('a:q_vpp.4', 'Vào *Trong đơn* để xem ai đặt món gì.', 1)],
  ['Cả siêu thị đặt chung 1 đơn', 'Quản lý chốt rồi gửi nhà cung cấp'], 'Cả siêu thị đặt chung 1 đơn, Quản lý sẽ chốt.'),
 V('m-ca', 'Nhân viên', 'Lịch làm việc', 'Xem ca, đăng ký ngày nghỉ và báo nghỉ đột xuất.', ['Xem ca của tôi', 'Đăng ký ngày OFF', 'Báo nghỉ đột xuất'], [
  mo('a:lich.1', 'Lịch làm việc'), H('a:lich.2', 'Bấm *Ca của tôi* để xem lịch cả tuần.', 1), H('a:lich.3', 'Cột tô đậm là *hôm nay*.'), H('a:off.2', 'Muốn nghỉ tuần sau thì bấm *Đăng ký lịch*.', 1), H('a:off.3', 'Chạm *1 ngày* muốn nghỉ.', 1),
  H('a:off.4', 'Doanh thu dự kiến từ *{100%|một trăm phần trăm}* thì được nghỉ luôn, dưới mức đó thì chờ Quản lý duyệt.', 0, [13, 170, 364, 152]), H('a:nghi.2', 'Bệnh hoặc có việc gấp thì bấm *Báo nghỉ đột xuất*.', 1), H('a:nghi.4', 'Ghi lý do, rồi bấm *Báo nghỉ hôm nay*.', 1)],
  ['Đăng ký OFF trước 08:00 thứ 6', 'Không chọn = đi làm bình thường'], 'Nhớ đăng ký trước 8 giờ sáng thứ 6.'),
 V('m-pgbh', 'PG', 'Nhập đơn bán hàng', 'Bán được đơn nào thì nhập ngay đơn đó.', ['Chọn nhân viên, máy', 'Nhập giá', 'Bấm Lưu'], [
  H('a:bh.1', 'Bấm nút *Bán hàng* ở cuối màn hình.', 1), H('a:bh.2', 'Chọn *nhân viên* bán cùng bạn.', 1), H('a:bh.3', 'Chọn *nhóm hàng* của máy vừa bán.', 1), H('a:bh.4', 'Ghi *tên máy* và *giá bán*.'), H('a:bh.4', 'Khách mua thêm món khác thì chọn ở *Bán thêm*.', 1, [13, 522, 364, 204]), H('a:bh.5', 'Kiểm lại rồi bấm *Lưu*.', 1), H('a:bh.6', 'Bấm *Thống kê* để xem bạn bán được bao nhiêu.', 1)],
  ['Bán đơn nào nhập đơn đó', 'Quên nhập: 15:00, 19:00 app nhắc'], 'Có ca mà chưa nhập đơn thì {15:00|15 giờ} và {19:00|19 giờ} app nhắc.'),
 V('m-pgca', 'PG', 'Chọn ca, báo nghỉ', 'Chọn ca tuần sau và báo nghỉ đột xuất.', ['Chọn ca từng ngày', 'Xin đổi giờ ca', 'Báo nghỉ đột xuất'], [
  mo('a:pgca.1', 'Lịch làm việc'), H('a:pgca.2', 'Bấm *Đăng ký lịch*.', 1), H('a:pgca.3', 'Chạm từng ngày để chọn ca *Sáng, Chiều, Gãy* hoặc nghỉ.', 1), H('a:pgca.4', 'Ngày nào cũng phải có bạn làm *sáng* và bạn làm *tối*.', 0, [21, 478, 348, 44]), H('a:pgca.5', 'Giờ ca của bạn khác thì bấm *Xin đổi giờ ca*.', 1), H('a:nghi.2', 'Bệnh hoặc có việc gấp thì bấm *Báo nghỉ đột xuất*.', 1), H('a:nghi.4', 'Ghi lý do, rồi bấm *Báo nghỉ hôm nay*.', 1)],
  ['Chọn ca trước 08:00 Chủ nhật'], 'Nhớ chọn trước *{8:00|8 giờ} sáng Chủ nhật*.')];
for (const v of MENU) { const C = phang(v, /^m-pg/.test(v.ma) ? 'pg' : 'nv'); fs.writeFileSync(v.ma + '.json', JSON.stringify(C, null, 1)); console.log(v.ma, C.flatMap(c => c.loi).length, 'câu', C.flatMap(c => c.loi).map(x => x.d).join(' ').length, 'chữ'); }
