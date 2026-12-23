// 🤖 TRẢ LỜI TỰ ĐỘNG THEO TÌNH HUỐNG (app 4.6.0) — giọng nhân viên tư vấn Điện Máy Xanh lâu năm.
// Hỏi từng bước: B1 chào + hỏi nhu cầu → B2 hỏi thêm → B3 tư vấn ngắn + xin SĐT có lý do. Nhân viên trả lời là máy dừng.
// Gọi khách: khách tự xưng "anh"/"a" → anh, "chị"/"c" → chị; chưa xưng thì đoán theo tên (Thị → chị, Văn → anh, danh sách tên).
// {x} = anh|chị|anh/chị, {X} = viết hoa, {t} = tên gọi, {xt} = "anh Thọ" / "anh/chị" khi chưa có tên.

/** bỏ dấu, chữ thường */
export function plain(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
}

/* ---------- so từ khoá có dấu (4.36.0) ----------
   Khách gõ có dấu thì phải khớp đúng dấu ("tự động" ≠ "tủ đông", "bao quát" ≠ "quạt"); gõ không dấu thì so không dấu. */
const TONE = /[\u0300\u0301\u0303\u0309\u0323]/g;
const keyOf = w => { const d = w.normalize('NFD'), t = (d.match(TONE) || []).join(''); return d.replace(TONE, '') + t; };   // "hoà" = "hòa"
export const toks = t => (String(t || '').toLowerCase().normalize('NFC').match(/[\p{L}\p{N}]+/gu) || []).map(w => ({ w, k: keyOf(w), p: plain(w) }));
/** T: toks(tin khách) · kw: từ khoá CÓ DẤU ("máy sấy quần áo") */
export function hasKw(T, kw) {
  const K = toks(kw), n = K.length;
  for (let i = 0; n && i + n <= T.length; i++) if (K.every((k, j) => { const t = T[i + j]; return t.k === k.k || (t.w === t.p && t.p === k.p); })) return true;
  return false;
}
/** "tv" là tư vấn hay tivi: "tv giúp c", "tv cho mình", "nhờ e tv" → "tư vấn"; "tv samsung", "mua tv", "tv cho phòng khách" → giữ nguyên */
const NG = 'em|e|chị|chi|c|anh|a|mình|minh|mk|tôi|toi|t|bạn|ban|b|shop|với|voi|nha|nhé|nhe|đi|di|ạ|dùm|dum|giùm|gium|giúp|giup|hộ|ho|kỹ|ky|thêm|them';
const TV1 = new RegExp('(^|[^\\p{L}\\p{N}])tv(?=\\s+(?:(?:cho|giúp|giup|giùm|gium|dùm|dum|hộ)\\s+(?:' + NG + ')|' + NG + ')(?:[^\\p{L}\\p{N}]|$))', 'giu');
const TV2 = /(nhờ|nho|được|dc|đc|cần|can|xin|để)(\s+(?:em|e|shop|bạn|b|ad))\s+tv(?=[^\p{L}\p{N}]|$)/giu;
export const boTv = t => String(t || '').normalize('NFC').replace(TV1, '$1tư vấn').replace(TV2, '$1$2 tư vấn');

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
    s1: ['Dạ chào {xt} nha 😊|{X} đang xem mẫu nào vậy {x}? Gửi em tên máy hoặc tấm ảnh, em báo đúng giá cho {x} liền.',
         'Dạ {xt} ơi, em báo giá liền nè.|{X} gửi giúp em tên máy hay ảnh mẫu {x} đang xem nha.'],
    s2: ['Dạ em xem rồi {x}. {X} dự tính tầm giá khoảng bao nhiêu để em xem thêm mẫu nào đang chạy giá tốt cho {x} nha?',
         'Dạ em hiểu rồi {x}. {X} muốn lấy trong tháng này hay còn tham khảo thêm vậy {x}?'],
    s3: ['Dạ mẫu này tháng này đang chạy giá tốt nha {x}. {X} cho em xin số Zalo, em gửi {x} ảnh máy thật với giá chốt luôn nha.',
         'Dạ em có mẫu hợp với {x} rồi nè, đang có giá tốt nữa. {X} để lại số điện thoại, em gửi {x} báo giá chi tiết nha.'] },
  { k: 'tuvan', n: 'Tư vấn chọn máy', kw: ['tu van', 'nen mua', 'loai nao', 'so sanh', 'chon', 'goi y', 'mau nao', 'hang nao'],
    s1: ['Dạ chào {xt}, {x} đang muốn tìm máy gì để em tư vấn nè?',
         'Dạ {xt} ơi, {x} đang tính mua món gì để em tư vấn cho {x} nha?'],
    s2: ['Dạ {x} đang tính sắm món gì vậy {x}, tivi, tủ lạnh, máy lạnh hay món nào ạ?',
         'Dạ {x} dự tính ngân sách khoảng bao nhiêu để em chọn mẫu hợp với {x} nha?'],
    s3: ['Dạ với nhu cầu vậy em có 2, 3 mẫu rất hợp với {x}, đang chạy giá tốt nữa. {X} cho em xin số Zalo, em gửi {x} so sánh luôn nha.',
         'Dạ em chọn được mấy mẫu vừa ý {x} rồi nè. {X} để lại số điện thoại, em gửi {x} ảnh thật với giá chốt nha.'] },
  { k: 'chung', n: 'Chào hỏi chung', kw: [],
    s1: ['Dạ chào {xt} nha 😊|{X} đang tìm món gì để em tư vấn nè?',
         'Dạ Điện Máy Xanh 07 Lê Văn Hiến xin chào {xt} ạ.|{X} cần em hỗ trợ món gì nè {x}?'],
    s2: ['Dạ {x} đang tính sắm món gì vậy {x}, tivi, tủ lạnh, máy lạnh hay món nào ạ?',
         'Dạ {x} cần em tư vấn món gì vậy {x}?'],
    s3: ['Dạ em có mấy mẫu hợp với {x} rồi nè, đang chạy giá tốt nữa. {X} cho em xin số Zalo, em gửi {x} ảnh thật với giá chốt nha.',
         'Dạ em hiểu nhu cầu của {x} rồi. {X} để lại số điện thoại, em gửi {x} vài mẫu phù hợp nha.'] }
];
const BY_K = Object.fromEntries(FLOWS.map(f => [f.k, f]));

/* ---------- câu hỏi theo loại hàng (4.8.0) ----------
   Tình huống hỏi giá / tư vấn / khuyến mãi / chào chung: biết khách hỏi món gì thì hỏi đúng thứ cần cho món đó
   (tủ lạnh hỏi số người, máy lạnh hỏi m², máy giặt hỏi kg, tivi hỏi inch...). q = câu hỏi đầu, q2 = câu hỏi thêm. */
export const PRODS = {
  quat: { n: 'Quạt', kw: ['quạt'],
    q: ['{X} cần quạt đứng, quạt treo tường hay quạt điều hoà hơi nước vậy {x}?', 'Quạt này {x} để phòng nào vậy {x}, phòng có rộng không ạ?'],
    q2: ['{X} có cần loại có điều khiển, chạy êm cho phòng ngủ không {x}?', '{X} thích loại tiết kiệm điện (động cơ DC) không {x}?'] },
  maylanh: { n: 'Máy lạnh', kw: ['máy lạnh', 'điều hoà', 'maylanh', 'dieuhoa', 'ml'],
    q: ['Phòng {x} định lắp rộng khoảng bao nhiêu m² vậy {x}? Phòng có bị nắng chiều không {x}?', 'Máy lạnh này {x} lắp cho phòng khoảng bao nhiêu m² vậy {x}, phòng ngủ hay phòng khách ạ?'],
    q2: ['{X} thích loại Inverter tiết kiệm điện hay loại thường cho đỡ chi phí ban đầu {x}?', 'Nhà mình có hay mở máy cả ngày không {x}? Mở nhiều thì em khuyên Inverter cho đỡ tiền điện nha.'] },
  tulanh: { n: 'Tủ lạnh', kw: ['tủ lạnh', 'tulanh', 'tl', 'tủ đông', 'tủ mát'],
    q: ['Nhà mình khoảng mấy người dùng vậy {x}? {X} thích tủ ngăn đá trên hay loại 2 cánh mở ngang ạ?', 'Tủ này nhà mình mấy người dùng vậy {x}, có hay trữ đồ đông nhiều không {x}?'],
    q2: ['Chỗ đặt tủ ở nhà {x} rộng chừng bao nhiêu, ngang khoảng 60 hay 70cm vậy {x}?', '{X} có cần lấy nước ngoài hay làm đá tự động không {x}?'] },
  maygiat: { n: 'Máy giặt', kw: ['máy giặt', 'maygiat', 'mg', 'giặt sấy'],
    q: ['Nhà mình mấy người vậy {x}? {X} thích máy cửa trên hay cửa ngang ạ?', 'Nhà {x} khoảng mấy người, hay giặt chăn mền không {x}?'],
    q2: ['{X} có cần sấy luôn không, hay chỉ giặt thôi {x}?', 'Chỗ để máy nhà {x} có rộng không, để trong nhà hay ngoài ban công {x}?'] },
  maysay: { n: 'Máy sấy quần áo', kw: ['máy sấy quần áo', 'máy sấy đồ', 'sấy quần áo', 'sấy đồ', 'máy sấy'],
    q: ['Nhà mình mấy người để em chọn đúng cỡ máy sấy cho {x} nha?', 'Máy sấy này nhà mấy người dùng vậy {x}, có hay sấy chăn mền không ạ?'],
    q2: ['Chỗ đặt máy sấy có đường thoát hơi ra ngoài không {x}, hay để trong phòng kín ạ?', '{X} định để máy sấy riêng hay xếp chồng lên máy giặt vậy {x}?'] },
  tivi: { n: 'Tivi', kw: ['tivi', 'tv', 'ti vi', 'smart tv'],
    q: ['{X} định để tivi ở phòng khách hay phòng ngủ, ngồi xem cách khoảng mấy mét vậy {x}?', 'Tivi này {x} để phòng nào vậy {x}, {x} muốn tầm bao nhiêu inch ạ?'],
    q2: ['{X} hay xem YouTube, Netflix hay chủ yếu xem truyền hình vậy {x}?', '{X} có cần loại khiển bằng giọng nói tiếng Việt không {x}?'] },
  nuocnong: { n: 'Máy nước nóng', kw: ['nước nóng', 'nóng lạnh', 'bình nóng'],
    q: ['Nhà {x} dùng cho mấy phòng tắm vậy {x}? {X} muốn loại có bình chứa hay làm nóng trực tiếp ạ?', 'Máy này {x} lắp cho phòng tắm nào, nhà mình mấy người tắm vậy {x}?'],
    q2: ['Nhà {x} có dùng năng lượng mặt trời chưa {x}, hay lắp mới hoàn toàn ạ?', '{X} có cần loại có bơm trợ lực cho nước mạnh không {x}?'] },
  locnuoc: { n: 'Máy lọc nước', kw: ['lọc nước'],
    q: ['Nhà mình mấy người dùng vậy {x}? Nước nhà {x} là nước máy hay nước giếng ạ?', 'Nguồn nước nhà {x} là nước máy hay giếng khoan vậy {x}, nhà mình mấy người uống ạ?'],
    q2: ['{X} có cần nước nóng lạnh luôn không {x}?', '{X} muốn đặt máy dưới bồn rửa hay để đứng riêng {x}?'] },
  giadung: { n: 'Gia dụng', kw: ['nồi cơm', 'nồi chiên', 'lò vi sóng', 'bếp từ', 'bếp ga', 'bếp gas', 'bếp hồng ngoại', 'ấm siêu tốc', 'máy xay', 'nồi áp suất', 'máy hút bụi', 'robot hút', 'bàn ủi', 'máy ép', 'lò nướng', 'hút mùi'],
    q: ['Nhà mình khoảng mấy người ăn vậy {x}?', 'Món này {x} mua dùng cho nhà mấy người vậy {x}?'],
    q2: ['{X} thích loại cơ dễ dùng hay loại điện tử nhiều chế độ {x}?', '{X} mua dùng hay mua tặng vậy {x}?'] },
  dienthoai: { n: 'Điện thoại, laptop', kw: ['điện thoại', 'iphone', 'ip', 'galaxy', 'oppo', 'vivo', 'realme', 'laptop', 'máy tính', 'macbook', 'ipad', 'tablet', 'đồng hồ'],
    q: ['{X} dùng chủ yếu để làm gì vậy {x}, chơi game, chụp ảnh hay công việc ạ?', 'Máy này {x} mua cho mình dùng hay mua cho người nhà vậy {x}, dùng nhiều nhất việc gì ạ?'],
    q2: ['{X} thích iPhone hay Android, tầm giá khoảng bao nhiêu vậy {x}?', '{X} có máy cũ muốn thu cũ đổi mới không {x}? Bên em có trợ giá thu cũ nữa đó.'] }
};
const ASK = new Set(['gia', 'tuvan', 'chung', 'khuyenmai']);
const BUDGET = ['{X} dự tính tầm giá khoảng bao nhiêu để em chọn mẫu hợp với {x} nha?', '{X} muốn tầm giá khoảng bao nhiêu vậy {x}?'];
/** loại hàng theo từ khoá (không dấu) → khoá PRODS | '' */
export function detectProd(text) {
  const T = toks(boTv(text).replace(/số điện thoại|so dien thoai|gọi điện thoại/gi, ' '));
  if (hasKw(T, 'sấy tóc')) return 'giadung';
  for (const k of Object.keys(PRODS)) if (PRODS[k].kw.some(w => hasKw(T, w))) return k;
  return '';
}

/* ---------- câu hỏi nhanh ---------- */
const FAQ = {
  diachi: ['Dạ cửa hàng em ở 07 Lê Văn Hiến, Ngũ Hành Sơn, Đà Nẵng nha {x}, mở cửa từ {open} đến {close} mỗi ngày ạ.',
           'Dạ {x} ghé 07 Lê Văn Hiến, Ngũ Hành Sơn nha, bên em mở {open} tới {close} hằng ngày luôn ạ.'],
  giaolap: ['Dạ bên em có giao tận nhà và lắp đặt tận nơi nha {x}, khu gần cửa hàng thường giao được trong ngày. Đơn từ 500 nghìn trở lên giao miễn phí, dưới 500 nghìn thì phí tuỳ xa gần ạ.',
            'Dạ có giao và lắp tận nhà nha {x}, gần thì giao trong ngày luôn. Đơn từ 500 nghìn trở lên bên em giao miễn phí, dưới 500 nghìn thì tính phí tuỳ xa gần ạ.'],
  tragop: ['Dạ bên em có trả góp qua thẻ tín dụng và công ty tài chính nha {x}, nhiều món góp 0%, thường chỉ cần CCCD. Nhân viên em tính số tiền mỗi tháng cụ thể cho {x} nha.',
           'Dạ góp được nha {x}, có món góp 0% luôn, giấy tờ thường chỉ cần CCCD. Em tính cụ thể mỗi tháng bao nhiêu cho {x} nha.']
};
const hmTxt = hm => { const [h, m] = String(hm).split(':'); return (+h) + 'h' + (+m ? m : ''); };
/** câu hỏi nhanh theo từ khoá → khoá FAQ | '' */
export function faqKey(text) {
  const t = ' ' + plain(text).replace(/[^a-z0-9% ]/g, ' ').replace(/\s+/g, ' ') + ' ';
  for (const k of Object.keys(FAQ)) if (BY_K[k].kw.some(w => t.includes(' ' + w.trim() + ' '))) return k;
  return '';
}

/** tình huống theo từ khoá (không dấu) */
export function detectFlow(text) {
  const t = ' ' + plain(text).replace(/[^a-z0-9% ]/g, ' ').replace(/\s+/g, ' ') + ' ';
  for (const f of FLOWS) if (f.kw.some(k => t.includes(' ' + k.trim() + ' '))) return f.k;
  return '';
}

/** điền xưng hô */
export function fill(tpl, x, nick) {
  if (x !== 'anh' && x !== 'chi') {   // chưa rõ anh hay chị: lời chào gọi "anh/chị", còn lại nói trống / "mình" cho tự nhiên
    return tpl.replace(/\{xt\}/g, 'anh/chị' + (nick ? ' ' + nick : '')).replace(/ \{x\}(?=[?.!,]| ạ| nha| ơi| liền| luôn|$)/g, (m, off, str) => /(với|cho|của|gọi|giúp)$/.test(str.slice(0, off)) ? m : '')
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
  // câu hỏi nhanh (địa chỉ, giờ, giao lắp, trả góp): trả lời ngay mỗi loại 1 lần, kể cả khi kịch bản đã dừng (4.8.6)
  const fq = faqKey(text);
  if (fq && st.k && st.why !== 'staff' && !(st.faq || {})[fq] && (st.stop || st.k !== fq)) {
    st.faq = Object.assign({}, st.faq, { [fq]: 1 });
    return { st, msgs: say(rnd(FAQ[fq]).replace('{open}', hmTxt(o.open || '08:00')).replace('{close}', hmTxt(o.close || '22:00'))) };
  }
  if (st.stop) return null;
  const k = detectFlow(text), pk = detectProd(text);
  if (pk) st.p = pk;
  const P = st.p && PRODS[st.p];
  /** câu theo loại hàng cho bước 1 / 2 (null = dùng câu chung của tình huống) */
  const prodSay = (fk, step) => {
    if (!P || !ASK.has(fk)) return null;
    if (step === 1) {
      st.pq = 1;
      const g = rnd(['Dạ chào {xt} nha 😊', 'Dạ {xt} ơi, em chào {x} ạ.']) + (fk === 'gia' ? ' Dòng này bên em có nhiều phiên bản, giá chênh nhau khá nhiều nha.' : fk === 'khuyenmai' ? ' Đợt này bên em đang chạy giá tốt nè.' : '');
      return say(g + '|' + rnd(P.q));
    }
    if (step === 2) { const q = st.pq ? rnd(P.q2 || BUDGET) : rnd(P.q); st.pq = 1; return say(rnd(['Dạ em hiểu rồi {x}. ', 'Dạ vâng {x}. ', 'Dạ em ghi lại rồi nha {x}. ']) + q); }
    return null;
  };
  if (!st.k || (st.k === 'chung' && k)) {   // bắt đầu hoặc đổi từ chào chung sang tình huống cụ thể
    const f = BY_K[k || 'chung'], next = st.k === 'chung' && k && f.s2 ? 2 : 1;
    st.k = f.k; st.step = next;
    if (f.urgent) st.stop = true;
    return { st, msgs: prodSay(f.k, next) || say(rnd(f['s' + next])), urgent: !!f.urgent };
  }
  const f = BY_K[st.k];
  if (!f || st.step >= 3 || !f['s' + (st.step + 1)]) { st.stop = true; return null; }   // hết kịch bản → để nhân viên
  st.step++;
  if (st.step === 3) st.stop = true;
  const m = st.step === 3 && o.known   // đã có SĐT khách → không xin nữa
    ? say(rnd(['Dạ em nắm nhu cầu của {x} rồi nha. Em gọi {x} theo số {x} đã để lại để tư vấn kỹ hơn liền ạ.', 'Dạ em hiểu rồi {x}. Chút em gọi {x} theo số {x} gửi, báo {x} chi tiết luôn nha.']))
    : prodSay(f.k, st.step) || say(rnd(f['s' + st.step]));
  if (st.step === 3 && o.closed) m.push(fill('Giờ này cửa hàng đóng cửa rồi, sáng mai em liên hệ {x} sớm nha.', o.x, o.nick));
  return { st, msgs: m };
}
