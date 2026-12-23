// MÁY LÀM VIỆC NHƯ NHÂN VIÊN (4.38.0, anh duyệt 23/12): báo giá 1 chạm · hỏi lại sau báo giá · hồ sơ khách · tự học mỗi tuần.
// File này chỉ có hàm tính toán, không đọc ghi dữ liệu; chat.js gọi vào. Thử: node app/tools/thu-bot.mjs
import { plain, fill } from './chatbot.js';
import { gemini, hasPrice, kindsIn, boTen, boMocGiao } from './chatai.js';

const H = 3600e3;
const VN = 7 * H;
const THU = ['Chủ nhật', 'thứ Hai', 'thứ Ba', 'thứ Tư', 'thứ Năm', 'thứ Sáu', 'thứ Bảy'];
const pad = n => String(n).padStart(2, '0');
const vn = t => new Date(t + VN);
const ngay = t => vn(t).toISOString().slice(0, 10);
const moc = (d, min) => Date.parse(d + 'T' + pad(Math.floor(min / 60)) + ':' + pad(min % 60) + ':00+07:00');
const clip = (s, n) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);

/** "Thứ Tư 23/12/2026, 15:20" cho AI biết hôm nay */
export const nayTxt = t => { const d = vn(t); return THU[d.getUTCDay()] + ' ' + pad(d.getUTCDate()) + '/' + pad(d.getUTCMonth() + 1) + '/' + d.getUTCFullYear() + ' (' + ngay(t) + '), ' + pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()); };

/* ---------------- báo giá 1 chạm ---------------- */
/** Số nhân viên gõ → đồng: "5990", "5.990", "5tr99", "5,99", "5990000", "990k" → 5990000 / 990000; sai → 0 */
export function docGia(s) {
  let t = String(s == null ? '' : s).toLowerCase().replace(/\s+/g, '').replace(/(vnđ|vnd|đồng|đ|₫)$/, '');
  if (!t) return 0;
  let m = /^(\d+)(?:tr|triệu|trieu|củ|cu)(\d{1,3})$/.exec(t);   // 5tr9, 5tr99, 5tr990
  if (m) return +m[1] * 1e6 + +m[2].padEnd(3, '0') * 1e3;
  m = /^(\d+(?:[.,]\d{1,3})?)(?:tr|triệu|trieu|củ|cu)$/.exec(t);
  if (m) return Math.round(parseFloat(m[1].replace(',', '.')) * 1e6);
  m = /^(\d{1,3}(?:[.,]\d{3})+|\d+)(?:k|nghìn|ngàn)$/.exec(t);
  if (m) return +m[1].replace(/[.,]/g, '') * 1e3;
  m = /^(\d{1,2})[.,](\d{1,2})$/.exec(t);   // 5,99 = 5,99 triệu
  if (m) return Math.round(parseFloat(m[1] + '.' + m[2]) * 1e6);
  if (!/^(\d+|\d{1,3}([.,]\d{3})+)$/.test(t)) return 0;
  const n = +t.replace(/[.,]/g, '');
  return n < 100 ? n * 1e6 : n < 100000 ? n * 1e3 : n;   // 5 → 5 triệu · 5990 → 5.990.000
}
export const giaTxt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + 'đ';
/** Tin nhân viên gõ có số tiền thật ("990k", "5.990.000", "5tr9")? */
export const coSoTien = t => /\d\s*(k|đ|₫|vnđ|vnd|tr|triệu|trieu|củ)(?![\p{L}])|\d\s*tr\s*\d|\d{1,3}([.,]\d{3}){2,}|(?<!\d)\d{1,3}[.,]\d{3}(?![\d.,])/iu.test(boMocGiao(t).replace(/https?:\S+|(?:\+?84|0)[\d .-]{8,12}\d/g, ' '));

/** Khách đang hỏi giá mẫu nào → tên để điền sẵn. a: { ma, sp, hang, co, nsach, prods, text: tin khách } (kết quả AI) · st.cards = thẻ mẫu đã gửi */
export function mauHoi(st, a) {
  a = a || {};
  const cards = (st.cards || []).map(x => clip(x, 90)), co = clip([a.sp, a.hang, a.co].filter(Boolean).join(' '), 90), hoa = s => s ? s[0].toUpperCase() + s.slice(1) : '';
  if (a.ma) { const k = plain(a.ma).replace(/[^a-z0-9]/g, ''), c = cards.find(x => plain(x).replace(/[^a-z0-9]/g, '').includes(k)); return [c || hoa(clip([a.sp, a.hang, a.ma].filter(Boolean).join(' '), 90))]; }
  const so = /(?:mẫu|cái|con|số)(?: số| thứ)? (\d)(?!\d|[.,]\d|\s*(?:lít|kg|hp|inch|người))/iu.exec(a.text || ''); if (so && cards[+so[1] - 1]) return [cards[+so[1] - 1]];
  if ((a.prods || []).length) return a.prods.map(p => clip(p.name, 90)).slice(0, 5);
  if (cards.length && !a.nsach) {
    const K = new Set(kindsIn(a.sp || '')), hop = cards.filter(c => (!K.size || !kindsIn(c).length || kindsIn(c).some(k => K.has(k))) && (!a.hang || plain(c).includes(plain(a.hang))));
    if (hop.length) return hop.slice(0, 5);
  }
  return co ? [hoa(co)] : [];
}
const thuong = s => /^\p{Lu}\p{Ll}/u.test(s) && kindsIn(s.split(' ').slice(0, 4).join(' ')).length ? s[0].toLowerCase() + s.slice(1) : s;
/** Câu báo giá. o: { items:[{ten,gia}], ghi, x, nick, v } → chữ gửi khách (giá do nhân viên nhập) */
export function cauGia(o) {
  const L = o.items, ghi = clip(o.ghi, 200), v = Math.abs(o.v || 0) % 2;
  const than = L.length === 1 ? (v ? 'Dạ em gửi giá {x} nha: ' + thuong(L[0].ten) + ' đang là ' + giaTxt(L[0].gia) + ' ạ.' : 'Dạ ' + thuong(L[0].ten) + ' bên em đang chạy giá tốt ' + giaTxt(L[0].gia) + ' nha {x}.')
    : 'Dạ em gửi giá {x} xem nha:\n' + L.map(i => i.ten + ': ' + giaTxt(i.gia)).join('\n');
  const g = ghi ? (L.length > 1 ? '\n' : ' ') + ghi[0].toUpperCase() + ghi.slice(1) + (/[.!?…]$/.test(ghi) ? '' : '.') : '';
  return fill(than, o.x, o.nick) + g + (L.length > 1 && !g ? '\n' : ' ') + fill(L.length > 1 ? '{X} ưng mẫu nào thì nhắn em, hoặc ghé 07 Lê Văn Hiến xem máy trực tiếp nha.' : '{X} ưng thì nhắn em, hoặc ghé 07 Lê Văn Hiến xem máy trực tiếp nha.', o.x, o.nick);
}
export const khoaTen = t => plain(t).replace(/[^a-z0-9]+/g, ' ').trim().slice(0, 90);

/* ---------------- hỏi lại sau báo giá ---------------- */
/** Giờ nhắn lại: hôm sau 09:00 (hoặc 1 giờ sau mở cửa); Facebook chỉ cho gửi trong 24 giờ từ tin cuối của khách nên nếu lỡ thì gửi tối cùng ngày. 0 = không kịp.
 *  o: { at: tin cuối của cửa hàng, lastIn, src, open, close (phút) } */
export function gioHoi(o) {
  const han = o.lastIn + (o.src === 'fb' ? 23.5 * H : 6.8 * 24 * H), d0 = ngay(o.at), d1 = ngay(o.at + 24 * H);
  const mai = moc(d1, Math.max(o.open + 60, 540));
  if (mai <= han) return mai;
  const toi = Math.max(o.at + 3 * H, moc(d0, 1140));
  if (toi <= moc(d0, o.close - 60) && toi <= han) return toi;
  const som = moc(d1, o.open + 5);
  return som <= han ? som : 0;
}
/** Khách đã mua, đã chốt, đã từ chối → không nhắn lại */
export const thoiHoi = L => L.some(t => /(mua (rồi|r)(?!\p{L})|đã mua|(không|ko|k|khỏi|thôi) (mua|cần|lấy)|để (khi|lúc) khác|chỗ khác|(?<!\p{L})chốt|đặt (cọc|hàng|máy|luôn)|lấy (luôn|cái|con|mẫu|máy)|giao (cho|qua|tới|về|luôn)|chuyển khoản|(?<!\p{L})ck(?!\p{L})|đừng (nhắn|gọi))/iu.test(String(t || '').normalize('NFC')));
export function cauHoiLai(o) {
  const sp = clip(o.sp, 40).toLowerCase(), luc = o.homQua ? 'hôm qua' : 'lúc nãy';
  const L = ['Dạ {xt} ơi, giá ' + (sp ? sp + ' ' : 'máy ') + 'em gửi ' + luc + ' {x} xem thấy sao ạ? Rảnh {x} ghé 07 Lê Văn Hiến xem máy trực tiếp nha, cửa hàng mở tới ' + (o.close || '22:00') + '.',
    'Dạ {xt} ơi, {x} xem giá ' + (sp ? sp + ' ' : 'máy ') + luc + ' còn phân vân chỗ nào không ạ? {X} nhắn em, hoặc ghé 07 Lê Văn Hiến xem máy tận nơi nha.'];
  return fill(L[Math.abs(o.v || 0) % 2], o.x, o.nick);
}

/* ---------------- trực thay ---------------- */
/** Tin chỉ là cảm ơn / ok / nhãn dán: khách không chờ trả lời */
export const khoiDap = t => { const p = plain(t).replace(/\[[^\]]*\]/g, m => /anh/.test(m) && !/nhan dan/.test(m) ? ' anhgui ' : ' ').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); return !p || /^((da|vang|ok|oke|okie|okay|uh|u|um|uhm|duoc|dc|roi|r|cam on|cam onn|thank|thanks|thank you|tks|hihi|hi|e|em|shop|ban|nhe|nha|nhieu|a|c|anh|chi|chao|bye)( |$))+$/.test(p); };

/** Khách báo nhân viên đã liên hệ rồi, đang nói chuyện chỗ khác → máy không chen */
export const daLienHe = t => / (nhan vien|nv|em|ben em|shop|ban|co ban|truc) (\w+ ){0,3}?(da |vua |moi )(lien he|goi|nhan|tu van|alo|dien|ket ban|ib|inbox)/.test(' ' + plain(t).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ') + ' ') && !/\?|chưa|không|(^|\s)(ko|k|hông|hong)(\s|$)/iu.test(t);

/* ---------------- hồ sơ khách ---------------- */
/** Lịch hẹn AI đọc được "2026-12-25 17:00" → { d, t } | null (chỉ nhận từ hôm nay tới 45 ngày) */
export function docHen(s, t0) {
  const m = /^(\d{4}-\d{2}-\d{2})(?:[ T](\d{2}):(\d{2}))?/.exec(String(s || '').trim()); if (!m) return null;
  const t = Date.parse(m[1] + 'T12:00:00+07:00'); if (!t || m[1] < ngay(t0) || t > t0 + 45 * 24 * H) return null;
  return { d: m[1], t: m[2] && +m[2] < 24 && +m[3] < 60 ? m[2] + ':' + m[3] : '' };
}
export const henTxt = h => { if (!h) return ''; const w = new Date(h.d + 'T00:00:00Z').getUTCDay(); return (h.t ? h.t + ' ' : '') + THU[w] + ' ' + h.d.slice(8) + '/' + h.d.slice(5, 7); };
/** Gộp điều vừa hiểu vào hồ sơ (st.mem). N = kết quả bước hiểu, prods = mẫu vừa gửi */
export function nhoKhach(mem, N, prods, t) {
  mem = Object.assign({ ct: [], xem: [], cu: [] }, mem || {}); N = N || {};
  const loai = s => kindsIn(s || '')[0] || plain(s || '');
  if (N.sp && mem.sp && loai(N.sp) !== loai(mem.sp)) {   // chuyển sang món khác: món cũ xuống "đã hỏi trước đó"
    mem.cu = [[mem.sp, mem.hang, mem.co].filter(Boolean).join(' ')].concat(mem.cu.filter(x => loai(x) !== loai(mem.sp) && loai(x) !== loai(N.sp))).slice(0, 4);
    mem.hang = mem.co = mem.ma = mem.ns = ''; mem.xem = [];
  }
  for (const [k, n] of [['sp', 50], ['hang', 30], ['co', 40], ['ma', 30]]) if (N[k]) mem[k] = clip(N[k], n);
  if (N.nsach) mem.ns = clip(N.nsach, 40);
  for (const x of [].concat(N.nho || []).map(x => clip(x, 60)).filter(x => x.length > 2 && !hasPrice(x) && !/\d{8,}/.test(x))) if (!mem.ct.some(y => plain(y) === plain(x))) mem.ct = mem.ct.concat(x).slice(-6);
  if ((prods || []).length) mem.xem = mem.xem.filter(x => !prods.some(p => clip(p.name, 90) === x)).concat(prods.map(p => clip(p.name, 90))).slice(-6);
  const h = docHen(N.hen, t); if (h) mem.hen = h;
  mem.at = t;
  return mem;
}
/** Hồ sơ → chữ. ngan = dòng ghim trong khung chat; không thì bản đầy đủ cho AI. Lịch hẹn đã qua ngày thì bỏ */
export function hoSo(st, c, t, ngan) {
  const m = (st && st.mem) || {}, L = [], cho = m.hen && m.hen.d >= ngay(t) ? m.hen : null;
  const mon = [m.sp, m.hang, m.ma, m.co].filter(Boolean).join(' ');
  if (mon) L.push(ngan ? 'tìm ' + mon : 'Đang tìm: ' + mon);
  if (m.ns) L.push((ngan ? 'tầm ' : 'Tầm giá khách muốn: ') + m.ns);
  if ((m.ct || []).length) L.push((ngan ? '' : 'Khách kể: ') + m.ct.join(ngan ? ' · ' : '; '));
  if (cho) L.push((ngan ? 'hẹn ' : 'Đã hẹn ghé cửa hàng: ') + henTxt(cho));
  if ((m.xem || []).length) L.push(ngan ? 'đã xem ' + m.xem.length + ' mẫu' : 'Mẫu đã gửi khách xem: ' + m.xem.join('; '));
  if (st && st.qt && (st.qt.m || []).length) L.push((ngan ? 'đã báo giá ' : 'Nhân viên đã báo giá: ') + (ngan ? st.qt.m.length + ' mẫu' : st.qt.m.join('; ')));
  if ((m.cu || []).length) L.push((ngan ? 'trước đó hỏi ' : 'Lần trước hỏi: ') + m.cu.join(ngan ? ', ' : '; '));
  if (!ngan && c && c.note) L.push('Ghi chú của nhân viên: ' + clip(c.note, 200).replace(/\d{8,}/g, ''));
  return L.join(ngan ? ' · ' : '\n');
}

/* ---------------- ô Dạy máy ---------------- */
/** Bỏ dòng dạy máy đã hết hạn: "... (hết 27/12)", "... (hết 16h30 26/12)", "... (hết 05/01/2027)". Không ghi hạn = dùng mãi. Chỉ bỏ lúc đọc, không sửa ô của anh */
export const dayCon = (teach, t) => String(teach || '').split('\n').filter(l => {
  const m = /\((?:hết|tới|đến)(?: hết)?(?: ngày)? (?:(\d{1,2})[h:](\d{2})? )?(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?\)/iu.exec(l.normalize('NFC')); if (!m) return true;
  const han = y => Date.parse(y + '-' + pad(+m[4]) + '-' + pad(+m[3]) + 'T' + (m[1] ? pad(+m[1]) + ':' + (m[2] || '00') + ':00' : '23:59:59') + '+07:00');
  let h = han(m[5] || vn(t).getUTCFullYear()); if (!h) return true;
  if (!m[5]) { const y = vn(t).getUTCFullYear(), nua = 183 * 24 * H; if (h - t > nua) h = han(y - 1); else if (t - h > nua) h = han(y + 1); }   // quanh Tết dương lịch: lấy năm gần nhất
  return t <= h;
}).join('\n').trim();

/* ---------------- tự học mỗi tuần ---------------- */
const sach = t => clip(String(t || '').replace(/https?:\S+/g, ' ').replace(/(?:\+?84|0)(?:[ .-]?\d){8,10}/g, ' '), 260);
/** Cặp câu hỏi – câu nhân viên dùng để học được? (bỏ giá, số điện thoại, câu quá ngắn, câu hẹn) */
export const hocDuoc = p => { const a = sach(p.a); return sach(p.q).length > 3 && a.length > 14 && !hasPrice(a) && !coSoTien(a) && !/(đợi|chờ) (em|shop|mình)|em (kiểm tra|check|hỏi)|số điện thoại|sđt|zalo/i.test(a); };
/**
 * Gom câu học: o = { key, model, cap:[{q,a}] (khách hỏi – nhân viên trả lời), bi:[{q,note}] (câu máy bí chưa ai trả lời), teach }
 * → { hoc:[{q,a,src:[{q,a}]}], bi:[{q,n}] }
 */
export async function gomHoc(o) {
  const cap = o.cap.map(p => ({ q: sach(p.q), a: boTen(sach(p.a)) })).slice(0, 60), bi = o.bi.map(b => sach(b.q)).filter(q => q.length > 3).slice(0, 40);
  if (!cap.length && !bi.length) return { hoc: [], bi: [] };
  const prompt = `Bạn giúp cửa hàng Điện Máy Xanh rút kinh nghiệm từ tin nhắn trong tuần để dạy trợ lý tự động trả lời khách.
CẶP HỎI ĐÁP THẬT (nhân viên đã trả lời):
${cap.map((p, i) => (i + 1) + '. Khách: ' + p.q + '\n   Nhân viên: ' + p.a).join('\n') || '(không có)'}
CÂU TRỢ LÝ BÍ, CHƯA AI TRẢ LỜI:
${bi.map((q, i) => (i + 1) + '. ' + q).join('\n') || '(không có)'}
${o.teach ? 'ĐÃ DẠY RỒI (không đề xuất lại):\n' + o.teach + '\n' : ''}Việc của bạn:
A. "hoc": tối đa 6 kinh nghiệm DÙNG LẠI ĐƯỢC cho nhiều khách, rút từ CẶP HỎI ĐÁP. Gộp câu giống nhau. "q" = khách hay hỏi gì (viết gọn, đúng chính tả). "a" = câu trả lời, 1–2 câu, xưng em, đúng chính tả. "tu" = số thứ tự các cặp đã dựa vào.
B. "bi": tối đa 5 câu hỏi trong phần TRỢ LÝ BÍ mà khách khác cũng có thể hỏi, viết gọn; "n" = số lần gặp.
LUẬT: chỉ dùng điều nhân viên ĐÃ nói, không thêm thông tin. BỎ QUA: giá, tiền, còn hay hết hàng, tên người, số điện thoại, lịch hẹn, chuyện riêng của 1 khách, câu chào, câu hẹn "để em kiểm tra". Không có gì đáng học thì trả mảng rỗng.
Trả về JSON: {"hoc":[{"q":"","a":"","tu":[1]}],"bi":[{"q":"","n":1}]}`;
  const g = await gemini(o.key, o.model, prompt, null, { temp: 0.2, think: 'low', ms: 25000 }), x = g.out || {};
  const so = t => (String(t).match(/\d+(?:[.,]\d+)?/g) || []).map(s => s.replace(',', '.'));
  const da = new Set(String(o.teach || '').split('\n').map(khoaTen));
  const hoc = (Array.isArray(x.hoc) ? x.hoc : []).map(h => ({ q: clip(h.q, 160), a: boTen(clip(h.a, 300)), src: [].concat(h.tu || []).map(n => cap[+n - 1]).filter(Boolean).slice(0, 3) }))
    .filter(h => {   // máy kiểm lại: phải có câu nhân viên làm gốc, không giá, không số lạ
      if (!h.q || h.a.length < 8 || !h.src.length || hasPrice(h.a) || coSoTien(h.a) || /https?:|\d{8,}/.test(h.a)) return false;
      const goc = new Set(so(h.src.map(s => s.q + ' ' + s.a).join(' '))); return so(h.a).every(n => goc.has(n)) && !da.has(khoaTen('Khách hỏi "' + h.q + '" ' + h.a));
    }).slice(0, 6);
  return { hoc, bi: (Array.isArray(x.bi) ? x.bi : []).map(b => ({ q: clip(b.q, 160), n: Math.max(1, Math.min(99, parseInt(b.n, 10) || 1)) })).filter(b => b.q.length > 3).slice(0, 5) };
}
