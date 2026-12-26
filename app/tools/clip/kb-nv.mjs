// Kịch bản: [hình, lời, chạm?]. Hình 'a:khoá.bước' = bước bài hướng dẫn · 'p:tên'. *chữ* = tô vàng · {hiện|đọc}. Mỗi câu 1 phần tử.
import fs from 'fs';
const H = (h, loi, cham) => ({ h, loi: [].concat(loi), cham: !!cham });
export const NV = [
 { ma: 'nv1', vai: 'Nhân viên', ten: 'Bắt đầu', so: 1, mo: ['Chào các bạn. Clip này hướng dẫn nhân viên 3 việc trên app {58250|năm tám hai năm không}: bật thông báo, nhận triển khai và hoàn tất công việc.'], ds: ['Bật thông báo', 'Nhận triển khai', 'Hoàn tất công việc'], muc: [
  { ten: 'Bật thông báo', the: 1, canh: [
   H('p:home', ['Mở app bằng biểu tượng trên *màn hình chính*.', 'Đừng mở trong Zalo hay {LINE|lai}, vì sẽ không nhận được thông báo.'], 1),
   H('p:yc_ios', 'App hiện hộp này thì bấm *Bật thông báo*.', 1),
   H('p:hoi', 'Điện thoại hỏi lại, bạn chọn *Cho phép*.', 1),
   H('p:khoa', 'Vậy là xong. Việc mới và việc sắp tới hạn sẽ báo ra cả màn hình khoá.'),
   H('p:chan_ios', 'Lỡ chọn Không cho phép thì app hiện hộp này để bạn bật lại.'),
   H('p:caidat', 'Trên iPhone: vào Cài đặt, chọn Thông báo, chọn {58250|năm tám hai năm không}, rồi bật *Cho phép thông báo*.', 1),
   H('p:chan_and', 'Trên Android: nhấn giữ biểu tượng app, chọn Thông tin ứng dụng, chọn *Thông báo* rồi bật lên.'),
   H('p:chan_ios_ok', 'Bật xong thì quay lại app, bấm *Đã bật, kiểm tra lại*.', 1)] },
  { ten: 'Nhận triển khai', the: 1, canh: [
   H('p:line_han', ['Quản lý đăng nội dung triển khai trong nhóm {LINE|lai}.', 'Giờ hạn ghi ngay trên đầu thẻ.']),
   H('p:line', 'Đọc hết nội dung trước. Chỗ nào chưa rõ thì hỏi Quản lý.'),
   H('p:line_nut', 'Hiểu rồi thì bấm *Đã nắm*.', 1),
   H('p:dn_ok', 'Hiện dấu tích xanh và chữ *Đúng hạn* là xong, màn này tự đóng.'),
   H('p:dn_tre', 'Bấm sau giờ hạn thì bị ghi *Trễ hạn*.'),
   H('p:line_nut', 'Nhắn {OK|ô kê} hay thả tim trong nhóm không được tính. Phải bấm đúng nút này.')] },
  { ten: 'Hoàn tất công việc', the: 1, canh: [
   H('a:viec.1', 'Mở app là thấy hôm nay bạn còn mấy việc.'),
   H('a:viec.2', 'Việc xếp theo giờ hạn. Chữ đỏ là đã quá hạn, làm việc này trước.'),
   H('a:share.1', 'Ví dụ *Share sáng*. Share bài lên Facebook xong, bạn bấm vào việc này.', 1),
   H('a:share.2', 'Chọn ảnh chụp màn hình bài đã share. App tự gửi lên.', 1),
   H('a:tiktok.1', 'Với TikTok, bạn bấm vào việc *TikTok*.', 1),
   H('a:tiktok.2', 'Dán link video vào ô này.'),
   H('a:tiktok.3', 'Rồi bấm *Hoàn tất*.', 1),
   H('p:tt_2', 'Hiện *Đã hoàn tất* là app đã ghi nhận.'),
   H('a:vs.1', 'Báo cáo vệ sinh cũng nằm trong danh sách này.', 1),
   H('a:vs.3', 'Dọn xong khu của mình thì tick đủ từng mục.', 1),
   H('a:vs.4', 'Sau đó chụp ảnh khu vực và nộp lên.', 1),
   H('a:cca.1', 'Tới lượt làm *Cuối ca* Kho hoặc Thu ngân, bạn sẽ thấy thêm việc này.', 1),
   H('a:cca.2', 'Mỗi việc chọn *Xong*, *Chưa* hoặc *Không có*. Chọn Chưa thì phải ghi lý do.'),
   H('a:cca.3', 'Việc nào cần ảnh thì app mở máy ảnh, bạn chụp tại chỗ.', 1),
   H('a:cca.4', 'Chọn đủ hết thì nút này sáng lên. Gửi từ {21:00|21 giờ}, hạn {22:30|22 giờ 30}.'),
   H('a:tb.1', 'Việc Quản lý giao nằm trong *Thông báo*.', 1),
   H('a:tb.4', 'Bạn vào mục *Tin chung*.', 1),
   H('p:tin_ds', 'Bấm vào tin để đọc.', 1),
   H('p:tin_mo', 'Làm xong thì bấm *Hoàn tất*. Việc cần ảnh thì app hỏi ảnh trước.', 1),
   H('p:tin_daxong', 'Tin chuyển sang mục *Đã xong* là bạn hoàn thành.')] }],
  ket: { ten: 'Ghi nhớ', ds: ['28/12: bắt đầu làm thử', '01/01/2027: tính thật', 'Quên cách làm: bấm dấu ?'], loi: ['Từ ngày {28/12|28 tháng 12}, các bạn làm thử cho quen.', 'Từ ngày {01/01/2027|1 tháng 1} là tính thật, làm trễ sẽ bị ghi nhận.', 'Quên cách làm thì bấm dấu {?|hỏi} ở đầu trang, app chỉ lại từng bước.'] } },

 { ma: 'nv2', vai: 'Nhân viên', ten: 'Bán hàng', so: 2, mo: ['Phần 2: các tính năng hỗ trợ bán hàng trên app {58250|năm tám hai năm không}.'], ds: ['Báo giá', 'Bảo hành khách', 'In popup giá', 'Phiếu mua hàng', 'Sổ nhắc việc', 'Công nợ', 'Cam kết', 'Số liệu'], muc: [
  { ten: 'Báo giá', canh: [
   H('a:q_bg.1', ['Các tính năng nằm ở nhóm *Công cụ*, cuối trang Hôm nay.', 'Đầu tiên là *Báo giá*.'], 1),
   H('a:q_bg.3', 'Bấm *Lập báo giá*.', 1),
   H('a:q_bg.4', 'Nhập số điện thoại và tên khách. Khách cũ thì app tự điền tên.'),
   H('a:q_bg.5', 'Ghi tên máy và giá. Máy có giảm thì ghi thêm giá sau giảm.'),
   H('a:q_bg.6', 'Chạm để chọn khuyến mãi in lên báo giá.'),
   H('a:q_bg.7', 'Kiểm lại tổng tiền, rồi bấm *Xem báo giá*.', 1),
   H('a:q_bg.8', 'Soát lại tờ báo giá một lần nữa.'),
   H('a:q_bg.9', 'Bấm *Gửi {PDF|pi đi ép}* rồi chọn Zalo hoặc mail.', 1),
   H('a:q_bg.10', 'Khách trả lời thì bấm *Khách chốt* hoặc *Khách không mua*, để app thôi nhắc.')] },
  { ten: 'Bảo hành khách', canh: [
   H('a:q_pbh.1', 'Khách mua xong, bạn vào *Bảo hành khách*.', 1),
   H('a:q_pbh.2', 'Chụp rõ phiếu bán hàng. App tự đọc mã đơn, ngày mua và sản phẩm.', 1),
   H('a:q_pbh.3', 'Phiếu mờ thì bấm *Nhập tay*.', 1),
   H('a:q_pbh.4', 'Kiểm lại số điện thoại và tên khách.'),
   H('a:q_pbh.6', 'Kiểm lại tên sản phẩm và số tháng bảo hành.'),
   H('a:q_pbh.7', 'Bấm *Tạo ảnh gửi khách*, rồi gửi ảnh qua Zalo cho khách.', 1)] },
  { ten: 'In popup giá', canh: [
   H('a:q_pop.1', 'Cần bảng giá để quầy thì vào *In popup giá*.', 1),
   H('a:q_pop.2', 'Chụp bảng giá, máy tự đọc tên và giá.', 1),
   H('a:q_pop.3', 'Chọn popup thường, hoặc *EVENT* nếu muốn số thật to.'),
   H('a:q_pop.4', 'Chọn khổ giấy.'),
   H('a:q_pop.5', 'Luôn kiểm lại giá trước khi in. Sai thì bấm vào sửa.'),
   H('a:q_pop.6', 'Đây là bản in thử, giống hệt tờ giấy sẽ ra.'),
   H('a:q_pop.8', 'Bỏ giấy vàng vào máy in, rồi bấm *In*.', 1)] },
  { ten: 'Phiếu mua hàng', canh: [
   H('a:q_pmh.1', ['Lấy mã giảm giá cho đơn thì vào *Phiếu mua hàng*.', 'Nhập mã nhân viên, dán mã đơn, chọn loại phiếu rồi lấy mã.', 'Khách không dùng thì bấm *Hoàn trả*, để bạn khác còn mã.'], 1)] },
  { ten: 'Sổ nhắc việc', canh: [
   H('a:q_snv.1', 'Hứa gì với khách thì ghi vào *Sổ nhắc việc* để không quên.', 1),
   H('a:q_snv.2', 'Bấm *Tạo nhắc việc*.', 1),
   H('a:q_snv.3', 'Chọn loại: nợ khuyến mãi, bao giá, khách hẹn mua, hay chờ hàng về.', 1),
   H('a:q_snv.4', 'Dán mã đơn, ghi rõ nội dung.'),
   H('a:q_snv.5', 'Chọn ngày. App nhắc trước một ngày và đúng ngày đó.'),
   H('a:q_snv.6', 'Bấm *Lưu*. Làm xong thì mở lại, bấm Hoàn tất và gửi một ảnh.', 1)] },
  { ten: 'Công nợ', canh: [
   H('a:q_cn.1', 'Đơn đã giao mà khách chưa trả đủ tiền sẽ hiện trong danh sách việc.', 1),
   H('a:q_cn.2', 'Bạn phải thu trong {24|hai mươi bốn} giờ, kể từ lúc xuất hàng.'),
   H('a:q_cn.3', 'Thu xong thì bấm *Đã thu xong, nộp bill*.', 1),
   H('a:q_cn.4', 'Chụp rõ bill rồi bấm Hoàn tất. Bắt buộc phải có ảnh.', 1)] },
  { ten: 'Cam kết', canh: [
   H('a:ck.1', ['Từ ngày {01/01/2027|1 tháng 1}, sáng thứ 2 và thứ 6, bạn nào số còn thấp sẽ có việc *Cam kết*.', 'Không thấy việc này thì bạn không phải làm.'], 1),
   H('a:ck.2', 'Chọn môn sẽ kéo lên. Bấm dấu cộng để tăng số.'),
   H('a:ck.3', 'Chọn ít nhất một việc sẽ làm mỗi ngày.'),
   H('a:ck.4', 'Gửi trước {12:00|12 giờ trưa}. Cuối ca nhớ vào chốt số bán được.', 1)] },
  { ten: 'Số liệu', canh: [
   H('a:db.1', 'Muốn xem doanh số thì bấm *Số liệu*.', 1),
   H('a:db.2', 'Trên cùng là số của siêu thị, bên dưới là số của riêng bạn.'),
   H('a:db.4', 'Bấm *Tuần* để so với tuần trước.', 1),
   H('a:db.5', 'Màu xanh là tăng, màu đỏ là giảm.')] }],
  ket: { ten: 'Ghi nhớ', ds: ['Công cụ: cuối trang Hôm nay', 'Kiểm lại giá trước khi gửi, in', 'Quên cách làm: bấm dấu ?'], loi: ['Nhớ kiểm lại giá trước khi gửi khách hoặc in ra.', 'Quên cách làm thì bấm dấu {?|hỏi} ở đầu trang.'] } },

 { ma: 'nv3', vai: 'Nhân viên', ten: 'Lịch, siêu thị, cá nhân', so: 3, mo: ['Phần 3: lịch làm việc, việc ở siêu thị, và các mục của riêng bạn.'], ds: ['Xem ca, đăng ký OFF', 'Báo nghỉ đột xuất', 'Tờ rơi', 'Kiểm kê', 'Quỹ siêu thị', 'Đặt văn phòng phẩm', 'Việc định kỳ', 'Vi phạm, góp ý, tìm'], muc: [
  { ten: 'Xem ca làm', canh: [
   H('a:lich.1', 'Ở nhóm Công cụ, bấm *Lịch làm việc*.', 1),
   H('a:lich.2', 'Chọn *Ca của tôi*.', 1),
   H('a:lich.3', 'Đây là lịch cả tuần. Cột tô đậm là hôm nay.'),
   H('a:lich.4', 'Bấm mũi tên để xem tuần khác.', 0),
   H('a:lich.5', 'Vào *Cả ST* để xem hôm nay ai đi làm, ai nghỉ.', 1)] },
  { ten: 'Đăng ký ngày OFF', canh: [
   H('a:off.2', 'Muốn nghỉ tuần sau thì vào *Đăng ký lịch*.', 1),
   H('a:off.3', ['Chạm một ngày muốn nghỉ. Mỗi tuần một ngày, mỗi ngày tối đa một bạn.', 'Không chọn nghĩa là đi làm bình thường.'], 1),
   H('a:off.4', ['Doanh thu dự kiến từ {100%|một trăm phần trăm} thì được nghỉ luôn. Dưới mức đó thì chờ Quản lý duyệt.', 'App khoá lúc {08:00|8 giờ sáng} *thứ 6*, nhớ đăng ký trước.'])] },
  { ten: 'Báo nghỉ đột xuất', canh: [
   H('a:nghi.2', 'Hôm nay bệnh hoặc có việc gấp thì bấm *Báo nghỉ đột xuất*.', 1),
   H('a:nghi.3', 'Ghi rõ lý do.'),
   H('a:nghi.4', 'Bấm *Báo nghỉ hôm nay*. Quản lý nhận tin ngay.', 1)] },
  { ten: 'Phát tờ rơi', canh: [
   H('a:tr.1', 'Có đợt phát tờ rơi thì vào *Tờ rơi*.', 1),
   H('a:tr.3', 'Mục Nhiệm vụ cho biết hôm nay bạn phát tuyến nào.'),
   H('a:tr.4', 'Khi đi phát, mở mục *Tuyến*.', 1),
   H('a:tr.5', 'Bấm *UP* để gửi ảnh. Mỗi tuyến khoảng 10 ảnh, rải đều các đoạn, nhớ bật định vị.', 1),
   H('a:tr.6', 'Gặp khách quan tâm thì bấm *Khách*, ghi tên và số điện thoại.', 1),
   H('a:tr.8', 'Xin số xong phải gọi trong {24|hai mươi bốn} giờ. Gọi xong thì bấm khách nói sao.')] },
  { ten: 'Kiểm kê', canh: [
   H('a:q_kk.1', 'Được chia nhóm kiểm kê thì việc này hiện trong danh sách.', 1),
   H('a:q_kk.2', 'Kiểm thật xong nhóm nào mới chạm nhóm đó.', 1),
   H('a:q_kk.3', 'Bấm *Hoàn tất* rồi tick cam kết. Hoàn tất rồi thì không tự huỷ được.', 1)] },
  { ten: 'Quỹ siêu thị', canh: [
   H('a:q_qst.1', 'Mua đồ chung cho siêu thị thì vào *Quỹ {ST|siêu thị}*.', 1),
   H('a:q_qst.2', 'Đã mua bằng tiền của mình thì bấm *Nhập khoản chi*.', 1),
   H('a:q_qst.3', 'Nhập số tiền và mục chi.'),
   H('a:q_qst.4', 'Ghi mua gì, kèm ảnh hoá đơn, rồi gửi thủ quỹ.'),
   H('a:q_qst.5', 'Cần tiền trước thì bấm *Xin tạm ứng*. Mua xong nộp hoá đơn trong 2 ngày.')] },
  { ten: 'Đặt văn phòng phẩm', canh: [
   H('a:q_vpp.1', 'Cần giấy, bút, dụng cụ vệ sinh thì vào *Đặt {VPP|văn phòng phẩm}*.', 1),
   H('a:q_vpp.3', 'Bấm dấu cộng ở món cần đặt. Cả siêu thị đặt chung một đơn.', 1),
   H('a:q_vpp.4', 'Xem lại ở mục *Trong đơn*.')] },
  { ten: 'Việc định kỳ', canh: [
   H('a:dk.1', 'Việc theo lịch, như lau kính, tới ngày sẽ tự hiện trong danh sách.', 1),
   H('a:dk.2', 'Làm xong thì bấm *Chụp ảnh và hoàn tất*.', 1)] },
  { ten: 'Vi phạm, khiếu nại', canh: [
   H('a:vp.1', 'Bấm nút *Tôi* ở góc dưới.', 1),
   H('a:vp.2', 'Vào *Vi phạm của tôi* để xem lỗi trong tháng.', 1),
   H('a:vp.3', 'Thấy ghi sai thì bấm *Khiếu nại* và viết lý do. Quản lý sẽ trả lời.', 1)] },
  { ten: 'Khắc phục nhắc nhở', canh: [
   H('a:gn.1', 'Bị nhắc nhở thì có việc *Khắc phục*, kèm giờ hạn.', 1),
   H('a:gn.2', 'Sửa xong thì bấm *Báo đã sửa*.', 1)] },
  { ten: 'Góp ý, tìm kiếm', canh: [
   H('a:gy.2', 'Có ý kiến thì vào *Góp ý cho Quản lý*.', 1),
   H('a:gy.4', 'Bật *Gửi ẩn danh* nếu không muốn hiện tên.', 1),
   H('a:tim.1', 'Tìm gì không thấy thì bấm *kính lúp* ở đầu trang.', 1),
   H('a:tim.2', 'Gõ tên tính năng, tên khách, số điện thoại hoặc mã đơn là ra.')] }],
  ket: { ten: 'Ghi nhớ', ds: ['Đăng ký OFF trước 08:00 thứ 6', 'Gọi khách tờ rơi trong 24 giờ', 'Quên cách làm: bấm dấu ?'], loi: ['Quên cách làm thì bấm dấu {?|hỏi} ở đầu trang, app chỉ lại từng bước.', 'Chúc các bạn làm việc hiệu quả.'] } },
];
/** Gộp hình + ô khoanh + câu thành 1 dòng thời gian, ghi loi.json cho phần đọc */
const o = { ...JSON.parse(fs.readFileSync('p/o1.json')), ...JSON.parse(fs.readFileSync('p/o2.json')) , ...(fs.existsSync('p/o3.json') ? JSON.parse(fs.readFileSync('p/o3.json')) : {}), ...(fs.existsSync('p/o4.json') ? JSON.parse(fs.readFileSync('p/o4.json')) : {}) };
export const hien = s => s.replace(/\{([^|}]*)\|[^}]*\}/g, '$1'), doc = s => s.replace(/\{[^|}]*\|([^}]*)\}/g, '$1').replace(/\*/g, '');
export function phang(V, vai) {
  const tim = c => { const [t, n] = c.h.split(':'); if (t === 'a') { const [k, b] = n.split('.'), x = JSON.parse(fs.readFileSync(`a/${/^nv_/.test(k) ? '' : vai + '_'}${k}.json`))[b - 1]; return ['a/' + x.f, c.r || x.r]; } if (!(n in o)) throw new Error('thiếu ' + n); return ['p/' + n + '.jpg', c.r || o[n]]; };
  const C = [{ k: 'mo', ten: V.ten, vai: V.vai, mau: V.mau || ['#1D4ED8', '#0B1B3F'], f: tim({ h: V.bia || V.muc[0].canh[0].h })[0], loi: V.mo }];
  V.muc.forEach((m, i) => { if (m.the) C.push({ k: 'the', ten: m.ten, i, loi: ['Phần ' + (i + 1) + ': ' + m.ten.toLowerCase() + '.'] });
    m.canh.forEach(c => { const [f, r] = tim(c); C.push({ k: 'canh', muc: m.ten, i, n: V.muc.length, f, r, cham: c.cham, loi: c.loi }); }); });
  C.push({ k: 'ket', mau: V.mau, ...V.ket }); C.forEach(c => { c.loi = c.loi.map(s => ({ h: hien(s), d: doc(s) })); }); return C;
}
if (process.argv[1].endsWith('kb-nv.mjs')) { for (const V of NV) fs.writeFileSync(V.ma + '.json', JSON.stringify(phang(V, 'nv'), null, 1)); const t = NV.map(V => [V.ma, phang(V, 'nv').flatMap(c => c.loi).length, phang(V, 'nv').flatMap(c => c.loi).map(x => x.d).join(' ').length]); console.log(t); }
