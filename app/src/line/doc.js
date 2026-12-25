// Bot LINE · đọc 1 câu của quản lý (anh chốt 25/12: đọc và làm luôn, không hỏi lại).
// Câu mà MỌI chữ đều quen với câu xem số, hoặc lệnh mở đầu rõ ràng ("ghi lỗi Vũ…") thì từ khoá làm ngay. Còn chữ lạ thì AI đọc cả câu, từ khoá chỉ bổ sung chi tiết (ngày, %) và thay khi AI lỗi.
// 4.89.0: câu phải suy nghĩ ("sao hôm nay thấp vậy", "Vũ dạo này sao rồi") → {k: 'chuoi', tl: 1, ds: [các mục số liệu cần lấy]}, câu nhiều việc → {k: 'chuoi', ds}. tl.js chạy.
import { norm, findDay } from './core.js';
import { timTen, chuDe } from './tn.js';
import { ngo, hieuAi } from './ai.js';
import { nhanMon } from './mon.js';
import { hieu } from './tn.js';
import { hieuViec, tachDuoi } from './vapp.js';

const TU = 'ai anh ảnh bao báo bảng biên bán bản bạn bị bot bài ca các cái cam cao cần chi chị cho chuyên chuyện chưa chờ chi tiết còn có coi con công của cua cuối danh danh sách doanh số duyệt dưới dụng dự event em e a gia giao giá giúp giữ gán gì góp gửi hàng hình hôm hẹn hồ sơ im lặng kho khách không ko k kiến kiểm kê kiểm quỹ quỹ kế hoạch kết quả kỳ loa lũy luỹ kế lý làm lạnh lịch lỗi mai mxh máy móc món môn mấy mỗi mới nay này ngày nghe nghỉ ngành nhiều nhiêu nhân nhất nhỉ nhé nha nv nào nữa nên nói nắm nộp nợ pg phân phần qua quản realtime rơi rồi sao sau share sim siêu so sách sánh sổ target thi thiếu thu tháng thông thấp thế thị tiết tiền top tivi tủ trên trăm trước trễ trả lời trực trong tuần tương tác tình hình từ từng tử tối sáng chiều tốt tới tờ team cả vas và viên việc vpp vùng về với vẫn xem xong xử yếu ý đang điện đua đâu đã đích đơn được đạt đẩy đến để định ơi hồi đi ạ ra chấm đọc tin app phiếu bao nhiêu hiện giờ nhóm st 8nttt bcnb % off lũy yêu phản quá hạn giải thích đủ gửi trình';
const TUNGHI = 'dạo vì tại vậy muốn phải cách ổn không đánh giá nhận xét phân tích gợi đề xuất kéo tăng lên giảm nguyên do thì là gì bây';
const DU = new Set(TU.split(/\s+/)), KD = new Set([...DU].map(norm).filter(w => ['don', 'bao', 'gui', 'goi', 'tra', 'nop', 'noi'].indexOf(w) < 0)), DU2 = new Set([...DU, ...TUNGHI.split(' ')]), KD2 = new Set([...KD, ...TUNGHI.split(' ').map(norm)]);
/** Mọi chữ trong câu (bỏ tên người, số) đều là chữ quen của câu xem số */
export function quenHet(t, tagged, staff, nghi) {
  const s = String((tagged && tagged.length ? t : timTen(t, [], staff).con) || '').normalize('NFC').toLowerCase(), dau = /[\u0300-\u036f]|đ/.test(s.normalize('NFD')), W = s.replace(/[^\p{L}\p{N}%]+/gu, ' ').trim().split(' ').filter(w => w && !/\d/.test(w)), A = nghi ? DU2 : DU, B = nghi ? KD2 : KD;
  return W.length <= 12 && W.every(w => (dau ? A.has(w) : B.has(norm(w))));
}
const XEM = ['xem', 'nv', 'loc', 'mon'];
/** Từ khoá hiểu chắc thì khỏi hỏi AI */
export const chac = (t, o, tagged, staff) => !!o && !o.nghi && (!!o.chac || o.k !== 'hoilai' && !ngo(t, o) && (XEM.indexOf(o.k) < 0 || quenHet(t, tagged, staff)));

/* ---------- câu phải suy nghĩ từ số liệu ---------- */
const NGHI = /\b(dao nay|danh gia|nhan xet|phan tich|(co|van|co ve) on (khong|ko|k|chua)|on (khong|ko)|nen (lam|day|tap trung|uu tien|kem) (gi|sao|cai nao|mon nao|ai|vao)|(phai|can) (day|lam|tap trung|keo) (gi|sao|vao dau|vao gi)|lam gi (de|bay gio|tiep)|cach nao|lam sao|lam the nao|goi y|de xuat|tu van|nguyen nhan|(can|nen) kem|keo so)\b/;
const VISAO = /\b(vi sao|tai sao|sao)\b.*\b(thap|it|kem|yeu|e|cham|giam|tut|xuong|chua dat|khong dat|ko dat|cao|tang)\b|\b(thap|it|kem|yeu|cham|giam|tut|chua dat|khong dat)\b.*\b(vi sao|tai sao|do dau|vi dau)\b/, DOI = /\b(phan hoi|giai trinh|tra loi|noi (cho )?anh|cho anh (ro|biet)|bao cao)\b/;
/** Các mục số liệu cần có để trả lời (dùng ngay khi câu quen, hoặc khi AI không nói cần mục nào) */
export function canSo(s, ten, now) {
  const d = now.date, T2 = new Date(Date.parse(d) - ((new Date(d).getUTCDay() + 6) % 7) * 864e5).toISOString().slice(0, 10), thang = /\b(thang|ve dich|dich|luy ke|cuoi thang)\b/.test(s) && !/\bhom nay\b/.test(s);
  if (ten.length === 1) return [{ k: 'nv', ten }, { k: 'xem', cd: 'dien', a: '', ten }, { k: 'xem', cd: 'monday', a: '', ten }, { k: 'xem', cd: 'conthieu', a: '', ten, ky: 'thang' }];
  if (ten.length > 1) return [{ k: 'xem', cd: 'soban', a: '', ten }, { k: 'loc', d: 'nay', op: 'het', so: 0, ten }, { k: 'loc', d: 'thang', op: 'het', so: 0, ten }];
  if (/\bnganh\b/.test(s)) return [{ k: 'xem', cd: 'nganh', a: '', d }, { k: 'xem', cd: 'nganh', a: '', d: 'thang' }, { k: 'xem', cd: 'sosanh', a: '', d, d2: homQua(d) }];
  if (/\btuan\b/.test(s)) return [{ k: 'xem', cd: 'tuan', a: '' }, { k: 'xem', cd: 'dien', a: '' }, { k: 'xem', cd: 'nhieungay', a: '', tu: T2, den: d, nhan: 'TUẦN NÀY', op: 'het', so: 0 }];
  if (/\bkem\b/.test(s) && /\b(ai|ban nao|them)\b/.test(s)) return [{ k: 'loc', d: 'thang', op: 'het', so: 0 }, { k: 'loc', d: 'nay', op: 'het', so: 0 }, { k: 'xem', cd: 'ctnv', a: '' }];
  if (/\b(cong viec|viec|van hanh)\b/.test(s)) return [{ k: 'xem', cd: 'homnay', a: '' }, { k: 'xem', cd: 'baocao', a: '' }, { k: 'xem', cd: 'conthieu', a: '', ky: 'nay' }];
  return thang ? [{ k: 'xem', cd: 'conthieu', a: '', ky: 'thang' }, { k: 'xem', cd: 'monday', a: '' }, { k: 'xem', cd: 'nganh', a: '', d: 'thang' }, { k: 'loc', d: 'thang', op: 'het', so: 0 }] : [{ k: 'loc', d: 'nay', op: 'het', so: 0 }, { k: 'xem', cd: 'toinay', a: '' }, /\b(day|mon|tap trung|keo)\b/.test(s) ? { k: 'xem', cd: 'monday', a: '' } : { k: 'xem', cd: 'dien', a: '' }, { k: 'xem', cd: 'sosanh', a: '', d, d2: homQua(d) }, { k: 'xem', cd: 'conthieu', a: '', ky: 'nay' }];
}
const homQua = d => new Date(Date.parse(d) - 864e5).toISOString().slice(0, 10);
/** Câu này cần trả lời bằng lời? → danh sách mục cần lấy, hoặc null */
function phaiNghi(t, o, E) {
  const s = norm(t).replace(/[?!.,;:]+/g, ' ').replace(/\s+/g, ' ').trim(); if (!E.now || o && ['hd', 'mo', 'gt', 'gan', 'duyet', 'huy', 'gui', 'tag', 'nhac', 'dem'].indexOf(o.k) >= 0 || o && o.k === 'lenh' && o.key !== 'trethang') return null;
  if (o && o.k === 'xem' && o.cd === 'monday' && !/\b(muon|de|sao|cach)\b/.test(s)) return null;   // "hôm nay nên đẩy gì" đã có thẻ riêng
  const T = timTen(t, E.tagged, E.staff), vs = VISAO.test(s); if (DOI.test(s) || T.err || !NGHI.test(s) && !vs) return null;
  if (vs && !NGHI.test(s) && (T.ten.length || /\b(ai|ban nao|nhung ban|cac ban|may ban|dua nao|tui no)\b/.test(s)) && !(!T.ten.length && (/\bai (cung|nay)\b|\bdeu\b/.test(s) || o && o.k === 'hoilai'))) return null;   // "Vũ sao thấp vậy" = hỏi thẳng bạn đó (đòi giải trình), giữ như cũ
  if (/\bai\b.*\b(tot|gioi|cao|ngon) (vay|the|qua)\b/.test(s) && !/\b(sao|cach|the nao)\b/.test(s)) return null;   // "home credit ai kéo số tốt vậy" = hỏi tên, không phải hỏi lý do
  if (/^(cho|giao|ghi|nhac|gui|tag|tao|duyet|xoa|huong dan|chi lai)\b/.test(s)) return null; return { s, ten: T.ten };
}
/* ---------- câu nhiều việc ---------- */
const LENH = /^(em |bot |roi |xong |va |thi |giup anh |nho |con )*(?!gui (cho )?(anh|chi|em|minh)\b)(ghi (loi|nhac|vi pham)|giao|nhac|tag|gui|nhan|keu|goi|tao thong bao|dang thong bao|doi|chuyen|duyet|tu choi|gan|huong dan|xoa|cho .+ (nghi|off))\b/;
function nhieuViec(t, o, E) {
  if (!E.now || /[:\n]/.test(t) || o && (o.k === 'mon' || o.k === 'lenh' && ['trienkhai', 'fbthem', 'help'].indexOf(o.key) >= 0)) return null;
  const P = t.split(/\s*[,;.]\s+|\s+(?:rồi|roi|và|va|với|voi|còn|đồng thời)\s+/i).map(x => x.trim()).filter(Boolean); if (P.length < 2 || P.length > 4) return null;
  const lenh = x => LENH.test(norm(x)) || /\b(phan hoi|giai trinh|thi (nhac|tag|nhan|giao|ghi|keu|goi))\b/.test(norm(x)), L = P.filter(lenh).length; if (L === 1 && P.some(x => !lenh(x) && /\b(ai|bao nhieu|doanh (so|thu)|xem|luy ke|thi dua)\b|%/.test(norm(x)))) return { ds: null };   // 1 lệnh + 1 câu xem số
  const C = new Set(P.map(x => chuDe(norm(x))).filter(Boolean)); if (L < 2 && (C.size < 2 || L)) return null;
  const ds = P.map(x => hieuDon(x, Object.assign({}, E, { ctx: null })) || null), ok = ds.every(x => x && x.k !== 'hoilai'); return { ds: ok ? ds : null, xem: L === 0 && ok && ds.every((x, i) => XEM.indexOf(x.k) >= 0 && chac(P[i], x, E.tagged, E.staff)) };
}
function hieuDon(t, E) { const v = t ? hieuViec(t, E) : null; if (v) return Object.assign(v, { chac: 1 }); const o = hieu(t || 'thế nào', E), m = t ? nhanMon(t, o, E) : null; return m || (E.now && t && themY(t, o, E)) || o; }
/** Mấy kiểu câu ghép 2 ý hay gặp */
function themY(t, o, E) {
  const s = norm(t).replace(/[?!.,;:]+/g, ' ').replace(/\s+/g, ' ').trim(), fd = findDay(t, E.now.date, true), C = E.ctx || {};
  if (o && (o.k === 'xem' || o.k === 'loc') && /\bchua\b.*\bthi (em |bot |giup |anh |cu )*(nhac|keu|goi)\b/.test(s) && chuDe(s) && !timTen(t, E.tagged, E.staff).ten.length) return { k: 'nhac', cd: chuDe(s), ten: [], nd: '', chac: 1 };   // "ai chưa nộp Cuối ca thì nhắc"
  if (o && o.k === 'loc' && /\b(di lam|co ca|lam ca|vao ca)\b/.test(s)) return { k: 'chuoi', chung: 1, [/\b(nhac|tag|nhan|goi|keu|giao|ghi|gui|phan hoi|giai trinh)\b/.test(s) ? 'nghi' : 'chac']: 1, ds: [{ k: 'xem', cd: 'lich', a: '', d: fd ? fd.date : E.now.date }, { k: 'loc', d: /\b(thang|du kien|luy ke)\b/.test(s) ? 'thang' : 'nay', op: o.op, so: o.so }] };   // "mai ai đi làm mà đang dưới 80%"
  if (/^(con |the |vay )*(may|cac|nhung|2|3|hai|ba) ban (do|nay|kia|ay)\b/.test(s) && (C.ng || []).length && (fd || /\b(thang|sao|the nao)\b/.test(s)) && !/\b(phan hoi|giai trinh|nhac|loi|giao|nop|lam)\b/.test(s)) return { k: 'loc', d: !fd ? /\bthang\b/.test(s) ? 'thang' : 'nay' : fd.date === E.now.date ? 'nay' : fd.date === homQua(E.now.date) ? 'qua' : fd.date, op: 'het', so: 0, ten: C.ng.slice(), chac: 1 };   // "mấy bạn đó hôm qua sao"
  { const m = /^(?:mấy|các|những|2|3|hai|ba)\s+(?:bạn|đứa)\s+(?:đó|này|kia|ấy)\s+(.+)$/iu.exec(t.trim());   // "mấy bạn đó gọi lại khách giúp anh"
    if (m && (C.ng || []).length && m[1].trim().split(/\s+/).length > 1 && !/[?%]/.test(m[1]) && !/\b(sao|the nao|bao nhieu|gi|nao|ai|may|chua|khong|ko|roi|duoc|doanh|ban|target|thang|tuan|hom qua|phan hoi|giai trinh|tra loi|giai thich|nghe|ro|loi|nhac|giao|phat|ghi)\b/.test(norm(m[1]))) return { k: 'tag', to: C.ng.slice(), nd: m[1].trim().replace(/(\s+(?:giúp|dùm|giùm|hộ)\s+anh|\s+(?:nha|nhé|đi))*(\s+em)?$/iu, ''), chac: 1 }; }
  if (o && (o.k === 'loc' || o.cd === 'realtime') && !o.doi && /\bhom nay\b/.test(s) && /\bhom qua\b/.test(s) && !/\b(ai|ban nao)\b|%/.test(s)) return { k: 'xem', cd: 'sosanh', a: '', d: E.now.date, d2: homQua(E.now.date) };
  return null;
}
/** Đọc bằng từ khoá, có nhận tên môn thi đua. E = {staff, tagged, now, ctx, gt, mons}. Kèm phat: 1 (trễ thì ghi lỗi), bao: 1 (xong báo lại), nghi: 1 (nên để AI đọc) */
export function hieuCau(t0, E) {
  const D = E.now ? tachDuoi(t0) : { t: t0, phat: 0, bao: 0 }, t = D.t || t0; if (D.phat && !D.t) return { k: 'phat', chac: 1 };
  let o = hieuDon(t, E); const N = phaiNghi(t, o, E);
  if (N) { const c = { k: 'chuoi', tl: 1, ds: canSo(N.s, N.ten, E.now) }; if (quenHet(t, E.tagged, E.staff, 1)) c.chac = 1; else c.nghi = 1; return c; }
  const M = nhieuViec(t, o, E); if (M) o = M.ds ? Object.assign({ k: 'chuoi', ds: M.ds }, M.xem ? { chac: 1 } : { nghi: 1 }) : o ? Object.assign({}, o, { nghi: 1 }) : o;
  else if (o && E.ctx && E.ctx.tl && XEM.indexOf(o.k) >= 0 && /^(the |vay |a |u )*(con|the|vay)\b/.test(norm(t)) && t.split(/\s+/).length <= 6) o = Object.assign({}, o, { nghi: 1 });   // hỏi tiếp câu vừa trả lời bằng lời
  if (o && (D.phat || D.bao)) o = Object.assign({}, o, D.phat ? { phat: 1 } : {}, D.bao ? { bao: 1 } : {}); return o;
}
/** o = từ khoá hiểu, a = AI hiểu → việc sẽ làm */
export function gop(o, a, r) {
  if (!o || o.k === 'hoilai') return a || o; if (!a || a.k === 'hoilai') return a && r && (XEM.indexOf(o.k) >= 0 || o.k === 'chuoi') && ['xem', 'loc', 'mon', 'ngoai', 'mo', 'hoi'].indexOf(r.viec) < 0 ? a : o;   // AI thấy là lệnh nhưng thiếu ý: đừng đem số liệu ra trả lời
  if (o.k === 'chuoi') { if (o.tl && a.k === 'ngoai') return o; if (o.tl && XEM.indexOf(a.k) >= 0 && !a.doi) return Object.assign({}, o, { ds: [a].concat(o.ds.filter(x => JSON.stringify(x) !== JSON.stringify(a))).slice(0, 4) }); return a; }
  if (a.k === 'chuoi') return a;
  if (o.k === a.k && (o.k !== 'xem' || o.cd === a.cd) && !!o.doi === !!a.doi && !o.nghi) return o;   // cùng 1 việc: từ khoá tách ngày, % kỹ hơn
  return a;
}
/** Hỏi AI rồi gộp với từ khoá → {o, ai: 1 nếu AI đọc được}. AI vừa hỏng thì 10 phút sau mới hỏi lại (khi từ khoá đã có ý) */
export async function docCau(X, cau, o, ctx, gt, cho) {
  const du = o && o.k !== 'hoilai'; if (du && await X.tamGet('aihong')) return { o };
  if (X.cauTen && X.tagged.length && !cho && !/\(Bot hỏi lại/.test(cau)) cau = X.cauTen;   // AI thấy tên người được tag ở đúng chỗ
  const D = tachDuoi(cau), co = D.t && (D.phat || D.bao) ? D : { t: cau, phat: 0, bao: 0 }, A = await hieuAi(X, co.t, ctx, gt, cho, du ? 9000 : 16000); if (A.loi) { await X.tamSet('aihong', 1, 600); return { o, loi: 1 }; }
  let k = cho ? A.o || o : gop(o, A.o, A.r); if (k && (co.phat || co.bao)) { const g = k.k === 'chuoi' ? k.ds.slice().reverse().find(x => ['doi', 'lenh', 'nhac', 'tag', 'gui'].indexOf(x.k) >= 0 || x.doi) : k; if (g) { if (co.phat) g.phat = 1; if (co.bao) g.bao = 1; } }
  return { o: k, ai: 1, r: A.r };
}
