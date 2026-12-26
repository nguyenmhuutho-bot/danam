// Bot LINE · hiểu câu bằng câu mẫu, KHÔNG dùng AI (anh chốt 26/12). Các bước, bước nào chắc thì dừng:
//  1. giống y câu trong kho (kho.js)  2. từ khoá (tn.js, mon.js, vapp.js)  3. câu ra lệnh nói thường: gọi, nhắn, hẹn giờ, giao, ghi lỗi, gán, thông báo
//  4. đổi chữ nói tắt ("mấy đứa", "nhiu", "ôm tiền") rồi thử lại  5. so độ giống với kho  6. không chắc thì trả null: bot nói chưa học kèm vài câu gần giống
import { norm, fold, findDay, parseDue } from './core.js';
import { timTen, tenDau, chuDe } from './tn.js';
import { tachMon } from './mon.js';
import { KHO } from './kho.js';
import { addDays_ } from '../gas/core.js';

export const gon = s => norm(s).replace(/[^a-z0-9%\/ ]+/g, ' ').replace(/\s+/g, ' ').trim();
/** Thay chữ theo vị trí trên bản không dấu, giữ nguyên phần còn lại */
function thay(t, L) { L.forEach(([re, v]) => { const f = fold(t); let ra = '', i = 0; for (const m of f.matchAll(new RegExp('(?<![a-z0-9])(?:' + re + ')(?![a-z0-9])', 'g'))) { ra += t.slice(i, m.index) + v; i = m.index + m[0].length; } t = ra + t.slice(i); }); return t.replace(/\s+/g, ' ').trim(); }

/* ================== CHỮ NÓI TẮT, CHỮ LÓNG ================== */
const LONG = [
  ['(hum|bua|ngay) nay|hom ni|hnay|h nay|hn', 'hôm nay'], ['(hum|bua|ngay) (qua|hom qua)|hqua|h qua', 'hôm qua'], ['bay gio|gio nay|hien gio|luc nay', 'hôm nay'], ['may (bua|hom) nay', 'mấy ngày nay'],
  ['nhiu|bn|bnhieu|bao nhiu|may nhieu|(?<!bao |ban |rat |qua )nhieu(?= roi| vay| the| nua|$)', 'bao nhiêu'], ['ntn|nhu nao|nhu the nao|ra sao|lam sao roi|the nao roi|sao ta|sao day|sao ha|sao z|sao v', 'sao rồi'],
  ['may (dua|em|nhoc|be|ong|cu|nhan vien|thanh vien) (nao)', 'mấy bạn nào'], ['(dua|em|be|nguoi|nhan vien|nv|dong chi|thanh vien) nao', 'bạn nào'], ['nhung (dua|em|nguoi) nao|nhung ai', 'ai'],
  ['(may|cac|nhung|dam|tui|bon|lu) (dua|em|nhoc|be|nhan vien|dong chi|no|nho|cu|con)|dan em|quan minh|ae|anh em', 'các bạn'],
  ['r|rui|roai|rui', 'rồi'], ['dc|đc|duoc hem', 'được'], ['ko|hok|hem|hk|khum|kh', 'không'], ['(?:st|sieu thi|sthi|cua hang|shop|tiem)(?: nha)? minh|st|sthi|cua hang|shop|tiem|cho minh|ben minh|nha minh', 'siêu thị'], ['ben', ''],
  ['ds|dso|ds ban', 'doanh số'], ['dthu', 'doanh thu'], ['ai chua (vo|vao|toi|den|len) ca|ai chua di lam|(ai|ban nao) chua (toi|den)( lam| sieu thi)?(?= *$)', 'ai chưa chấm công'], ['(te|do|kem|yeu|bet) nhat tuan(?! (nay|truoc|roi|qua))', 'thấp nhất tuần này'], ['(tot|gioi|cao|nhieu) nhat tuan(?! (nay|truoc|roi|qua))', 'cao nhất tuần này'], ['(te|do|kem|yeu|bet) nhat', 'thấp nhất'], ['thong ke|liet ke|tong hop', 'xem'],
  ['lk|luy ke thang', 'lũy kế'], ['tdua', 'thi đua'], ['ctiet', 'chi tiết'], ['tien nong|tien bac|tien nong (cac ban|may ban)', 'tiền nhân viên giữ'],
  ['(con |dang |van )?(om|ngam|giam|cam|xach|gui) (lai )?tien( mat| hang| quy| cua khach)?', 'giữ tiền'], ['chua nop (lai )?tien( quy| mat)?|chua nop quy|tien chua nop', 'giữ tiền'],
  ['(keo|chay|len|ra|cay|cao) (so|doanh so|doanh thu)', 'bán'], ['chay (noi|duoc|kip|ngon)', 'đạt'], ['len (noi|duoc)', 'đạt'], ['(dang )?(bet|bet bang|doi so)', 'thấp nhất'], ['dan dau|dung dau|dung nhat', 'cao nhất'],
  ['chua co (ai|nguoi)( nao)? (giao|nhan|di|cho)|chua ai (giao|nhan|di)', 'chưa gán'], ['kha hon|on hon', 'hơn'], ['check|ktra|kiem tra|ngo|dom|liec|xem thu|coi thu|coi', 'xem'], ['rep', 'trả lời'], ['ib|inbox', 'tin nhắn khách']
];
/** Đổi chữ nói tắt thành chữ thường dùng, để thử hiểu lại */
export const doiChu = t => thay(String(t).normalize('NFC'), LONG);

/* ================== SO VỚI KHO CÂU MẪU ================== */
const BO = new Set('anh em chi e a oi alo bot nhe nha nhen nghe di roi vay the a ah ha ma la thi va giup dum gium ho cho gui xem coi voi luon do day z nua ne nhi u uh cai con cua minh tao toi can muon hoi biet noi duoc dang hien tai ban cac may nhung nguoi'.split(' '));
const NGAYCHU = /\b(hom nay|hom qua|hom kia|ngay mai|mai|tuan nay|tuan truoc|tuan sau|thang nay|thang truoc|sang nay|chieu nay|toi nay)\b/g;
/** Câu → chuỗi để so y hệt: bỏ dấu, tên người thành #, bỏ chữ đệm đầu và cuối */
const DEM1 = /^((em|bot|e|anh|a|oi|alo|ne|nay em|cho anh|cho|gui anh|gui|giup anh|giup|xem|coi|biet|hoi|noi|bao(?! (?:nhieu|cao|gia|hanh|hiem|gio))|kiem tra|check|muon|can|ma|the|vay|ua|u) )+/, DEM2 = /( (em|e|anh|a|oi|nhe|nha|nhen|nghe|di|giup|voi|vay|the|ha|ah|z|v|luon|nhi|ne|do|day|ta|cho|dum|gium|bot|ban|gui|chup))+$/;
const cot = s => { let r = s, c; do { c = r; r = r.replace(DEM1, '').replace(DEM2, ''); } while (r !== c); return r; };
function chuCau(t, E) { const N = timTen(t, E.tagged, E.staff || []), n = E.tagged && E.tagged.length ? 0 : N.ten.length; let s = t; if (n) { const W = String(t).split(/\s+/); s = N.con; if (W.length && timTen(W[0], [], E.staff || []).ten.length) s = '# ' + s; else s += ' #'; } return { s: gon(s.normalize('NFC').replace(/ảnh/gi, 'hình').replace(/#/g, ' zten ')).replace(/zten/g, '#'), N }; }
let CHI = null;
function chiMuc() {
  if (CHI) return CHI; const D = [], df = {}, E = { staff: ['Vũ'], tagged: [] };
  KHO.forEach(([y, L]) => (y + ' | ' + L).split('|').map(x => x.trim()).filter(Boolean).forEach(c => { const s = chuCau(c, E).s, k = cot(s), W = [...new Set(chuNghia(s))]; D.push({ y, c, k, k2: k.replace(/#/g, '').replace(/\s+/g, ' ').trim(), W, ten: /#/.test(s) }); W.forEach(w => { df[w] = (df[w] || 0) + 1; }); }));
  const map = new Map(); D.forEach(d => { if (!map.has(d.k)) map.set(d.k, d); }); const mau = D.length; return (CHI = { D, map, idf: w => df[w] ? Math.log(1 + mau / df[w]) : 7.5 });
}
const chuNghia = s => s.replace(NGAYCHU, ' ').replace(/\bbao nhieu\b/g, 'baonhieu').split(/[^a-z0-9#]+/).filter(w => w && w !== '#' && !BO.has(w) && !/^\d+$/.test(w));
/** Câu chuẩn + tên người, ngày nói trong câu đang hỏi */
function ghepY(y, t, N, E, y_het) {
  let r = y; const f = gon(t), d = f.match(NGAYCHU) || [], coNgay = new RegExp(NGAYCHU.source).test(gon(y)), n = N.ten; if (n.length && /Vũ/.test(r)) r = r.replace('Vũ', n.join(', ')); else if (n.length) r += ' ' + n.join(', ');
  if (d.length && !coNgay && !y_het) r += ' ' + d[0].replace('hom nay', 'hôm nay').replace('hom qua', 'hôm qua').replace('thang nay', 'tháng này').replace('tuan nay', 'tuần này').replace('tuan truoc', 'tuần trước').replace('thang truoc', 'tháng trước').replace('tuan sau', 'tuần sau').replace('ngay mai', 'mai'); return r;
}
/** Giống y câu trong kho → câu nghĩa, hoặc null */
export function khopY(t, E) {
  const { s, N } = chuCau(t, E), C = chiMuc(); if (N.err) { const d = C.map.get(cot(gon(t))); return d && !d.ten ? d.y : null; } let d = C.map.get(cot(s)); if (!d && N.ten.length) d = C.map.get(cot(s.replace(/^# /, '').replace(/ #$/, '')) + ' #') || C.map.get('# ' + cot(s.replace(/^# /, '').replace(/ #$/, '')));
  if (d && N.ten.length && !d.ten || d && !N.ten.length && d.ten && !(E.tagged || []).length) return null; return d ? ghepY(d.y, t, N, E, 1) : null;
}
/** Vài câu mẫu để gợi ý khi không hiểu */
export const goiY = (t, E) => ganGiong(t, E, 6).filter(x => x.d >= 0.42 && x.co !== false).slice(0, 3).map(x => x.c);
/** Các câu mẫu giống nhất: [{y, c, d: 0..1}] */
export function ganGiong(t, E, n) {
  const { s, N } = chuCau(t, E), A = [...new Set(chuNghia(s))], C = chiMuc(), co = N.ten.length > 0; if (!A.length) return []; const wa = A.reduce((x, w) => x + C.idf(w), 0), da = new Set(), ngay = (s.match(NGAYCHU) || [])[0];
  return C.D.map(d => { let c = 0, wb = 0; d.W.forEach(w => { const i = C.idf(w); wb += i; if (A.indexOf(w) >= 0) c += i; }); let p = wa + wb ? 2 * c / (wa + wb) : 0; if (d.ten !== co) p *= 0.75; const nd = (gon(d.c).match(NGAYCHU) || [])[0]; if (ngay && nd && ngay !== nd) p *= 0.85; else if (!ngay && nd) p *= nd === 'hom nay' ? 0.97 : 0.88; const top = d.W.slice().sort((a, b) => C.idf(b) - C.idf(a)).slice(0, 2); return { y: d.y, c: d.c, d: p, co: top.every(w => A.indexOf(w) >= 0) }; })
    .sort((a, b) => b.d - a.d).filter(x => x.d > 0.2 && !da.has(x.y) && da.add(x.y)).slice(0, n || 3);
}
export const giongKho = (t, E) => { const G = ganGiong(t, E, 2), g = /\d/.test(gon(t).replace(/8nttt/g, '')); return !g && G.length && G[0].co && G[0].d >= 0.66 && (!G[1] || G[0].d - G[1].d >= 0.06) ? ghepY(G[0].y, t, timTen(t, E.tagged, E.staff || []), E) : null; };

/* ================== CÂU RA LỆNH NÓI THƯỜNG ================== */
const TOI = '(?:sang|chieu|toi)';
/** Nhóm người đứng đầu đoạn → {to, d: ngày nếu nói mai, n: số ký tự đã dùng} */
export function nhomDau(t, today) {
  const f = fold(t); let m; const nguoi = '(?:(?:tat ca|toan bo|het|may|cac|nhung|hai|2|3|4) )*(?:(?:ban|dua|em|anh em|nhan vien|nv|be) )?(?:(?:o|dang|lam|thuoc|truc|cua|trong) )*', nay = '(?: (?:hom nay|bua nay|nay))?', het = '(?![a-z0-9])';
  if ((m = new RegExp('^' + nguoi + '(?:ca|team|nhom) (chieu toi|sang|chieu|toi|dem|[1-6])(?: (ngay mai|mai))?' + nay + het).exec(f))) return { to: /^\d/.test(m[1]) ? 'ca' + m[1] : m[1] === 'sang' ? 'sang' : 'toi', d: m[2] && today ? addDays_(today, 1) : '', n: m[0].length };
  if ((m = new RegExp('^' + nguoi + '(?:sang|chieu|toi) nay(?= (?:len|xuong|ra|don|lau|o))' + het).exec(f))) return { to: /sang/.test(m[0]) ? 'sang' : 'toi', n: m[0].length };
  if ((m = new RegExp('^(?:(?:may|cac|nhung|cac ban|may ban|ban) )*(?:ban )?pg' + nay + het).exec(f))) return { to: 'pg', n: m[0].length };
  if ((m = /^(?:tat ca |toan bo )?(?:moi nguoi|(?:tat )?ca (?:nha|nhom|team|st|sieu thi|shop|tiem|dam|bon)|tat ca(?: (?:moi nguoi|nhan vien|cac ban|may ban))?|toan (?:the|sieu thi|bo nhan vien|team)|anh em|ae)(?![a-z0-9])/.exec(f))) return { to: 'all', n: m[0].length };
  if ((m = /^ai(?: ma)?(?: dang)? (?:ranh(?: tay)?|trong tay|khong co khach)(?: do)?(?![a-z])/.exec(f))) return { to: 'now', n: m[0].length };
  if ((m = /^(?:(?:may|cac|nhung) )?(?:ban|dua|em)(?: nao)?(?: ma)? (?:(?:dang )?(?:o|co mat) (?:shop|sieu thi|quay|kho|day)|(?:dang )?(?:lam|trong ca|truc|ranh|ranh tay|trong tay)|khong co khach|dang khong co khach)(?: do)?(?![a-z0-9])/.exec(f))) return { to: 'now', n: m[0].length };
  if ((m = /^(?:may|cac|nhung|tui|bon|dam) (?:ban|dua|em|no|nhoc|cu)(?: oi)?(?![a-z0-9])(?! (?:nao|do|nay|kia|ay)(?![a-z0-9]))/.exec(f))) return { to: 'now', chung: 1, n: m[0].length };
  return null;
}
const LEAD = /^(?:(?:em|bot|e|giup anh|giup|giu anh|nho em|nho|phien em|phien|anh nho|anh muon|anh can|can|oi|a|nay|ne|alo|roi|the|ok|voi|dum anh|ho anh)[\s,]+)+(?=\S)/;
const GOI = /^(?:bao(?! nhieu| cao| hanh| gia| hiem| tri)|biet(?= )|bieu|keu|kiu|nhan|dan do|dan|nho|noi|hu|goi|call|tag|reo|hoi thuc|thuc|giuc|doc thuc|thong bao|nhac nho|nhac|gui tin|gui|yeu cau|bat|de nghi)(?:\s+(?:giup|ho|dum|gium|lai|anh|cho|voi|toi|den|them|nhanh|gap|ngay|moi|voi cho))*\s+/;
const DUOI = /(?:[\s,.!]+(?:giúp anh|giúp|dùm anh|dùm|giùm anh|giùm|hộ anh|nha|nhé|nhen|nghen|nghe|đi|em|e|ạ|với|luôn|mấy đứa|các em|mấy em|mấy bạn|các bạn|cả nhà|anh em|nhanh lên|cho anh|dc không|được không|ha|hen))+[\s.!?]*$/iu;
const dep = s => String(s || '').replace(/^[\s:,;.\-–]+/, '').replace(/^(là|rằng|thì|để|hãy|ơi|lo|chịu khó|mau|vào việc)(?:[\s,:]+(là|rằng))?[\s,:]+/iu, '').replace(DUOI, '').replace(/[\s,;.]+$/, '').trim();
/** Câu hỏi (không phải lời nhờ) */
export const laHoi = s => { const g = gon(s).replace(/( (em|e|nha|nhe|vay|the|a|anh|ha|ta|z|v|nhi))+$/, ''); return /\?\s*$/.test(s) && !/^(ai|ban nao) (dang )?ranh/.test(g) || /\b(ai|bao nhieu|may gio|the nao|nhu nao|ra sao|bao gio|khi nao|may (cai|don|mon|khach|chiec|bo|suat|sim|tuyen|bai)|may (ban|nguoi|dua) (nao|roi|chua)|ban nao|dua nao|mon nao)\b/.test(g) || /\b(chua|khong|ko|k|gi|nao|sao|dau|sao roi|toi dau|toi dau roi|the nao roi|nhiu|nhieu)$/.test(g); };
const TAY = 'don|dep|lau|quet|keo|day|do rac|do|tat|bat den|bat|dan|treo|khieng|be|bung|bo tri|trung bay|trung|bay|hot|rua|hut bui|chui|tuoi|thao|lap|dung|cham|dem|mang|lay|xep|sap xep|sap|chuyen hang|chuyen|don hang|xuong hang|len hang|boc hang|do hang|phu';
const HANHDONG = new RegExp('^(?:(?:nho|hay|phai|can|lo|tranh thu|chiu kho|mau|giup|cung|nhanh chan|luon|deu) )*(?:' + TAY + '|di|ra|len|xuong|vo|vao|qua|ve|ghe|goi|chup|gui|in|dong|khoa|mo|kiem|kiem tra|check|thay|doi|sua|set|test|nop|lam|chay|dung|mac|deo|tap trung|hop|chuan bi|ra soat|cap nhat|doc|tra loi|rep|share|dang|live|ho tro|truc|ve sinh|cho|ship|lien he|nhan|tu van|tiep|don khach|chao|moi|phat|nhap|xuat|soan|dem|can|canh|giu|viet|nghe|de y|luu y|chu y|nho|dung|khong duoc|tuyet doi|hoan thanh|bao cao|cham cong|di hop|an com|nghi trua|o lai|thu|scan|quet ma|ban giao)(?![a-z])');
const TAYRX = new RegExp('^(?:' + TAY + '|ra phu|ra don|di don|len don|xuong don|ve sinh lai|thay (?:tem|bang|gia))(?![a-z])');
const LOI = /\b(di (tre|muon)|den (tre|muon)|vao ca (tre|muon)|tre ca|tre \d+|muon \d+|bo (quay|ca|vi tri|khach|truc)|tu y (ve|nghi|doi ca)|quen (cham|lam|nop|lau|don|tat|khoa|share|mac|deo|the)|khong (chao|mac|deo|lam|nop|don|lau|share|tu van|truc|cham cong|tuan thu|ghi)|dung dien thoai|choi game|ngu|noi chuyen rieng|cai (nhau|lai|khach|lon)|to tieng|thai do|lam (hu|be|mat|vo|sai)|xuat sai|giao sai|nham (gia|don|hang))\b/;
const GHI = /[\s,;.]+(?:roi |va |thi |em |nen )*(?:ghi (?:lai|nhan|vao so|so|loi|vo so|no|nhan lai|vao)|note lai|note|cho vao so|luu lai|danh loi|bat loi)(?:\s+(?:giup|ho|dum|anh|cho|nhe|nha|em|di|luon|voi|loi|vi pham))*[\s.!]*$/;

/* ---------- giờ hẹn ---------- */
const p2 = n => String(n).padStart(2, '0'), BUOI = { sang: 8, trua: 11.5, chieu: 14, toi: 18, dem: 20 };
/** Cụm giờ hẹn ở đầu câu ("8h tối", "sáng mai", "30 phút nữa", "lúc 15h30") → {luc, n} */
export function gioDau(t, now) {
  const f = fold(t); let m; const cong = p => { const x = now.min + p, d = addDays_(now.date, Math.floor(x / 1440)), y = x % 1440; return d + ' ' + p2(Math.floor(y / 60)) + ':' + p2(y % 60); };
  if ((m = /^(?:hen |sau |khoang )*(\d{1,3}) ?(?:phut|p)(?: nua| sau)?(?![a-z])/.exec(f)) || (m = /^(?:lat|chut|ti|xiu|chut xiu|it phut|tí) nua(?![a-z])/.exec(f))) return { luc: cong(m[1] ? +m[1] : 30), n: m[0].length };
  if ((m = /^(?:hen |sau |khoang )*(\d{1,2}|nua|mot) ?(?:tieng|gio|h)(?: (ruoi))? (?:nua|sau)(?![a-z])/.exec(f))) return { luc: cong((m[1] === 'nua' ? 30 : (m[1] === 'mot' ? 1 : +m[1]) * 60) + (m[2] ? 30 : 0)), n: m[0].length };
  let i = 0, h = null, phut = 0, buoi = '', ngay = ''; const an = re => { const x = re.exec(f.slice(i)); if (!x) return null; i += x[0].length; return x; };
  an(/^(?:hen|dat hen|dat|luc|vao|vao luc|khoang|den|toi|dung)(?= (?:luc|vao|khoang|dung)?\s*(?:\d|sang|trua|chieu|toi|mai|ngay|thu|t\d|cn))\s+(?:(?:luc|vao|khoang|dung)\s+)*/);
  for (let k = 0; k < 4; k++) {
    let x; if (h == null && (x = an(/^(\d{1,2}) ?(?:h|gio|g|:)(?: ?(\d{2})(?!\d))?(ruoi| ruoi)?(?![a-z0-9])\s*/))) { h = +x[1]; phut = x[2] ? +x[2] : x[3] ? 30 : 0; continue; }
    if (!buoi && (x = an(/^(sang|trua|chieu|toi|dem)(?: nay)?(?![a-z])\s*/))) { buoi = x[1]; if (/nay/.test(x[0])) ngay = ngay || now.date; continue; }
    if (!ngay) { if ((x = an(/^(?:hom nay|bua nay|nay)(?![a-z])\s*/))) { ngay = now.date; continue; } if ((x = an(/^(?:ngay )?(mai|mot|kia)(?![a-z])\s*/))) { ngay = addDays_(now.date, x[1] === 'mai' ? 1 : 2); continue; } const D = findDay(t.slice(i, i + 24), now.date, true); if (D && D.s === 0) { ngay = D.date; i += D.e; an(/^\s+/); continue; } }
    break;
  }
  if (h == null && !buoi && !ngay || h == null && !buoi && ngay === now.date) return null; if (h == null) { const b = BUOI[buoi || 'sang']; h = Math.floor(b); phut = b % 1 * 60; } else if (h < 12 && (buoi === 'chieu' || buoi === 'toi' || buoi === 'dem' && h > 5) || !buoi && !ngay && h < 7) h += 12; if (h > 23 || phut > 59) return null;
  const hm = p2(h) + ':' + p2(phut); if (!ngay) ngay = hm > now.hm ? now.date : addDays_(now.date, 1); return { luc: ngay + ' ' + hm, n: i };
}
/** "… lúc 20h", "… 30 phút nữa" ở cuối câu nhắc → {luc, con} */
function gioCuoi(t, now) {
  const f = fold(t).replace(/[\s.!]+$/, ''), m = /[\s,]+((?:vao )?luc \d{1,2} ?(?:h|gio|g|:)[^,]*|\d{1,3} (?:phut|tieng) nua|lat nua|chut nua|ti nua)(?: (?:nhe|nha|em|di|giup anh))*$/.exec(f); if (!m) return null; const g = gioDau(t.slice(m.index).replace(/^[\s,]+/, ''), now); return g && g.luc > now.date + ' ' + now.hm ? { luc: g.luc, con: t.slice(0, m.index) } : null;
}

const NHACANH = { k: 'hoilai', t: 'Bot chỉ hẹn nhắc nhân viên, chưa hẹn nhắc riêng Anh được.', chac: 1 };
/** Người nhận ở đầu đoạn: nhóm hoặc tên → {to, ten, con, d} */
function nhanDau(t, E) {
  const g = nhomDau(t, E.now && E.now.date); if (g) return { to: g.to, con: t.slice(g.n), d: g.d || '', chung: g.chung };
  if ((E.tagged || []).length) return null; const b = /^(?:hai|2|ba|3) (?:ban|dua|em) /.exec(fold(t)), p = tenDau(b ? t.slice(b[0].length) : t, E.staff || []); return p && p.ten.length ? { to: p.ten, ten: p.ten, con: p.con } : null;
}
/** o1 = từ khoá hiểu (có thể sai). → việc phải làm, hoặc null nếu câu không phải lời nhờ */
export function lenhRo(t0, E, o1, quen) {
  if (!E.now) return null; let t = String(t0).normalize('NFC').replace(/[^\S\n]+/g, ' ').trim(); const s = gon(t), N = timTen(t, E.tagged, E.staff || []), C = E.ctx || {}; let m;
  // thẻ, số bị sai
  if (/\b(so|so lieu|du lieu|the|bang|hinh|anh)( nay| do| tren)?( bi| dang| hinh nhu)? (sai|khong dung|ko dung|chua dung|lech|cu|nham|khong khop)\b|\b(sai|lech|nham) (so|so lieu|du lieu)\b/.test(s) && s.split(' ').length <= 12 && !N.ten.length && !/\b(ghi|loi|giao|tag|nhac)\b/.test(s)) return { k: 'sosai', chac: 1 };
  if (/^((da|co|ai) )*(up|cap nhat|len) (so|anh|hinh)( (moi|realtime|luy ke|hom nay))* chua\b|^(co )?so( hom nay)? moi (chua|khong)\b|^(so|bang|the)( (nay|do|tren))? (la )?(luc|cap nhat luc|tu luc|may gio)|\bmay gio (up|cap nhat|co) so\b/.test(s) && !N.ten.length) return { k: 'sosai', hoi: 1, chac: 1 };
  // nói tiếp câu trước: "tag hết vào", "cả ST em", "gọi mấy bạn đó"
  if ((C.ng || []).length && /^(tag|goi|goi ten|nhan)( (het|ten|luon|cac ban|may ban|may dua|tui no|do|nay|vao|vo|giup|anh|di|nhe|nha|em|hon|ca|ho|cho|len))*$/.test(s)) return { k: 'tag', to: C.ng.slice(), nd: '', chac: 1 };
  if (/^(ca (st|sieu thi|nhom|team|shop)|tat ca|het|toan bo|moi nguoi)( (em|e|nhe|nha|luon|di|a|ban|cac ban))*$/.test(s)) { if (C.k === 'mon' && (C.mon || []).length) return { k: 'mon', mon: C.mon, op: 'het', so: 100, chac: 1 }; if (C.k === 'loc') return { k: 'loc', d: C.d || 'nay', op: 'het', so: 0, chac: 1 }; }
  if (/\n/.test(t) && !/^(tag|goi|nhan|gui|giao|nhac|bao|keu)\b/.test(s)) return null;
  // "tag sim", "gửi sim lên nhóm"
  if (!N.ten.length && /^(tag|goi|gui|dang|cho|dua)\b/.test(s) && s.split(' ').length <= 9) { const T = tachMon(t, E.mons || []); if (T.mon.length && !T.con.filter(w => !/^(tag|goi|gui|dang|cho|dua|len|vao|nhom|line|may|cac|ban|dua|em|e|anh|giup|mon|thi|dua|het|luon|di|nhe|nha|so|bang|hinh|anh|the|ca|team)$/.test(w)).length) return { k: 'mon', mon: T.mon, op: 'het', so: 100, chac: 1 }; }
  const ma = (t.match(/\d{5,}/g) || []), hoi = laHoi(t);
  if (!hoi && ma.length && N.ten.length === 1 && !/\b(cong no|don no|loi|vi pham)\b/.test(s) && /\b(de|cho|giao|dua|chuyen|gan|qua|nhan|chay|di)\b/.test(s)) return { k: 'gan', ma, ten: N.ten, err: N.err, chac: 1 };
  if (N.ten.length === 1 && /\b(khong|ko|dung) (cho|duyet)\b.*\b(nghi|off)\b|\b(tu choi|bac)\b.*\b(nghi|off)\b/.test(s)) return { k: 'duyet', ok: false, loai: 'off', ten: N.ten, so: 0, het: false, ly: '', chac: 1 };
  if (N.ten.length === 1 && !hoi && /^(ok |dong y |duyet |roi )*(cho|de) .*\b(nghi|off)( (di|nhe|nha|em|luon))*$/.test(s) && !findDay(t, E.now.date, true)) return { k: 'duyet', ok: true, loai: 'off', ten: N.ten, so: 0, het: false, ly: '', chac: 1 };
  if (N.ten.length >= 2 && !hoi && /kiem ke/.test(s) && /\b(chuyen|qua|sang|dua|giao|cho|doi)\b/.test(s) && !(E.tagged || []).length) return { k: 'ckk', tu: N.ten[0], ten: N.ten.slice(1), chac: 1 };
  // ghi lỗi nói xuôi: "Danh đi trễ 20 phút, ghi lại giúp anh" · "cho Vũ 1 lỗi đi trễ"
  if (N.ten.length && !hoi && (m = GHI.exec(fold(t))) && m.index > 3) { let nd = t.slice(0, m.index).trim(); const q = /^(?:sáng nay|chiều nay|tối nay|hôm nay|nay|hồi nãy|nãy|vừa nãy|mới nãy)[\s,]+/iu.exec(nd); if (q) nd = nd.slice(q[0].length); const p = tenDau(nd, E.staff || []); if (p && p.con.trim().length > 2) return { k: 'lenh', key: 'loi', args: p.ten.join(', ') + ' ' + p.con.trim().replace(/^(bị|mắc|có|lại)\s+/i, ''), doi: false, due: '', chac: 1 }; }
  if (N.ten.length && !hoi && (m = /^(?:em |bot |giup anh )*(?:cho|phat|tinh|note|ghi so)\s+(.+?)\s+(?:(?:1|mot|2)\s+)?(?:loi|vi pham)\s+(.+)$/.exec(fold(t)))) { const p = tenDau(t.slice(fold(t).indexOf(m[1])), E.staff || []), i = fold(t).length - m[2].length; if (p) return { k: 'lenh', key: 'loi', args: p.ten.join(', ') + ' ' + t.slice(i).replace(DUOI, ''), doi: false, due: '', chac: 1 }; }
  // hẹn giờ
  let r = t; const dau = LEAD.exec(fold(r)); if (dau) r = r.slice(dau[0].length); const kieu = x => GOI.exec(fold(x)), GN = /^(?:nhac|nhan|gui|bao|tag|goi|keu|dan|thong bao|noi|giuc|hoi)/;
  if (!hoi) {
    if (/^nhac (?:cho )?(?:anh|toi|minh|tui) (?!(?:cho|voi|cac|may|ca|moi|tat|nhung|em)(?![a-z]))/.test(fold(gioDau(r, E.now) ? r.slice(gioDau(r, E.now).n).trim() : r)) && !N.ten.length) return NHACANH;
    const g = gioDau(r, E.now); if (g) { let x = r.slice(g.n).replace(/^[\s,:]+/, ''); const d2 = LEAD.exec(fold(x)); if (d2) x = x.slice(d2[0].length); const k = kieu(x); if (k && GN.test(fold(x))) { const y = x.slice(k[0].length), n = nhanDau(y, E); if (n && dep(n.con).length > 1) return Object.assign({ k: 'hen', to: n.to, nd: dep(n.con), luc: g.luc, chac: 1 }); if (!n && /^(anh|toi|minh|tui)(?![a-z])/.test(fold(y))) return NHACANH; if (!n && dep(y).length > 3) return { k: 'hen', to: 'all', nd: dep(y), luc: g.luc, chac: 1 }; } }
    const k = kieu(r); if (k && GN.test(fold(r))) { const c = gioCuoi(r, E.now); if (c) { const y = c.con.slice(k[0].length), n = nhanDau(y, E); if (n && dep(n.con).length > 1) return { k: 'hen', to: n.to, nd: dep(n.con), luc: c.luc, chac: 1 }; if (!n && /^(anh|toi|minh|tui)(?![a-z])/.test(fold(y))) return NHACANH; if (!n && dep(y).length > 3) return { k: 'hen', to: 'all', nd: dep(y), luc: c.luc, chac: 1 }; } }
  }
  // gọi, nhắn 1 nhóm hoặc vài bạn
  const k = kieu(r), y = k ? r.slice(k[0].length) : r, n = nhanDau(y, E), goiRo = k && /^(tag|goi|keu|kiu|nhan|dan|gui|bieu|hu|call|reo|giuc|thong bao|nhac|yeu cau)/.test(fold(r));
  if (n) {
    const nd = dep(n.con), g = gon(nd), hd = HANHDONG.test(g) || n.ten && !/\b(roi|chua)$/.test(g) && /^(nho|dung|hay|phai|len|toi|den|qua|xuong|ra|vo|vao|gap|lai day|nghe may|doc (tin|ky|lai)|coi lai|xem lai|co len|rang)\b/.test(g), la = nd && !quen(nd), h2 = laHoi(n.con), moi = DUOI.test(n.con) && !/\b(sao|roi)$/.test(g), due = parseDue(n.con, E.now, '22:00');
    if (n.ten) {
      if (k && !nd && goiRo) return { k: 'tag', to: n.ten, nd: '', chac: 1 }; if (!nd || h2 && !k) return null;
      if (/^(di )?nop (tien|quy)\b/.test(g)) return { k: 'nhac', cd: 'quy', ten: n.ten, nd: 'nộp tiền', chac: 1 };
      const loi = LOI.test(g); if (loi && !k && !moi && !due) return { k: 'lenh', key: 'loi', args: n.ten.join(', ') + ' ' + nd, doi: false, due: '', chac: 1 };   // "Vũ đi trễ 15 phút": ghi luôn, nói huỷ là gỡ
      if (k && (goiRo || hd || la) || hd && (la || due) || la && (moi || due)) return due && !loi ? { k: 'lenh', key: 'giao', args: n.ten.join(', ') + ' ' + dep(n.con), chac: 1 } : { k: 'tag', to: n.ten, nd, chac: 1 };
      return null;
    }
    if (k && !nd && goiRo) return { k: 'tag', to: n.to, nd: '', chac: 1 }; if (!nd || h2) return null; if (!(k && (goiRo || hd || la) || hd && (la || moi) || la && (moi || n.to === 'now' && !n.chung))) return null;
    const xa = /\b(mai|tu nay|tu mai|tuan (nay|sau)|moi ngay|hang ngay|luon luon|luc nao|thang nay|ngay)\b/.test(g); return Object.assign({ k: 'tag', to: n.chung && xa ? 'all' : n.to, nd, chac: 1 }, n.d ? { d: n.d } : {});
  }
  if (!hoi && !N.ten.length && !ma.length && (m = /^giao(?: (?:viec|giup|ho|dum|cho|cac ban|may ban|may dua|anh))*[ :]+/.exec(fold(r))) && !/^(hang|dien|ca|don)\b/.test(fold(r.slice(m[0].length)))) { const nd = dep(r.slice(m[0].length)); if (nd.length > 3) return { k: 'tag', to: 'now', nd, chac: 1 }; }
  // không nói ai: "dọn kho phía sau giúp anh" = gọi các bạn đang trong ca
  if (!hoi && !k && !N.ten.length) { const nd = dep(r), g = gon(nd); if (TAYRX.test(g) && !/^xep hang (ca|cac|team|nhan vien|tung|thi dua|doanh|hom|thang|tuan|may)\b/.test(g) && g.split(' ').length >= 2 && !quen(nd) && g.split(' ').length <= 25) return { k: 'tag', to: 'now', nd, chac: 1 }; }
  return null;
}
/** Tin soạn sẵn cho cả nhóm mà không nói chữ "thông báo": nhiều dòng, hoặc dài và có "các bạn nắm", CTKM, hạn */
export function tbNgam(t, E) {
  const r = String(t).normalize('NFC').replace(/\r/g, '').trim(), s = gon(r), f = fold(r), nhieu = /\n/.test(r), W = s.split(' ').length; if (W < 4) return null; const dau = f.split('\n')[0];
  if (/^((em|bot|giup anh|giup|nho em)[\s,]+)*(tag|goi|keu|nhan|gui|giao|nhac|ghi|xoa|huy|cho|duyet|tu choi|gan|bao|huong dan|chi lai|day|xem|so|sai|nhom kiem ke)\b/.test(dau) || nhanDau(r, E) && !nhieu && !/\b(luu y|chu y|nam)\b/.test(s)) return null;
  const tin = /\b(ctkm|km|chuong trinh|khuyen mai|khuyen mai|ap dung|trien khai|thong tin|quy trinh|chinh sach|cap nhat|thay doi|doi gia|giam gia|hang moi|ra mat|le|hop|kiem ke|deadline|noi dung|thoi gian|doi tuong)\b/.test(s), nam = /\b(cac ban|moi nguoi|anh em|ca nha|may ban|nhan vien)\b.*\b(nam|luu y|chu y|de y|nho|cap nhat|doc|biet|tu van|thuc hien|lam theo|theo doi)\b|\b(nam ky|nam ro|nam thong tin|doc ky)\b/.test(s), han = /\bhan\b|\btruoc \d{1,2} ?(h|g|:)|\bdeadline\b/.test(f);
  if (laHoi(r) && !nhieu) return null; const du = nhieu ? (tin || nam || han || W >= 12) : (nam && (tin || han || W >= 9)) || tin && han && W >= 8; return du ? { k: 'lenh', key: 'trienkhai', args: r, chac: 1 } : null;
}

/* ================== TÌM THEO NHIỀU ĐIỀU KIỆN ================== */
const TOT = /\b(tot|gioi|manh|ngon|cao|on|dat|ve|du|vuot|hon|ngot|chay|chat)\b/, YEU = /\b(yeu|kem|thap|te|do|chua (dat|ve|du|ban|co|chay)|khong (dat|ve|du|ban)|ko (dat|ve|du)|it|hut|thieu|liet|duoi|tut|xiu)\b/;
const giong = s => { const z = /(\d{1,3}) ?%/.exec(s); return z ? { op: /\b(tren|hon|tu)\b/.test(s) && !/\bduoi\b/.test(s) ? '>' : '<', so: +z[1] || 1 } : YEU.test(s) ? { op: '<', so: 100 } : TOT.test(s) ? { op: '>', so: 100 } : null; };
function dk1(x, E) {
  const s = gon(x), M = tachMon(x, E.mons || []).mon, g = giong(s), fd = findDay(x, E.now.date, true);
  if (/\b(di lam|co ca|lam ca|vao ca|co lam|trong ca)\b|\bca (sang|chieu|toi|[1-6])\b/.test(s) && !g) { const c = /\bca (sang|chieu|toi|[1-6])\b/.exec(s); return Object.assign({ k: 'xem', cd: 'lich', a: '', d: fd ? fd.date : E.now.date }, c ? { nhom: /\d/.test(c[1]) ? 'ca' + c[1] : c[1] === 'sang' ? 'sang' : 'toi' } : {}); }
  if (M.length === 1 && g) return { k: 'mon', mon: M, op: g.op, so: g.so };
  if (!M.length) { const cd = chuDe(s); if (['quy', 'congno', 'vipham', 'camket', 'kiemke', 'cuoica', 'chamcong', 'viec', 'snv', 'baocao'].indexOf(cd) >= 0) return { k: 'xem', cd, a: '' }; }
  if (!M.length && g && /\b(doanh (thu|so)|ban|ds|dt|so|target|duoi|tren|dat|%)\b|%/.test(s) && !/\b(thi dua|mon)\b/.test(s)) return { k: 'loc', d: /\b(hom nay|nay)\b/.test(s) ? 'nay' : /\bhom qua\b/.test(s) ? 'qua' : 'thang', op: g.op, so: g.so };
  return null;
}
/** "ai bán Sim tốt mà Điện tử yếu" · "Sim với Vivo bạn nào yếu cả hai" · "ai chưa đạt doanh thu mà còn giữ tiền" */
export function nhieuDk(t, E) {
  const s = gon(t); if (!E.now || !/\b(ai|ban nao|dua nao|may ban nao|nhung ban|nhung ai|nguoi nao|em nao|bao nhieu ban|may ban)\b/.test(s) || s.split(' ').length > 24) return null; let ds = null; const T = tachMon(t, E.mons || []);
  if (/\b(ca (hai|2|ba|3)|deu)\b/.test(s) && T.mon.length >= 2) { const g = giong(s); if (g) ds = T.mon.map(m => ({ k: 'mon', mon: [m], op: g.op, so: g.so })); }
  else { const P = t.split(/\s*,\s+(?:mà|nhưng|còn|lại|và)?\s*|\s+(?:nhưng mà|mà lại|mà còn|mà|nhưng|đồng thời|kiêm)\s+/iu).map(x => x.trim()).filter(Boolean); if (P.length >= 2 && P.length <= 3) { const L = P.map(x => dk1(x, E)); if (L.every(Boolean)) ds = L; } if (!ds) { const Q = t.split(/\s+(?:và|còn|với)\s+/iu); if (Q.length === 2) { const L = Q.map(x => dk1(x, E)); if (L.every(Boolean) && !(L[0].k === L[1].k && L[0].k !== 'mon')) ds = L; } } }
  if (!ds || ds.length < 2) return null; const nay = /\bhom nay\b|\bnay\b/.test(s); ds.forEach(x => { if (x.k === 'loc' && nay && !/\b(thang|luy ke)\b/.test(s)) x.d = 'nay'; }); return { k: 'chuoi', chung: 1, chac: 1, ds };
}
/** "ai dưới 80% thì nhắn cố lên", "ai chưa bán Sim thì tag giúp anh": xem rồi gọi đúng các bạn đó */
export function xemRoiLam(t, E, hieu1) {
  const f = fold(t), sau = /^(.+?)\s*(?:,|\broi\b|\bva\b)\s*(?:(?:em|thi|roi) )*nhac(?: (?:luon|giup|ho|dum|anh|em|di|nhe|nha|cac ban|may ban|may dua|lai|ho))*[\s.!]*$/.exec(f); if (sau) { const x = hieu1(t.slice(0, sau[1].length)); if (x && x.k === 'xem' && !x.doi) return { k: 'nhac', cd: x.cd, ten: [], nd: '', chac: 1 }; }
  const goi = /^(?:(?:em|giup anh|nho em) )*(?:tag|goi ten|goi|keu|nhac|nhan|bao|giuc)(?: (?:giup|ho|dum|anh|ten))* (?:may|cac|nhung|tui|het may|tat ca cac|toan bo) (?:ban|dua|em) (?:nao )?(?=duoi |tren |thap|cao |chua |con |dang (?:giu|no|thieu|thap|yeu)|yeu|kem|hut|thieu|no |giu )/.exec(f);
  if (goi) { const x = hieu1('ai ' + t.slice(goi[0].length)); if (x && ['loc', 'mon'].indexOf(x.k) >= 0) return Object.assign({}, x, (x.op === 'bot' || x.op === 'top') && x.so === 1 ? { so: 3 } : {}, { chac: 1 }); }
  const nhom = /^(?:(?:em|giup anh|nho em) )*(?:ai|(?:may|cac|nhung) (?:ban|dua|em)) (?:nao |dang )*((?:duoi|tren|tu) \d{1,3} ?%)\s+(?=(?:co len|nho|rang|tap trung|day manh|day them|chu y|luu y|coi lai|xem lai|lam on|gang)(?![a-z]))(.+)$/.exec(f);   // "mấy bạn dưới 80% cố lên nhé"
  if (nhom && !laHoi(nhom[2])) { const i = f.indexOf(nhom[1]), x = hieu1('ai ' + t.slice(i, i + nhom[1].length)); if (x && x.k === 'loc') return { k: 'chuoi', chung: 1, ds: [x, { k: 'tag', to: ['KQ'], nd: t.slice(f.length - nhom[2].length).replace(/[\s.!]+$/, '') }], chac: 1 }; }
  const cuoi = /^(.*\b(?:ai|ban nao|dua nao|nhung ban|may ban nao)\b.+?)[\s,]+(?:nhac|tag|goi ten|giuc)(?: (?:giup|ho|dum|luon|di|anh|em|nhe|nha|ten|cac ban|may ban|ho|voi|vao|vo))*[\s.!]*$/.exec(f); if (cuoi && !/\bthi$/.test(cuoi[1])) { const x = hieu1(t.slice(0, cuoi[1].length)); if (x && !x.doi && ['loc', 'mon'].indexOf(x.k) >= 0) return Object.assign({}, x, { chac: 1 }); if (x && !x.doi && x.k === 'xem') return { k: 'nhac', cd: x.cd, ten: [], nd: '', chac: 1 }; }
  if (/\b(phan hoi|giai trinh|giai thich|noi ly do)\b/.test(f)) return null; const m = /^(.*?\b(?:ai|ban nao|dua nao|may ban|cac ban|nhung ban|nhung ai|nguoi nao)\b.+?)\s*,?\s*\b(?:thi|la)\s+(?:(?:em|bot|giup anh|giup|anh muon|cu|nho|phai|ho anh|dum anh)\s+)*(nhac|tag|nhan|goi|keu|dan|noi|bao|gui|ghi loi|giao)(?![a-z])\s*(.*)$/s.exec(f); if (!m) return null;
  const a = t.slice(0, m[1].length).trim(), nd = dep(t.slice(t.length - m[3].length)).replace(/^(?:(?:mấy|các|tụi|những)?\s*(?:bạn|đứa|em|nó|no)\s*(?:đó|ấy|này|kia)?|giúp anh|giúp|anh|cho|với|là|giùm|dùm)(?:\s+|$)/iu, '').replace(/^(?:giúp anh|anh|là|rằng|nhắc|nhắn)\s+/iu, '').trim(), A = nhieuDk(a, E) || hieu1(a); if (!A || A.doi || ['loc', 'mon', 'xem', 'chuoi'].indexOf(A.k) < 0 || A.tl) return null;
  const v = m[2] === 'ghi loi' ? { k: 'lenh', key: 'loi', args: nd || a.replace(/^(?:ai|bạn nào|đứa nào)\s+/iu, ''), tg: ['KQ'], due: '' } : m[2] === 'giao' && nd ? { k: 'lenh', key: 'giao', args: nd, tg: ['KQ'] } : nd ? { k: 'tag', to: ['KQ'], nd } : null;
  if (!v) return A.k === 'xem' ? { k: 'nhac', cd: A.cd, ten: [], nd: '', chac: 1 } : Object.assign({}, A, { chac: 1 }); if (m[2] === 'nhac' && A.k === 'xem' && !nd) return { k: 'nhac', cd: A.cd, ten: [], nd: '', chac: 1 };
  return A.k === 'chuoi' ? Object.assign({}, A, { ds: A.ds.concat([v]), chac: 1 }) : { k: 'chuoi', chung: 1, ds: [Object.assign({}, A)].concat([v]), chac: 1 };
}
/** Việc ngoài app */
export const NGOAI = /\b(thoi tiet|troi (co )?(mua|nang)|co mua (khong|ko)|nang khong|bai tho|lam tho|bai hat|hat (cho|di)|ke chuyen|chuyen cuoi|gia (vang|xang|do|usd|bitcoin)|xo so|ket qua bong da|bong da|tin tuc|dich (giup|sang|cau)|nau (an|mon)|cong thuc|quan (an|nhau|cafe)|an gi|nguoi yeu|bac si|thuoc|may gio (roi|bay)|gia (cua )?(con |cai |chiec )?(may|tu|tivi|tv|quat|noi|bep|dien thoai|iphone|laptop|loa)|lap trinh|viet code)\b/;

/** Gõ không dấu, tên viết thường ("linh voi vu ai ban nhieu hon"): viết hoa chữ đúng là tên để nhận ra người. Bỏ qua tên trùng chữ hay dùng */
const HAYDUNG = new Set('nhung hoa ha ly huy an anh my mai nam tu sang tam hai ba thu nga tien ngan dung duc binh minh yen y'.split(' ')), KEM = /^(danh (sach|gia|muc|thiep|cho)|hien (tai|nay|dang|gio|thi|vat)|hanh (dong|chinh|khach|ly)|vu (viec|nay|do|an)|chau (au|a|my)|linh (kien|dong|hoat|tinh)|vinh (danh|du)|nhi dong)\b/;
export function hoaTen(t, staff) {
  if (/[\u0300-\u036f]|đ/i.test(String(t).normalize('NFD'))) return t; const G = {}; staff.forEach(n => { const g = norm(n.replace(/\s*\(.*$/, '')); if (!HAYDUNG.has(g) && g.length > 1 && !/ /.test(g)) G[g] = (G[g] || 0) + 1; });
  const W = String(t).split(/(\s+)/); return W.map((w, i) => { const g = norm(w).replace(/[^a-z]/g, ''); if (!G[g] || !/^[a-z]/.test(w)) return w; const sau = norm(W.slice(i).join('')), tr = norm(W[i - 2] || ''); return KEM.test(sau) || /^(bao|phat|van|thi|dich|nhiem|phuc|mua|the|thuc|xuat|phep|nghe)$/.test(tr) || g === 'nhi' && i >= W.length - 1 ? w : w[0].toUpperCase() + w.slice(1); }).join('');
}
