// Bot LINE · giọng nói với quản lý: xưng "em", có "dạ", "ạ" (anh chốt 25/12). Câu trong code viết gọn như cũ, lễ phép được thêm ở đây nên câu mới tự theo.
// {a} trong câu = cách gọi người đang nói (anh, chị…). Tin cho nhân viên không đi qua đây.
import { NMARK, norm } from './core.js';
const ICON = /^(?:[\p{Extended_Pictographic}\u2139\uFE0F\u200D]+\s*)+/u, HOI = /^(giao|gửi|ghi|nhắc|xem|lọc|so|gán|gỡ|xoá|bỏ qua|thông báo|quét|hồ sơ|thêm)\s/i;

/** Câu đơn của bot → câu lễ phép. loi = câu mở đầu khi phần sau là danh sách hoặc tin tag nhân viên */
export function lePhep(t, a, staff, loi, giuBot) {
  t = String(t || ''); a = a || 'Anh'; const g = s => s.replace(/\{a\}/g, a), dau = g(loi || 'Dạ, em gửi {a} ạ.');
  const em = s => giuBot ? s : s.replace(/(?<!tag )(?<![\p{L}\d])([Bb])ot(?![\p{L}\d])(?! LINE)/gu, (m, b) => b === 'B' ? 'Em' : 'em');
  const A = s => s.replace(/(^|[.?!:]\s)Anh (?=\p{L})/gu, (m, x) => x + a[0].toUpperCase() + a.slice(1) + ' ');
  const i0 = t.indexOf('\n'), d1 = i0 < 0 ? t : t.slice(0, i0);
  if (/^dạ(?!\p{L})/iu.test(t)) return g(em(t));
  if (d1.replace(ICON, '')[0] === NMARK || ICON.test(d1) && d1.indexOf(NMARK) >= 0 || i0 >= 0 && !/[.?!:]$/.test(d1.trim())) return dau + '\n' + t;
  t = A(t.replace(ICON, '')).replace(/(^|\n)VD: ?/g, '$1Ví dụ: ').replace(/([.?!] )VD: ?/g, '$1Ví dụ: ');
  const m = /^([\s\S]*?)([.?!]+)(?=\s|$)/.exec(t), nl = t.indexOf('\n'); let c = m && (nl < 0 || m[0].length <= nl) ? m[1] : nl < 0 ? t : t.slice(0, nl), q = m && c === m[1] ? m[2] : '', con = t.slice(c.length + q.length);
  if (/^ví dụ:/i.test(c)) return 'Dạ, ' + a + ' nói theo mẫu này giúp em ạ. ' + em(t);
  const ten = (staff || []).some(n => { const k = n.replace(/\s*\(.*$/, ''); return c === k || c.startsWith(k + ' ') || c.startsWith(k + ',') || c.startsWith(k + ':'); });
  const thuong = s => ten || s.startsWith(a + ' ') || /^\p{Lu}{2}|^\p{Lu}[\s.]|^(Event|Realtime|Dashboard|App|Facebook|Zalo|Gemini)/u.test(s) ? s : s[0].toLowerCase() + s.slice(1);
  if (/\?/.test(q) && /^hồ sơ\s/i.test(c)) c = a + ' muốn xem ' + thuong(c); else if (/\?/.test(q) && HOI.test(c)) c = a + ' muốn ' + thuong(c); else if (/\?/.test(q) && /^(muốn|cần)\s/i.test(c)) c = a + ' ' + thuong(c);
  else if (/^(đã(?! quá)|vừa|chưa (gán|rõ|hiểu|thấy)|không (thấy|có (đơn|việc|yêu cầu|biên bản)))(?!\p{L})/iu.test(c)) c = 'em ' + thuong(c).replace(/^không có/, 'kiểm tra thì không có'); else if (/^thiếu\s/i.test(c)) c = 'em còn ' + thuong(c); else c = thuong(c);
  // câu sau là lời chỉ cách làm: "Nói …" → "Anh nói …"
  if (!giuBot) con = con.replace(/([.?!] |^ )(Nói|Gõ|Ghi|Bật|Up|Tải|Chọn|Nhắn|Tag|Sau|Cho|Vào|Hỏi|Bỏ câu)(?= )/gu, (x, p, w) => w === 'Sau' || w === 'Bỏ câu' ? x : p + a[0].toUpperCase() + a.slice(1) + ' ' + w.toLowerCase());
  if (!/(^|\s)ạ$/.test(c) && !/:$/.test(c)) c += ' ạ'; return g(em('Dạ, ' + c + (q || (con ? '' : '.')) + con));
}

/** Câu mở đầu trước thẻ / trước tin tag, theo việc vừa làm */
const MUC = { jobcard: 'Jobcard chưa xử lý', phep: 'tình hình đăng ký phép', kem: 'các bạn đang được kèm', chamcong: 'tình hình chấm công', doctin: 'tình hình đọc tin trong app', baohanh: 'phiếu bảo hành khách', dien: 'doanh thu từng ngày', realtime: 'doanh số hôm nay', cuoingay: 'số cuối ngày', doso: 'doanh số tháng này', tdst: 'thi đua siêu thị', quy: 'tiền các bạn đang giữ', congno: 'công nợ', don: 'đơn chưa gán', maycu: 'máy cũ', cong: 'xác nhận công', homnay: 'việc cần xử lý', event: 'số Event', lich: 'lịch làm việc', viec: 'việc đang chờ', baocao: 'việc hằng ngày', sodo: 'sơ đồ vệ sinh', khuvs: 'phân công khu vệ sinh', duyet: 'đơn chờ duyệt', vipham: 'sổ vi phạm', tuongtac: 'tương tác trong nhóm', danam: 'tình hình đã nắm', ctnv: 'thi đua chi tiết', kiemke: 'tình hình kiểm kê', cuoica: 'bảng Cuối ca', khach: 'tin nhắn khách', toroi: 'tình hình tờ rơi', vpp: 'đơn VPP', camket: 'cam kết', chuyencan: 'chuyên cần', snv: 'sổ nhắc việc', bg: 'báo giá', dk: 'việc định kỳ', phancong: 'phân công', kehoach: 'kế hoạch tháng', vtb: 'đơn gửi vùng', tuan: 'so sánh tuần', gopy: 'góp ý', nganh: 'ngành hàng', conthieu: 'số còn thiếu', toinay: 'dự kiến tối nay', monday: 'môn cần đẩy', sosanh: 'so sánh 2 ngày', soban: 'so sánh các bạn', nhieungay: 'số nhiều ngày', quyst: 'quỹ siêu thị', pg: 'tình hình PG' };
export function loiDan(o) {
  if (!o) return ''; const gui = x => 'Dạ, em gửi {a} ' + x + ' ạ.';
  if (o.doi) return 'Dạ, em gửi {a} danh sách và nhắn các bạn phản hồi ngay ạ.';
  if (o.k === 'doi') return 'Dạ, em nhắn ' + (o.ten && o.ten.length === 1 ? 'bạn' : 'các bạn') + ' phản hồi ngay ạ.';
  if (o.k === 'tag') return 'Dạ, em nhắn ' + (Array.isArray(o.to) && o.to.length === 1 ? 'bạn' : 'các bạn') + ' ngay ạ.';
  if (o.k === 'loc') return gui(o.d === 'thang' ? 'doanh số tháng này' : o.d === 'qua' ? 'doanh số hôm qua' : o.d === 'nay' ? 'doanh số hôm nay' : 'doanh số ngày ' + String(o.d).slice(8) + '/' + String(o.d).slice(5, 7));
  if (o.k === 'mon') return gui(typeof o.mon === 'string' ? 'thi đua môn này' : 'thi đua ' + o.mon.join(', ')); if (o.k === 'nv') return gui(o.ten.length === 1 ? 'thông tin của ' + o.ten[0] : 'số của ' + o.ten.length + ' bạn');
  if (o.k === 'bc') return gui('báo cáo'); if (o.k === 'xem') return gui(MUC[o.cd] || 'thông tin'); if (o.k === 'dem') return 'Dạ, em kiểm tra rồi ạ.'; if (o.k === 'gt') return o.act === 'chua' && o.nhac ? 'Dạ, em nhắc lại các bạn ngay ạ.' : 'Dạ, em gửi {a} tình hình giải trình ạ.';
  if (o.k === 'mo') return 'Dạ, việc này {a} mở app giúp em ạ.'; if (o.k === 'hd') return 'Dạ, em gửi hướng dẫn ngay ạ.'; if (o.k === 'nhac') return 'Dạ, em nhắc ngay ạ.'; if (o.k === 'duyet') return gui('đơn chờ duyệt');
  if (o.k === 'lenh') return { giao: 'Dạ, em đã giao việc ạ.', xong: 'Dạ, em đã ghi nhận ạ.', trienkhai: 'Dạ, em đã đăng thông báo ạ.', loi: 'Dạ, em đã ghi nhận ạ.', nhac: 'Dạ, em đã ghi nhận ạ.', tre: 'Dạ, em đã ghi nhận ạ.', xlkl: 'Dạ, em đã ghi nhận ạ.', xemtb: gui('thông báo này'), anh: gui('báo cáo'), trethang: gui('bảng trễ tháng'), anhvs: gui('ảnh vệ sinh'), sovp: gui('sổ vi phạm'), fbxem: gui('bài share'), chay: 'Dạ, em cho máy quét ngay ạ.', fbthem: 'Dạ, em đã thêm bài ạ.' }[o.key] || '';
  return '';
}
