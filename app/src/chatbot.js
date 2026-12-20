// 🤖 TRẢ LỜI TỰ ĐỘNG THEO TÌNH HUỐNG (app 4.6.0) — giọng nhân viên tư vấn Điện Máy Xanh lâu năm.
// Hỏi từng bước: B1 chào + hỏi nhu cầu → B2 hỏi thêm → B3 tư vấn ngắn + xin SĐT có lý do. Nhân viên trả lời là máy dừng.
// Gọi khách: khách tự xưng "anh"/"a" → anh, "chị"/"c" → chị; chưa xưng thì đoán theo tên (Thị → chị, Văn → anh, danh sách tên).
// {x} = anh|chị|anh/chị, {X} = viết hoa, {t} = tên gọi, {xt} = "anh Thọ" / "anh/chị" khi chưa có tên.

/** bỏ dấu, chữ thường */
export function plain(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
}

// tên gọi (chữ cuối / chữ có trong danh sách) → giới tính
const NAM = 'thọ tho huy hùng hung dũng dung tuấn tuan nam long phong quân quan hải hai sơn son tùng tung đức duc khoa hiếu hieu thắng thang cường cuong vinh toàn toan trung phúc phuc lâm lam khang đạt dat tài tai lộc loc kiên kien hưng hung thịnh thinh hoàng hoang việt viet duy quang hào hao nhân nhan tín tin trí tri thành thanh tiến tien thiện thien vũ vu danh hậu hau lực luc mạnh manh nghĩa nghia phát phat quý quy sang thái thai thuận thuan tú tu tân tan tâm định dinh hiển hien khải khai khánh khanh khôi khoi luân luan nguyên nguyen nhật nhat phước phuoc quốc quoc sỹ sĩ si tấn tấn thông thong thuần thuan trọng trong trường truong tuấn tường tuong vĩnh vinh vương vuong bình binh chiến chien công cong cương đông dong dương duong giang hiệp hiep hòa hoa hùng kha khoa lợi loi lĩnh linh mẫn man nghị nghi ngọc phú phu quyết quyet thạch thach thanh thiên thien thuật tiệp toại tráng tráng tuệ tue văn van vỹ vy minh'.split(' ');
const NU = 'lan hương huong hoa mai linh trang thảo thao ngọc ngoc hà ha huyền huyen nhung phương phuong thủy thuy thúy hằng hang hạnh hanh hiền hien yến yen vy vi nhi trinh uyên uyen quyên quyen diễm diem loan nga oanh tuyết tuyet vân van châu chau hồng hong liên lien ly my mỹ nhàn nhan thu trâm tram duyên duyen thơ tho nguyệt nguyet ngân ngan hiên dung diệp diep giao hằng hảo hao hoài hoai huệ hue khuê khue kiều kieu lệ le liễu lieu lụa lua mơ mo my na nương nuong phượng phuong quế que quỳnh quynh sen tâm thắm tham thanh thoa thơm thom thùy thuy tiên tien trà tra trúc truc tú tuyền tuyen vi xuân xuan yên ân an ánh anh bích bich cúc cuc đào dao điệp diep gấm gam hạ ha hiền hường huong khanh lam lụa my nhạn nhan nhiên nhien oanh thư thu thương thuong tố to trinh'.split(' ');
// tên trùng cả 2 bên → không đoán (chỉ theo chữ đệm / khách tự xưng)
const MO_HO = new Set(['minh', 'anh', 'thanh', 'tâm', 'tam', 'bảo', 'bao', 'giang', 'khanh', 'xuân', 'xuan', 'an', 'vy', 'vi', 'phương', 'phuong', 'hà', 'ha', 'dung', 'thu', 'tho', 'thuy', 'hien', 'hao', 'lam', 'linh', 'my', 'nhan', 'van', 'tu', 'tien', 'hue', 'huong', 'hong', 'ngoc', 'ngọc', 'hoa', 'yen', 'hung', 'loan', 'vinh', 'tuyen', 'thao', 'dao', 'chau', 'tú', 'hiền', 'lâm', 'thư', 'nhân', 'khánh', 'tiên', 'thiên']);
const nameSet = a => new Set(a.filter(w => !MO_HO.has(w)));
const NAM_S = nameSet(NAM), NU_S = nameSet(NU);
const cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;

/** Tên Facebook/Zalo → { x: 'anh'|'chi'|'', nick } */
export function guessName(full) {
  const words = String(full || '').replace(/[^\p{L}\s]/gu, ' ').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return { x: '', nick: '' };
  const low = words.map(w => w.toLowerCase());
  let x = '';
  if (low.includes('thị') || low.includes('thi')) x = 'chi';
  else if (low.includes('văn')) x = 'anh';
  // tên gọi: chữ có trong danh sách (ưu tiên chữ cuối, rồi chữ đầu – tên FB hay để tên trước họ)
  const HO = new Set(['nguyễn', 'trần', 'lê', 'phạm', 'hoàng', 'huỳnh', 'phan', 'vũ', 'võ', 'đặng', 'bùi', 'đỗ', 'hồ', 'ngô', 'dương', 'lý', 'đào', 'đoàn', 'trương', 'lương', 'mai', 'tô', 'cao', 'lâm', 'châu', 'tạ', 'thái', 'văn', 'thị', 'hữu', 'đức', 'công', 'quang', 'minh', 'ngọc', 'thanh']);
  const order = [low.length - 1, 0].concat(low.map((_, i) => i));
  let nick = '';
  for (const i of order) {
    const w = low[i];
    if (!x && NAM_S.has(w)) x = 'anh';
    if (!x && NU_S.has(w)) x = 'chi';
    if (!nick && !HO.has(w) && w.length > 1) nick = cap(words[i].toLowerCase());
  }
  if (!nick) nick = cap(words[words.length - 1].toLowerCase());
  if (words.length === 1 && /^[a-z]+$/i.test(words[0]) && !NAM_S.has(low[0]) && !NU_S.has(low[0])) nick = words[0];   // nick tiếng Anh: giữ nguyên
  return { x, nick };
}

/** Khách tự xưng trong tin nhắn → 'anh' | 'chi' | '' */
export function selfXung(text) {
  const t = ' ' + plain(text).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ') + ' ';
  const V = '(hoi|muon|mun|can|mua|xem|dat|lay|dang|dinh|tinh|o|co|thay|chua|ko|khong|k|vua|moi|da|di|ghe|nho|gui|dung|hien|bi|xin|thich|chon|tra|goi)';
  if (new RegExp(' (cho|giup|gium|de|voi|nha|nhe) (anh|a) |^ (anh|a) ' + V + ' | (anh|a) ' + V + ' ').test(t) && !/ (em|e) (chao|gui|bao) (anh|a) /.test(t)) return 'anh';
  if (new RegExp(' (cho|giup|gium|de|voi|nha|nhe) (chi|c) |^ (chi|c) ' + V + ' | (chi|c) ' + V + ' ').test(t)) return 'chi';
  return '';
}

/* ---------- tình huống ---------- */
// k: khoá · kw: từ khoá (không dấu) · s1, s2, s3: mỗi bước 2 cách nói; dòng "|" = tách thành tin riêng
export const FLOWS = [
  { k: 'khieunai', n: 'Khiếu nại', kw: ['khieu nai', 'buc minh', 'qua te', 'te qua', 'thai do', 'lua dao', 'boc phot', 'that vong', 'cham qua', 'khong ai tra loi'], urgent: true,
    s1: ['Dạ em thật sự xin lỗi {x} ạ.|{X} kể em nghe chuyện gì xảy ra được không {x}? Em báo quản lý cửa hàng xử lý cho {x} liền.',
         'Dạ em xin lỗi {xt} nhiều nha.|{X} nói em nghe cụ thể giúp em với, em chuyển quản lý cửa hàng xử lý ngay cho {x} ạ.'] },
  { k: 'baohanh', n: 'Bảo hành', kw: ['bao hanh', 'hu ', 'hong', 'bi loi', 'loi ', 'sua ', 'khong chay', 'ko chay', 'khong len', 'ko len', 'chay nuoc', 'keu to', 'khong mat', 'ko mat', 'khong lanh', 'ko lanh'],
    s1: ['Ôi em xin lỗi {x} vì máy gặp trục trặc nha.|Máy đang bị sao vậy {x}? {X} chụp giúp em tấm ảnh hoặc quay video ngắn được không ạ?',
         'Dạ {xt} ơi, máy bị sao vậy {x}?|{X} gửi em tấm ảnh hoặc clip ngắn, em xem trước cho {x} nha.'],
    s2: ['Dạ em ghi nhận rồi nha {x}. Máy {x} mua bên em lâu chưa {x}, còn giữ hoá đơn hay phiếu bảo hành không ạ?',
         'Dạ em xem rồi {x}. Máy này {x} mua khoảng bao lâu rồi {x}, mua ở cửa hàng mình hay chỗ khác ạ?'],
    s3: ['Dạ em nắm rồi {x}. {X} cho em xin số điện thoại, em báo kỹ thuật gọi hẹn giờ qua kiểm tra cho {x} sớm nhất nha.',
         'Dạ vậy {x} để lại giúp em số điện thoại, bên kỹ thuật gọi {x} hẹn giờ qua xem máy liền ạ.'] },
  { k: 'tragop', n: 'Trả góp', kw: ['tra gop', 'gop ', 'gop 0', '0%', 'tra truoc', 'gop thang'],
    s1: ['Dạ có {x} ơi, bên em góp được nha, nhiều máy góp 0% luôn.|{X} định lấy món gì vậy {x}?',
         'Dạ góp được {xt} nha, có máy góp 0% luôn ạ.|{X} đang tính lấy món nào để em xem chương trình góp cho {x}?'],
    s2: ['Dạ món này góp được nha {x}. {X} muốn góp khoảng mấy tháng, trả trước bao nhiêu để em tính cho {x} ạ?',
         'Dạ được {x}. {X} dự tính trả trước khoảng bao nhiêu, góp mấy tháng thì vừa {x}?'],
    s3: ['Dạ để em tính số tiền góp mỗi tháng gửi {x} xem trước nha. {X} cho em xin số điện thoại, em nhắn {x} bảng tính luôn ạ.',
         'Dạ em tính được rồi đó {x}. {X} để lại số điện thoại, em gửi {x} chi tiết góp với giấy tờ cần mang theo nha.'] },
  { k: 'giaolap', n: 'Giao, lắp', kw: ['giao hang', 'giao ', 'ship', 'lap dat', 'lap ', 'van chuyen', 'mang toi', 'cho toi'],
    s1: ['Dạ bên em giao tận nhà, lắp tận nơi luôn {x}.|Nhà {x} ở khu nào vậy {x}?',
         'Dạ có giao và lắp nha {xt}.|{X} ở phường nào để em xem lịch giao cho {x} ạ?'],
    s2: ['Dạ khu đó bên em giao thường xuyên nè {x}. {X} muốn nhận hàng hôm nay hay ngày mai {x}?',
         'Dạ gần lắm {x}. {X} tính lấy món gì, muốn giao lúc nào để em xếp lịch cho {x} ạ?'],
    s3: ['Dạ được {x} nha. {X} cho em xin số điện thoại với địa chỉ cụ thể, em giữ lịch giao cho {x} luôn ạ.',
         'Dạ em xếp được {x}. {X} để lại số điện thoại, bên giao hàng gọi {x} trước khi tới nha.'] },
  { k: 'conhang', n: 'Còn hàng', kw: ['con hang', 'con khong', 'con ko', 'con k ', 'co san', 'het hang', 'con mau', 'con size'],
    s1: ['Dạ để em check kho liền cho {x} nha.|{X} gửi em mã máy hoặc tấm ảnh mẫu {x} xem được không ạ?',
         'Dạ {xt} đợi em xíu em kiểm tra kho nha.|{X} gửi giúp em mã máy hay ảnh mẫu {x} đang xem ạ.'],
    s2: ['Dạ mẫu này cửa hàng em có nha {x}. {X} ghé lấy hay em giao tới cho {x} ạ?',
         'Dạ em thấy rồi {x}. {X} muốn qua xem trực tiếp hay em giao tận nhà cho {x}?'],
    s3: ['Dạ để em giữ máy cho {x} nha. {X} cho em xin số điện thoại để em giữ hàng theo tên {x} ạ.',
         'Dạ vậy {x} để lại số điện thoại, em giữ máy cho {x} rồi nhắn {x} luôn nha.'] },
  { k: 'khuyenmai', n: 'Khuyến mãi', kw: ['khuyen mai', 'km', 'giam gia', 'sale', 'uu dai', 'chuong trinh', 'voucher', 'qua tang'],
    s1: ['Dạ chào {xt} nha 😊|Tháng này bên em đang chạy giá tốt nhiều món lắm. {X} đang tính sắm món gì để em lọc đúng chương trình cho {x}?',
         'Dạ {xt} ơi, đợt này bên em có giá tốt lắm nè.|{X} đang quan tâm món nào để em xem chương trình cho {x} nha?'],
    s2: ['Dạ món này đang có giá tốt nha {x}. {X} dự tính ngân sách khoảng bao nhiêu để em chọn mẫu vừa túi tiền cho {x} ạ?',
         'Dạ có nha {x}. Nhà mình dùng cho mấy người, {x} muốn tầm giá khoảng bao nhiêu {x}?'],
    s3: ['Dạ tầm đó có mấy mẫu đang chạy giá tốt lắm {x}. {X} cho em xin số Zalo, em gửi {x} ảnh máy thật với giá chốt luôn nha.',
         'Dạ em chọn được vài mẫu hợp với {x} rồi nè. {X} để lại số điện thoại, em gửi {x} so sánh với giá tốt nhất nha.'] },
  { k: 'diachi', n: 'Địa chỉ, giờ mở cửa', kw: ['dia chi', 'o dau', 'cho nao', 'map', 'may gio', 'mo cua', 'dong cua', 'gio lam'],
    s1: ['Dạ cửa hàng em ở 07 Lê Văn Hiến, Ngũ Hành Sơn nè {x}, mở cửa 8h đến 22h mỗi ngày.|{X} tính ghé xem món gì để em chuẩn bị sẵn cho {x} nha?',
         'Dạ {xt} ghé 07 Lê Văn Hiến, Ngũ Hành Sơn nha, bên em mở 8h tới 22h.|{X} định xem món gì để em soạn sẵn cho {x} ạ?'],
    s2: ['Dạ món này em có sẵn nè {x}. {X} tính ghé khoảng mấy giờ để em đợi {x} ạ?',
         'Dạ được {x}. Khoảng mấy giờ {x} qua để em chuẩn bị sẵn máy cho {x} xem nha?'],
    s3: ['Dạ em đợi {x} nha. {X} cho em xin số điện thoại, lỡ {x} tìm đường không ra em gọi chỉ {x} liền ạ.',
         'Dạ vậy {x} để lại số điện thoại giúp em, em giữ sẵn máy và gọi {x} khi {x} tới nha.'] },
  { k: 'gia', n: 'Hỏi giá', kw: ['gia', 'bao nhieu', 'bn', 'nhieu tien', 'bao tien', 'nhiu', 'bnh'],
    s1: ['Dạ chào {xt} nha 😊|Mẫu này bên em có vài phiên bản, giá chênh nhau khá nhiều. {X} mua dùng cho phòng nào hay nhà mấy người vậy {x}?',
         'Dạ {xt} ơi, món này bên em có mấy dòng nè.|{X} dùng cho phòng bao nhiêu m² hay nhà mấy người để em báo đúng mẫu cho {x} ạ?'],
    s2: ['Dạ vậy là vừa đẹp luôn {x}. {X} có cần thêm tính năng gì không, kiểu tiết kiệm điện hay chạy êm vậy {x}?',
         'Dạ em hiểu rồi {x}. {X} dự tính tầm giá khoảng bao nhiêu để em chọn mẫu hợp với {x} nha?'],
    s3: ['Dạ mẫu này tháng này đang chạy giá tốt nha {x}. {X} cho em xin số Zalo, em gửi {x} ảnh máy thật với giá chốt luôn nha.',
         'Dạ em có mẫu hợp với {x} rồi nè, đang có giá tốt nữa. {X} để lại số điện thoại, em gửi {x} báo giá chi tiết nha.'] },
  { k: 'tuvan', n: 'Tư vấn chọn máy', kw: ['tu van', 'nen mua', 'loai nao', 'so sanh', 'chon', 'goi y', 'mau nao', 'hang nao'],
    s1: ['Dạ chào {xt}, {x} đang muốn tìm máy gì để em tư vấn nè?',
         'Dạ {xt} ơi, {x} đang tính mua món gì để em tư vấn cho {x} nha?'],
    s2: ['Dạ nhà mình mấy người dùng vậy {x}, {x} dự tính ngân sách khoảng bao nhiêu ạ?',
         'Dạ {x} dùng cho phòng bao nhiêu m² hay nhà mấy người, tầm giá {x} muốn khoảng bao nhiêu {x}?'],
    s3: ['Dạ với nhu cầu vậy em có 2, 3 mẫu rất hợp với {x}, đang chạy giá tốt nữa. {X} cho em xin số Zalo, em gửi {x} so sánh luôn nha.',
         'Dạ em chọn được mấy mẫu vừa ý {x} rồi nè. {X} để lại số điện thoại, em gửi {x} ảnh thật với giá chốt nha.'] },
  { k: 'chung', n: 'Chào hỏi chung', kw: [],
    s1: ['Dạ chào {xt} nha 😊|{X} đang tìm món gì để em tư vấn nè?',
         'Dạ Điện Máy Xanh 07 Lê Văn Hiến xin chào {xt} ạ.|{X} cần em hỗ trợ món gì nè {x}?'],
    s2: ['Dạ {x} dùng cho nhà mấy người hay phòng bao nhiêu m² vậy {x}?',
         'Dạ {x} dự tính tầm giá khoảng bao nhiêu để em chọn mẫu hợp với {x} nha?'],
    s3: ['Dạ em có mấy mẫu hợp với {x} rồi nè, đang chạy giá tốt nữa. {X} cho em xin số Zalo, em gửi {x} ảnh thật với giá chốt nha.',
         'Dạ em hiểu nhu cầu của {x} rồi. {X} để lại số điện thoại, em gửi {x} vài mẫu phù hợp nha.'] }
];
const BY_K = Object.fromEntries(FLOWS.map(f => [f.k, f]));

/** tình huống theo từ khoá (không dấu) */
export function detectFlow(text) {
  const t = ' ' + plain(text).replace(/[^a-z0-9% ]/g, ' ').replace(/\s+/g, ' ') + ' ';
  for (const f of FLOWS) if (f.kw.some(k => t.includes(' ' + k.trim() + ' '))) return f.k;
  return '';
}

/** điền xưng hô */
export function fill(tpl, x, nick) {
  if (x !== 'anh' && x !== 'chi') {   // chưa rõ anh hay chị: lời chào gọi "anh/chị", còn lại nói trống / "mình" cho tự nhiên
    return tpl.replace(/\{xt\}/g, 'anh/chị' + (nick ? ' ' + nick : '')).replace(/ \{x\}(?=[?.!,]| ạ| nha| ơi| liền| luôn|$)/g, '')
      .replace(/\{X\}/g, 'Mình').replace(/\{x\}/g, 'mình').replace(/\{t\}/g, nick || '');
  }
  const xx = x === 'chi' ? 'chị' : 'anh';
  return tpl.replace(/\{xt\}/g, xx + (nick ? ' ' + nick : '')).replace(/\{X\}/g, cap(xx)).replace(/\{x\}/g, xx).replace(/\{t\}/g, nick || '');
}

/**
 * Bước tiếp theo của máy.
 * st: { k, step, n } (trạng thái lưu ở chat_conv.bot) · text: tin khách vừa gửi · hasPhone
 * → { st, msgs: [..], urgent, stop } | null (không trả lời)
 */
export function nextReply(st, text, o) {
  st = Object.assign({ k: '', step: 0, n: 0 }, st || {});
  const rnd = a => a[Math.floor(Math.random() * a.length)];
  const say = t => fill(t, o.x, o.nick).split('|').map(s => s.trim()).filter(Boolean);
  if (o.phone && st.step >= 2 && !st.thanks && st.why !== 'staff' && !BY_K[st.k]?.urgent) {   // khách vừa gửi số → cảm ơn 1 lần, dừng
    st.stop = true; st.thanks = 1;
    return { st, msgs: say(rnd(['Dạ em lưu số của {x} rồi nha, chút em gọi {x} liền ạ.', 'Dạ em cảm ơn {x} nha, em nhắn Zalo / gọi {x} ngay đây ạ.'])) };
  }
  if (st.stop) return null;
  const k = detectFlow(text);
  if (!st.k || (st.k === 'chung' && k)) {   // bắt đầu hoặc đổi từ chào chung sang tình huống cụ thể
    const f = BY_K[k || 'chung'], next = st.k === 'chung' && k && f.s2 ? 2 : 1;
    st.k = f.k; st.step = next;
    if (f.urgent) st.stop = true;
    return { st, msgs: say(rnd(f['s' + next])), urgent: !!f.urgent };
  }
  const f = BY_K[st.k];
  if (!f || st.step >= 3 || !f['s' + (st.step + 1)]) { st.stop = true; return null; }   // hết kịch bản → để nhân viên
  st.step++;
  if (st.step === 3) st.stop = true;
  const m = st.step === 3 && o.known   // đã có SĐT khách → không xin nữa
    ? say(rnd(['Dạ em nắm nhu cầu của {x} rồi nha. Em gọi {x} theo số {x} đã để lại để tư vấn kỹ hơn liền ạ.', 'Dạ em hiểu rồi {x}. Chút em gọi {x} theo số {x} gửi, báo {x} chi tiết luôn nha.']))
    : say(rnd(f['s' + st.step]));
  if (st.step === 3 && o.closed) m.push(fill('Giờ này cửa hàng đóng cửa rồi, sáng mai em liên hệ {x} sớm nha.', o.x, o.nick));
  return { st, msgs: m };
}
