// Bot LINE · đọc 1 câu của quản lý rồi làm luôn, không hỏi lại, KHÔNG dùng AI (anh chốt 26/12).
// hieuCau = từ khoá (tn.js, mon.js, vapp.js). hieuHet = hiểu đủ mọi cách, thứ tự ở đầu cau.js. Câu không chắc thì trả null, bot nói chưa học kèm vài câu gần giống.
// Câu hỏi kiểu "sao hôm nay thấp vậy" chỉ gửi thẻ số liên quan + tag bạn, không viết lời.
import { norm, fold, findDay } from './core.js';
import { timTen, chuDe } from './tn.js';
import { ngo } from './phu.js';
import { nhanMon } from './mon.js';
import { hieu, viPham } from './tn.js';
import { hieuViec, tachDuoi } from './vapp.js';
import { addDays_ } from '../gas/core.js';
import { hieuBc } from './bc.js';
import { khopY, giongKho, lenhRo, tbNgam, nhieuDk, xemRoiLam, doiChu, laHoi, NGOAI, gon, hoaTen } from './cau.js';

const TU = 'jobcard phép đăng ký ký cặp kèm ai anh ảnh bao báo bảng biên bán bản bạn bị bot bài ca các cái cam cao cần chi chị cho chuyên chuyện chưa chờ chi tiết còn có coi con công của cua cuối danh danh sách doanh số duyệt dưới dụng dự event em e a gia giao giá giúp giữ gán gì góp gửi hàng hình hôm hẹn hồ sơ im lặng kho khách không ko k kiến kiểm kê kiểm quỹ quỹ kế hoạch kết quả kỳ loa lũy luỹ kế lý làm lạnh lịch lỗi mai mxh máy móc món môn mấy mỗi mới nay này ngày nghe nghỉ ngành nhiều nhiêu nhân nhất nhỉ nhé nha nv nào nữa nên nói nắm nộp nợ pg phân phần qua quản realtime rơi rồi sao sau share sim siêu so sách sánh sổ target thi thiếu thu tháng thông thấp thế thị tiết tiền top tivi tủ trên trăm trước trễ trả lời trực trong tuần tương tác tình hình từ từng tử tối sáng chiều tốt tới tờ team cả vas và viên việc vpp vùng về với vẫn xem xong xử yếu ý đang điện đua đâu đã đích đơn được đạt đẩy đến để định ơi hồi đi ạ ra chấm đọc tin app phiếu bao nhiêu hiện giờ nhóm st 8nttt bcnb % off lũy yêu phản quá hạn thứ chủ nhật bảy phạm full giải thích đủ gửi trình';
const TUNGHI = 'dạo vì tại vậy muốn phải cách ổn không đánh giá nhận xét phân tích gợi đề xuất kéo tăng lên giảm nguyên do thì là gì bây';
const DU = new Set(TU.split(/\s+/)), KD = new Set([...DU].map(norm).filter(w => ['don', 'bao', 'gui', 'goi', 'tra', 'nop', 'noi'].indexOf(w) < 0)), DU2 = new Set([...DU, ...TUNGHI.split(' ')]), KD2 = new Set([...KD, ...TUNGHI.split(' ').map(norm)]);
/** Mọi chữ trong câu (bỏ tên người, số) đều là chữ quen của câu xem số */
export function quenHet(t, tagged, staff, nghi) {
  const s = String((tagged && tagged.length ? t : timTen(t, [], staff).con) || '').normalize('NFC').toLowerCase(), dau = /[\u0300-\u036f]|đ/.test(s.normalize('NFD')), W = s.replace(/[^\p{L}\p{N}%]+/gu, ' ').trim().split(' ').filter(w => w && !/\d/.test(w)), A = nghi ? DU2 : DU, B = nghi ? KD2 : KD;
  return W.length <= 12 && W.every(w => (dau ? A.has(w) : B.has(norm(w))));
}
const XEM = ['xem', 'nv', 'loc', 'mon'];
/** Từ khoá hiểu chắc thì làm luôn */
export const chac = (t, o, tagged, staff) => !!o && !o.nghi && (!!o.chac || o.k !== 'hoilai' && !ngo(t, o) && (XEM.indexOf(o.k) < 0 || quenHet(t, tagged, staff)));

/* ---------- câu phải suy nghĩ từ số liệu ---------- */
const NGHI = /\b(dao nay|danh gia|nhan xet|phan tich|(co|van|co ve) on (khong|ko|k|chua)|on (khong|ko)|nen (lam|day|tap trung|uu tien|kem) (gi|sao|cai nao|mon nao|ai|vao)|(phai|can) (day|lam|tap trung|keo) (gi|sao|vao dau|vao gi)|lam gi (de|bay gio|tiep)|cach nao|lam sao|lam the nao|goi y|de xuat|tu van|nguyen nhan|(can|nen) kem|keo so)\b/;
const VISAO = /\b(vi sao|tai sao|sao)\b.*\b(thap|it|kem|yeu|cham|giam|tut|xuong|chua dat|khong dat|ko dat|cao|tang)\b|\b(thap|it|kem|yeu|cham|giam|tut|chua dat|khong dat)\b.*\b(vi sao|tai sao|do dau|vi dau)\b/, DOI = /\b(phan hoi|giai trinh|tra loi|noi (cho )?anh|cho anh (ro|biet)|bao cao)\b/;
/** Câu hỏi vì sao, nên làm gì → 1 hoặc 2 thẻ số liên quan nhất */
export function canSo(s, ten, now) {
  const d = now.date, x = (cd, o) => Object.assign({ k: 'xem', cd, a: '' }, o), thang = /\b(thang|ve dich|dich|luy ke|cuoi thang)\b/.test(s) && !/\bhom nay\b/.test(s), day = /\b(day|mon|tap trung|keo|gi)\b/.test(s);
  if (ten.length === 1) return day && /\b(day|mon|tap trung)\b/.test(s) ? [x('monday', { ten })] : [{ k: 'nv', ten }]; if (ten.length > 1) return [x('soban', { ten })];
  if (/\bnganh\b/.test(s)) return [x('nganh', { d: thang ? 'thang' : d })];
  if (/\btuan\b/.test(s)) return [x('tuan')];
  if (/\bkem\b/.test(s) && /\b(ai|ban nao|them)\b/.test(s)) return [{ k: 'loc', d: 'thang', op: '<', so: 100 }];
  if (/\b(cong viec|viec|van hanh)\b/.test(s)) return [x('homnay')];
  if (/\bhom qua\b/.test(s)) return [x('sosanh', { d, d2: homQua(d) })];
  if (thang) return day ? [x('monday')] : [{ k: 'loc', d: 'thang', op: 'het', so: 0 }];
  return day ? [x('conthieu', { ky: 'nay' }), x('monday')] : [{ k: 'loc', d: 'nay', op: 'het', so: 0 }];
}
const homQua = d => new Date(Date.parse(d) - 864e5).toISOString().slice(0, 10);
/** Câu hỏi vì sao, đánh giá, nên làm gì? */
function phaiNghi(t, o, E) {
  const s = norm(t).replace(/[?!.,;:]+/g, ' ').replace(/\s+/g, ' ').trim(); if (!E.now || o && ['hd', 'mo', 'gt', 'gan', 'duyet', 'huy', 'gui', 'tag', 'nhac', 'dem'].indexOf(o.k) >= 0 || o && o.k === 'lenh' && o.key !== 'trethang') return null;
  if (o && o.k === 'xem' && o.cd === 'monday' && !/\b(muon|de|sao|cach)\b/.test(s)) return null;   // "hôm nay nên đẩy gì" đã có thẻ riêng
  const T = timTen(t, E.tagged, E.staff), vs = VISAO.test(s) || /\bsao\b/.test(s) && /(?<!\p{L})ế(?!\p{L})/u.test(String(t).normalize('NFC').toLowerCase()); if (DOI.test(s) || T.err || !NGHI.test(s) && !vs) return null;
  if (vs && !NGHI.test(s) && (T.ten.length || /\b(ai|ban nao|nhung ban|cac ban|may ban|dua nao|tui no)\b/.test(s)) && !(!T.ten.length && (/\bai (cung|nay)\b|\bdeu\b/.test(s) || o && o.k === 'hoilai'))) return null;   // "Vũ sao thấp vậy" = hỏi thẳng bạn đó (đòi giải trình), giữ như cũ
  if (/\bai\b.*\b(tot|gioi|cao|ngon) (vay|the|qua)\b/.test(s) && !/\b(sao|cach|the nao)\b/.test(s)) return null;   // "home credit ai kéo số tốt vậy" = hỏi tên, không phải hỏi lý do
  if (/^(cho|giao|ghi|nhac|gui|tag|tao|duyet|xoa|huong dan|chi lai)\b/.test(s)) return null; return { s, ten: T.ten };
}
/* ---------- câu nhiều việc ---------- */
const LENH = /^(em |bot |roi |xong |va |thi |giup anh |nho |con )*(?!gui (cho )?(anh|chi|em|minh)\b)(ghi (loi|nhac|vi pham)|giao|nhac|tag|gui|nhan|keu|goi|tao thong bao|dang thong bao|doi|chuyen|duyet|tu choi|gan|huong dan|xoa|cho .+ (nghi|off))\b/;
const gioi = o => o && o.k !== 'hoilai' && o.k !== 'ngoai';
/** f = hàm hiểu 1 phần của câu */
function nhieuViec(t, o, E, f) {
  if (!E.now || /[:\n]/.test(t) || o && (o.k === 'mon' || o.k === 'lenh' && ['trienkhai', 'fbthem', 'help'].indexOf(o.key) >= 0)) return null;
  const P = t.split(/\s*[,;.]\s+|\s+(?:rồi|roi|và|va|với|voi|còn|đồng thời)\s+/i).map(x => x.trim()).filter(Boolean); if (P.length < 2 || P.length > 4) return null;
  const lenh = x => LENH.test(norm(x)) || /\b(phan hoi|giai trinh|thi (nhac|tag|nhan|giao|ghi|keu|goi))\b/.test(norm(x)), L = P.filter(lenh).length, xemDo = x => !lenh(x) && /\b(ai|bao nhieu|doanh (so|thu)|xem|luy ke|thi dua)\b|%/.test(norm(x));
  const C = new Set(P.map(x => chuDe(norm(x))).filter(Boolean)); if (!(L === 1 && P.some(xemDo)) && L < 2 && (C.size < 2 || L)) return null;
  const E2 = Object.assign({}, E, { ctx: null }), ds = P.map(x => f(x, E2)); return ds.every(gioi) ? { ds: ds.flatMap(x => x.k === 'chuoi' && !x.chung ? x.ds : [x]).slice(0, 5) } : L === 1 && P.some(xemDo) ? { ds: null } : null;
}
function hieuDon(t, E) { const v = t ? hieuViec(t, E) : null; if (v) return Object.assign(v, { chac: 1 }); const o = hieu(t || 'thế nào', E), m = t ? nhanMon(t, o, E) : null; return m || (E.now && t && themY(t, o, E)) || o; }
/** Mấy kiểu câu từ khoá chưa có */
function themY(t, o, E) {
  const s = norm(t).replace(/[?!.,;:]+/g, ' ').replace(/\s+/g, ' ').trim(), fd = findDay(t, E.now.date, true), C = E.ctx || {};
  if (o && (o.k === 'xem' || o.k === 'loc') && /\bchua\b.*\bthi (em |bot |giup |anh |cu )*(nhac|keu|goi)\b/.test(s) && chuDe(s) && !timTen(t, E.tagged, E.staff).ten.length) return { k: 'nhac', cd: chuDe(s), ten: [], nd: '', chac: 1 };   // "ai chưa nộp Cuối ca thì nhắc"
  if (o && o.k === 'loc' && /\b(di lam|co ca|lam ca|vao ca)\b/.test(s)) return { k: 'chuoi', chung: 1, [/\b(nhac|tag|nhan|goi|keu|giao|ghi|gui|phan hoi|giai trinh)\b/.test(s) ? 'nghi' : 'chac']: 1, ds: [{ k: 'xem', cd: 'lich', a: '', d: fd ? fd.date : E.now.date }, { k: 'loc', d: /\b(thang|du kien|luy ke)\b/.test(s) ? 'thang' : 'nay', op: o.op, so: o.so }] };   // "mai ai đi làm mà đang dưới 80%"
  if (/^(con |the |vay )*(may|cac|nhung|2|3|hai|ba) ban (do|nay|kia|ay)\b/.test(s) && (C.ng || []).length && (fd || /\b(thang|sao|the nao)\b/.test(s)) && !/\b(phan hoi|giai trinh|nhac|loi|giao|nop|lam)\b/.test(s)) return { k: 'loc', d: !fd ? /\bthang\b/.test(s) ? 'thang' : 'nay' : fd.date === E.now.date ? 'nay' : fd.date === homQua(E.now.date) ? 'qua' : fd.date, op: 'het', so: 0, ten: C.ng.slice(), chac: 1 };   // "mấy bạn đó hôm qua sao"
  { const m = /^(?:mấy|các|những|2|3|hai|ba)\s+(?:bạn|đứa)\s+(?:đó|này|kia|ấy)\s+(.+)$/iu.exec(t.trim());   // "mấy bạn đó gọi lại khách giúp anh"
    if (m && (C.ng || []).length && m[1].trim().split(/\s+/).length > 1 && !/[?%]/.test(m[1]) && !/\b(sao|the nao|bao nhieu|gi|nao|ai|may|chua|khong|ko|roi|duoc|doanh|ban|target|thang|tuan|hom qua|phan hoi|giai trinh|tra loi|giai thich|nghe|ro|loi|nhac|giao|phat|ghi)\b/.test(norm(m[1]))) return { k: 'tag', to: C.ng.slice(), nd: m[1].trim().replace(/(\s+(?:giúp|dùm|giùm|hộ)\s+anh|\s+(?:nha|nhé|đi))*(\s+em)?$/iu, ''), chac: 1 }; }
  if (o && (['loc', 'nv'].indexOf(o.k) >= 0 || o.cd === 'realtime' || o.cd === 'doso') && !o.doi && /\b((tung|theo|moi) ngay|(may|\d+) (ngay|hom|bua) (nay|qua|gan day|roi)|gan day)\b/.test(s) && !/\b(ai|ban nao|dua nao|can|phai|nhat|con thieu)\b|%/.test(s)) return Object.assign({ k: 'xem', cd: 'dien', a: '' }, o.ten && o.ten.length ? { ten: o.ten } : {});   // "mấy ngày nay bán sao"
  { const k = /\btu (\d{1,3}) ?%? (?:toi|den) (\d{1,3}) ?%/.exec(s) || /\btu (\d{1,3}) ?%? ?- ?(\d{1,3}) ?%/.exec(s); if (k) return { k: 'loc', d: /\b(thang|luy ke)\b/.test(s) ? 'thang' : 'nay', op: '<', so: +k[2], chac: 1 }; }
  if (/\b(ai|ban nao|dua nao|nhung ban nao|may ban nao)\b.*\b(0 dong|0d|0 tr|(chua|khong|ko) (ban |co |ra |mo )+(duoc )?(gi|don nao|don|dong nao|cai gi|cai nao|so nao|so|hang))\b/.test(s) && !/\b(pg|giao|gan|no|cong no|bao gia|to roi|khach|share|tien)\b/.test(s) && !(o && o.k === 'mon')) return { k: 'loc', d: /\b(thang|luy ke)\b/.test(s) ? 'thang' : /\bhom qua\b/.test(s) ? 'qua' : 'nay', op: '<', so: 1, ...(DOI.test(s) ? { doi: 1, due: (o && o.due) || '' } : {}), chac: 1 };   // "ai chưa bán được gì"
  { const N = timTen(t, E.tagged, E.staff).ten; if (N.length && /\b(giai trinh|phan hoi|tra loi anh|rep anh)( anh| gi)?( chua| roi| gi| khong| sao)+$/.test(s)) return { k: 'gt', act: 'ai', ten: N, chac: 1 }; if (N.length && /\b(di lam|vo ca|vao ca|toi|den|toi lam|len ca|co mat)( sieu thi)?( chua| khong| ko| roi)$/.test(s)) return { k: 'xem', cd: 'lich', a: N[0], ten: N, chac: 1 }; }
  { const N = timTen(t, E.tagged, E.staff).ten; if (N.length > 1 && /\b(ai|ban nao|dua nao)\b/.test(s) && /\b(hon|nhat)\b/.test(s) && !(o && ['lenh', 'tag', 'gui', 'doi', 'nhac'].indexOf(o.k) >= 0)) return { k: 'xem', cd: 'soban', a: '', ten: N, chac: 1 }; }   // "Linh với Vũ ai bán nhiều hơn"
  if (o && o.k === 'xem' && o.cd === 'lich' && !(o.ten || []).length) {   // "ca sáng hôm nay gồm những ai" → chỉ ca sáng
    const m = /\bca (sang|chieu|toi|[1-6])\b/.exec(s) || /\b(sang|chieu|toi) (?:nay|mai)\b/.exec(s); if (m && !/\btuan\b/.test(s)) return { k: 'xem', cd: 'lich', a: o.a, d: fd ? fd.date : E.now.date, nhom: /\d/.test(m[1]) ? 'ca' + m[1] : m[1] === 'sang' ? 'sang' : 'toi' };
  }
  if (o && (o.k === 'loc' || o.cd === 'realtime') && !o.doi && /\bhom nay\b/.test(s) && /\bhom qua\b/.test(s) && !/\b(ai|ban nao)\b|%/.test(s)) return { k: 'xem', cd: 'sosanh', a: '', d: E.now.date, d2: homQua(E.now.date) };
  return null;
}
/** Đọc bằng từ khoá, có nhận tên môn thi đua. E = {staff, tagged, now, ctx, gt, mons}. Kèm phat: 1 (trễ thì ghi lỗi), bao: 1 (xong báo lại), nghi: 1 (chưa chắc) */
export function hieuCau(t0, E, f) {
  { const b = E.now && hieuBc(t0, E); if (b) return b; }   // báo cáo theo giờ, thẻ từng bạn
  const D = E.now ? tachDuoi(t0) : { t: t0, phat: 0, bao: 0 }, t = D.t || t0; if (D.phat && !D.t) return { k: 'phat', chac: 1 };
  let o = hieuDon(t, E); const N = phaiNghi(t, o, E);
  if (N) { const ds = canSo(N.s, N.ten, E.now), c = ds.length > 1 ? { k: 'chuoi', ds } : ds[0]; c[quenHet(t, E.tagged, E.staff, 1) ? 'chac' : 'nghi'] = 1; if (c.nghi) c.vs = 1; return c; }
  const M = nhieuViec(t, o, E, f || ((x, e) => hieuDon(x, e))); if (M) o = M.ds ? { k: 'chuoi', ds: M.ds, chac: 1 } : o ? Object.assign({}, o, { nghi: 1 }) : o;
  return kemDuoi(o, D);
}
/** Gắn "trễ thì ghi lỗi", "xong báo lại anh" vào việc phải làm */
function kemDuoi(o, D) {
  if (!o || !D.phat && !D.bao) return o; const g = Object.assign(D.phat ? { phat: 1 } : {}, D.bao ? { bao: 1 } : {}); if (o.k !== 'chuoi') return Object.assign({}, o, g);
  const ds = o.ds.slice(), i = ds.map(x => ['doi', 'lenh', 'nhac', 'tag', 'gui'].indexOf(x.k) >= 0 || !!x.doi).lastIndexOf(true); if (i >= 0) ds[i] = Object.assign({}, ds[i], g); return Object.assign({}, o, { ds });
}
const LEDU = ['tag', 'gui', 'nhac', 'hen', 'doi', 'hd', 'nv', 'xem', 'loc', 'mon', 'dem'];
/** 1 việc, không xét câu nhiều việc */
function mot(t, E) {
  const quen = x => quenHet(x, E.tagged, E.staff), ch = o => chac(t, o, E.tagged, E.staff), don = (x, e) => mot(x, e || E); let y = /sơ đồ/i.test(t) && !/vệ sinh/i.test(t) ? null : khopY(t, E); if (y) { const o = hieuCau(y, Object.assign({}, E, { tagged: E.tagged || [] })); if (gioi(o)) return Object.assign({}, o, { chac: 1 }); }
  const C = xemRoiLam(t, E, x => hieuDon(x, Object.assign({}, E, { ctx: null }))) || nhieuDk(t, E); if (C) return C;
  if (/^(nho|hay|dung|phai) /.test(gon(timTen(t, [], E.staff).con)) && !laHoi(t)) { const L = lenhRo(t, E, null, quen); if (L) return L; }   // "Vũ nhớ up ảnh vệ sinh" là lời dặn, không phải xem
  const o = hieuCau(t, E, don), c = ch(o), la = o && XEM.indexOf(o.k) >= 0 && !o.doi; if (c && !la && o.k !== 'chuoi' || o && o.doi) return o;
  const L = lenhRo(t, E, o, quen); if (L) return L; if (c) return o; const B = !o || o.k === 'hoilai' || la ? tbNgam(t, E) : null; if (B) return B;
  if (o && o.k === 'hoilai' && o.r && o.r.viec === 'giao' && o.r.nd) return { k: 'tag', to: 'now', nd: o.r.nd, chac: 1 };   // giao việc mà không nói ai: gọi các bạn đang trong ca
  if (o && o.k !== 'hoilai' && !la && !o.nghi) return o;
  if (NGOAI.test(gon(t)) && !(o && o.k !== 'hoilai' && !la)) return { k: 'ngoai', chac: 1 };
  const t2 = doiChu(t); if (t2 !== t) { y = khopY(t2, E); const p = hieuCau(y || t2, E, don); if (gioi(p) && (y || chac(t2, p, E.tagged, E.staff))) return p; const L2 = lenhRo(t2, E, p, quen); if (L2) return L2; }
  const hoi = laHoi(t) || o && o.vs; if (la && hoi && !ngo(t, o) && ['realtime', 'doso'].indexOf(o.cd) < 0 && ['loc', 'nv'].indexOf(o.k) < 0 && gon(t).split(' ').length <= 16) return o;   // đã rõ mục
  if (hoi || la) { y = giongKho(t, E) || giongKho(t2, E); if (y) { const p = hieuCau(y, E); if (gioi(p) && (XEM.indexOf(p.k) >= 0 || p.k === 'gt')) return p; } }
  if (o && (la || o.k === 'chuoi') && hoi && !ngo(t, o) && gon(t).split(' ').length <= 16) return o;   // câu hỏi có vài chữ lạ: xem số thì không hại gì
  if (o && la && !o.vs && !ngo(t, o) && ['realtime', 'doso'].indexOf(o.cd) < 0 && ['loc', 'nv'].indexOf(o.k) < 0 && gon(t).split(' ').length <= 10) return o;   // có tên mục rõ ràng ("vi phạm tuần này")
  return o && o.k === 'hoilai' ? o : null;
}
/** Hiểu câu đủ mọi cách → việc phải làm, hoặc null khi không chắc */
export function hieuHet(t0, E) {
  const G = E.tagged || [], viec = o => o && o.k !== 'hoilai' && o.k !== 'ngoai' && !(XEM.indexOf(o.k) >= 0 && !o.doi); { const v = E.now && viPham(G.length ? t0 : hoaTen(t0, E.staff || []), G, E.staff || []); if (v) return v; const b = E.now && hieuBc(t0, E); if (b) return b; } if (!G.length) return hieu1(t0, E);
  // có tag tên người: đọc như thường, chưa ra việc phải làm thì đọc lại với tên đặt đầu câu ("@Vũ @Linh dọn kho trước 20h")
  const a = hieu1(t0, E); if (viec(a) && !/^(nho|hay|dung|phai) /.test(gon(t0))) return a; const b = hieu1(G.join(', ') + ' ' + t0, Object.assign({}, E, { tagged: [] })); if (viec(b)) return b;
  return a || b || (E.now && String(t0).trim().length > 2 && !laHoi(t0) ? { k: 'tag', to: G.slice(), nd: String(t0).trim(), chac: 1 } : null);
}
const LOAILOI = { loi: 'Ghi lỗi', nhac: 'Ghi nhắc nhở', tre: 'Ghi trễ', xlkl: 'Ghi XLKL' };
function hieu1(t0, E) {
  if (!(E.tagged || []).length) t0 = hoaTen(t0, E.staff || []);
  { const m = /^(?:(?:may|cac|nhung|tui) (?:ban|dua|em)|ban|dua) (?:nao )?(?:dang |con )?(?=(?:duoi|tren) \d)/.exec(fold(t0)); if (m) t0 = 'ai ' + String(t0).normalize('NFC').slice(m[0].length); }   // "các bạn dưới 50% laptop" = "ai dưới 50% laptop"
  if (E.now) t0 = String(t0).normalize('NFC').replace(/(?<!\p{L})h[ôo]m kia(?!\p{L})/giu, () => { const d = addDays_(E.now.date, -2); return d.slice(8) + '/' + d.slice(5, 7); });
  const D = E.now ? tachDuoi(t0) : { t: t0, phat: 0, bao: 0 }, t = D.t || t0; if (D.phat && !D.t) return { k: 'phat', chac: 1 };
  // trùng tên (2 bạn Huy) mà chỉ nhắn hoặc xem thì lấy cả hai; ghi lỗi, giao việc thì vẫn phải nói rõ bạn nào
  const N = (E.tagged || []).length ? {} : timTen(t, [], E.staff || []); if (N.err) { const hai = haiTen(t, E.staff || []); if (hai) { const o = mot(hai, E); if (o && LEDU.indexOf(o.k) >= 0) return kemDuoi(o, D); } }
  const o = mot(t, E);
  if (o && !o.doi && (['loc', 'mon', 'nv'].indexOf(o.k) >= 0 || o.k === 'xem' && ['doso', 'realtime', 'tdst', 'ctnv', 'nganh', 'conthieu', 'monday'].indexOf(o.cd) >= 0) && /\bthang (truoc|vua roi|vua qua)\b|^thang roi\b/.test(gon(t)) && !/\bso\b.*\bthang truoc\b/.test(gon(t))) return { k: 'hoilai', t: 'Số liệu trong app chỉ có tháng này, chưa xem lại được tháng trước.', chac: 1 };
  if (o && o.k === 'lenh' && LOAILOI[o.key] && !o.tg && !(E.tagged || []).length) { const x = timTen(String(o.args || ''), [], E.staff || []); if (!x.ten.length) return { k: 'hoilai', t: x.err || LOAILOI[o.key] + ' cho bạn nào?', chac: 1 }; }
  return kemDuoi(o, D);
}
function haiTen(t, staff) {
  const G = {}; staff.forEach(n => { const g = n.replace(/\s*\(.*$/, ''); (G[g] = G[g] || []).push(n); }); let r = t, co = 0;
  Object.keys(G).filter(g => G[g].length > 1).forEach(g => { r = r.replace(new RegExp('(?<![\\p{L}\\d])' + g + '(?![\\p{L}\\d])(?!\\s*\\(?\\d{2,})', 'giu'), () => { co = 1; return G[g].join(', '); }); }); return co ? r : null;
}
