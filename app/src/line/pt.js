// Bot LINE · câu hỏi phân tích số liệu (4.75.0): ngành hàng, còn thiếu bao nhiêu, dự kiến tối nay, môn cần đẩy, so 2 ngày, so 2 bạn, cộng nhiều ngày. Số lấy từ app, không gọi AI.
// hieuSo() = từ khoá → {k:'xem', cd, …}; PT[cd](X, o) = nội dung thẻ, gộp vào XEM (xem.js).
import { addDays_, isoDow_ } from '../gas/core.js';
import { maMap } from '../dash.js';
import { rosterDay, caNow } from '../roster.js';
import { ngayLK } from '../camket.js';
import { fold, dm, findDay } from './core.js';
import { clsP, moodP } from './the.js';

const r0 = v => Math.round(+v || 0).toLocaleString('de-DE'), so1 = v => (Math.round(+v * 10) / 10).toLocaleString('de-DE'), pc = (a, b) => !(b > 0) ? null : a >= b ? Math.round(a / b * 100) : Math.floor(a / b * 100 + 1e-9);
const dmy = s => { const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s || ''); return m ? m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0') : ''; };
/** " (gốc 40)" khi target ngày đã cộng phần dồn */
export const gocTxt = z => z && Math.round(z.tg) > Math.round(z.goc) ? ' (gốc ' + r0(z.goc) + ')' : '';
const MO = 450, DONG = 1320, phut = g => { const m = /^(\d{1,2}):(\d{2})/.exec(g || ''); return m ? +m[1] * 60 + +m[2] : null; };   // giờ bán 07:30–22:00 (giống Event)
export const PTCD = ['tdst', 'nganh', 'conthieu', 'toinay', 'monday', 'sosanh', 'soban', 'nhieungay', 'dien'];

/** Số Realtime cũ từ 90 phút trong giờ bán → câu nhắc up ảnh mới */
export function cuGio(gio, now) {
  const g = phut(gio); if (g == null || now.min < MO || now.min > 1350) return ''; const p = now.min - g; if (p < 90) return '';
  return 'Số cũ ' + Math.floor(p / 60) + ' giờ' + (p % 60 ? ' ' + p % 60 + ' phút' : '') + ', cần up ảnh Realtime mới.';
}

/* ---------- hiểu câu ---------- */
/** s = câu không dấu, N = timTen(), P = lọc top / thấp nhất → kết quả hoặc null */
export function hieuSo(s, N, P, now) {
  if (!now || /\b(loi|vi pham|tre|tien|quy|cong no|don|khach|bao gia|lich|to roi|share|ve sinh|kiem ke|tin nhan|nhan tin|event|pg|camket|cam ket|viec|leader)\b/.test(s) && !/tra cham/.test(s)) return null;
  s = s.replace(/\b(doanh|chi|con) so\b|\bso (lieu|ban|luong|tien)\b(?! nao)/g, 'doanh');   // "doanh số" không phải "so sánh"
  const co = N.ten.length, t = now.date, ten = co ? { ten: N.ten } : {}, x = (cd, o) => Object.assign({ k: 'xem', cd, a: '' }, ten, o); let m;
  if (co >= 2 && /\b(so|vs|hon)\b/.test(s)) return x('soban');
  if (!co && /\bthi dua\b/.test(s) && /\bsieu thi\b|\bst\b|\btoan shop\b/.test(s) && !/\b(nhan vien|nv|tung ban|cac ban|\d+ ?%)\b/.test(s) && !P) return x('tdst');
  if (!co && /\bmon( thi dua)?( nao)?( dang)? (duoi|tren|tu) \d+/.test(s) && !/\b(ai|ban nao|ban|dua)\b/.test(s)) return x('tdst');   // "môn nào dưới 80%"
  if (!co && !P && /\bthi dua\b/.test(s) && !s.replace(/\b(thi dua|luy ke|sao|roi|thang nay|thang|hom nay|the nao|toi dau|bang|ket qua|tinh hinh|cac mon|xem|cua|gui|cho|anh|minh|hien tai|den|nay|so|lieu|chung|tong|tong quan|vay|chua|dat|duoc|may mon|bao nhieu mon|mon|bao nhieu|bn|z|v|ha|ta)\b/g, '').trim()) return x('tdst');   // nói trống "thi đua" = thi đua của siêu thị
  const homTruoc = /so (sanh )?(voi |vs )?.*tuan/.test(s);
  if (!homTruoc && (/\b(so sanh|so voi|so)\b.*\bhom (qua|kia)\b/.test(s) || /\bso\b/.test(s) && (s.match(/\d{1,2}\/\d{1,2}/g) || []).length || /\bhom nay (co )?(hon|bang) hom qua\b/.test(s))) {
    const D = []; s.replace(/hom nay|bua nay|hom qua|hom kia|\d{1,2}\/\d{1,2}(\/\d{4})?/g, w => { const d = /nay/.test(w) ? t : w === 'hom qua' ? addDays_(t, -1) : w === 'hom kia' ? addDays_(t, -2) : (findDay(w, t) || {}).date; if (d && d <= t && D.indexOf(d) < 0) D.push(d); return w; });
    if (D.length === 1 && D[0] !== t) D.unshift(t); if (D.length >= 2) { const [a, b] = D.slice(0, 2).sort().reverse(); return x('sosanh', { d: a, d2: b }); }
  }
  if (!co && /\bnganh\b|\b(gia dung|phu kien|apple|iphone|dien lanh|vien thong)\b/.test(s) && !/thi dua/.test(s)) { const f = findDay(s, t); return x('nganh', { a: s, d: /hom qua/.test(s) ? addDays_(t, -1) : f && f.date < t ? f.date : /thang|luy ke/.test(s) || /yeu|kem|thap|manh|tot/.test(s) && !/hom nay|bua nay/.test(s) ? 'thang' : t }); }
  if (/\b(mon|hang) (nao|gi)\b.*\b(can|day|yeu|kem|thap|gan|thieu|liet)\b|\b(can|nen|phai) day\b|\bday (mon|hang) (nao|gi)|\b(yeu|kem|liet|thieu) (nhung |cac )?mon\b|\bmon (yeu|liet|can day)\b/.test(s)) return x('monday');
  // cộng nhiều ngày: "tuần này ai bán nhiều nhất", "3 ngày qua ai thấp nhất", "từ 21/12 đến 24/12 ai bán nhiều nhất"
  let tuan = true; if (/\b(nghi|off|truc|lam|ca|phat|thi dua|chuyen can|tuong tac|im lang|nap|nam)\b/.test(s) && !/\bban (duoc|nhieu|it|bao)|doanh/.test(s)) tuan = false;
  let tu = '', den = t, nhan = '';
  if ((m = /\b(\d{1,2}) (ngay|hom) (qua|gan day|gan nhat|vua (?:roi|qua)|truoc)\b/.exec(s)) && +m[1] > 1) { den = addDays_(t, -1); tu = addDays_(t, -Math.min(31, +m[1])); nhan = Math.min(31, +m[1]) + ' NGÀY QUA'; }
  else if (/\btuan (nay|truoc|qua|roi)\b/.test(s) && !/so (sanh|voi)|tang|giam/.test(s) && (P && (P.op === 'top' || P.op === 'bot') || /\b(ai|tung ban)\b/.test(s) || co)) { const t2 = addDays_(t, 1 - isoDow_(t)); if (/tuan nay/.test(s)) { tu = t2; nhan = 'TUẦN NÀY'; } else { tu = addDays_(t2, -7); den = addDays_(t2, -1); nhan = 'TUẦN TRƯỚC'; } }
  else if ((m = /\btu (?:ngay )?(\d{1,2})(\/\d{1,2})? (?:den|toi) (?:ngay )?(\d{1,2})(\/\d{1,2})?(?! ?(%|h|gio))/.exec(s)) && (m[2] || m[4])) { const a = findDay(m[1] + (m[2] || m[4]), t), b = findDay(m[3] + (m[4] || m[2]), t); if (a && b && a.date < b.date && a.date <= t) { tu = a.date; den = b.date > t ? t : b.date; nhan = dm(tu) + '–' + dm(den); } }
  if (tuan && tu && !(P && (P.op === '<' || P.op === '>'))) return x('nhieungay', { tu, den, nhan, op: P ? P.op : 'het', so: P ? P.so : 0 });
  if (P) return null;
  if (/\b(toi nay|hom nay|cuoi ngay|het ngay|toi dong cua)\b.*\b(du kien|uoc|kha nang|co the)\b|\b(du kien|uoc|kha nang)\b.*\b(toi nay|hom nay|cuoi ngay|het ngay)\b|\btoi nay\b.*\b(ban|dat|duoc|doanh)\b/.test(s) && !co && !/\bai\b/.test(s)) return x('toinay');
  if (/\bthieu (bao nhieu|may|nhieu|gi)\b|\bcon thieu\b|\b(can|phai) (ban |dat |them |ban them |dat them )?(bao nhieu|may (tr|trieu))\b|\b(can|phai) ban\b.*\b(bao nhieu|moi ngay|moi gio)\b|\bmoi ngay (can|phai)\b|\bbao nhieu nua\b|\bcon (bao nhieu|may) (nua|trieu|tr)\b|\bcan ban them\b/.test(s) && !/\b(mon|nguoi|ban nao|anh|bai|tuyen|to)\b/.test(s)) return x('conthieu', { ky: /thang|moi ngay|luy ke/.test(s) ? 'thang' : 'nay' });
  return null;
}

/* ---------- số liệu ---------- */
/** Target tháng dùng cho số TRONG NGÀY day: {st, nv (mỗi bạn), tong (số ngày của tháng), tay}. Tháng đó chưa có ảnh lũy kế thì lấy target ST nhập tay (L.tgTay, 4.121.0). Giống tgTayCua trong dash.html */
export function tgThang(L, day) {
  const T = L.tgTay, th = day.slice(0, 7), n = new Date(Date.UTC(+th.slice(0, 4), +th.slice(5, 7), 0)).getUTCDate();
  const so = T && +(T.so || (T.rieng && L.targetThang) || 0);
  // nv = phần chia đều cho bạn để trống; cua(mã, v) = target tháng của 1 bạn (đặt riêng thì lấy số riêng)
  const ra = o => Object.assign(o, { cua: (m, v) => { const r = o.tay && T.rieng && m in T.rieng ? T.rieng[m] : v && v.targetDT; return r != null ? +r : o.nv; } });
  if (so > 0 && T.thang === th && ngayLK(L).slice(0, 7) !== th) return ra({ st: so, nv: T.nv != null ? +T.nv : so / (+L.soNV || 8), tong: n, tay: true });
  return ra({ st: L.targetThang ? +L.targetThang : null, nv: L.targetMoiNV != null ? +L.targetMoiNV : null, tong: +(L.quyThoiGian || {}).tong || n, tay: false });
}
/** Target NGÀY dồn phần còn thiếu (4.136.0): (target tháng − đã bán đến hết hôm trước) ÷ số ngày còn lại tính cả ngày đó, không thấp hơn mức gốc = target tháng ÷ số ngày.
 *  Trả {st: {tg, goc}, nv(mã, v): {tg, goc}}; không có target thì null. Giống donTg trong dash.html, sửa thì sửa cả hai. */
export async function tgDon(env, L, B, day) {
  const G = tgThang(L, day), th = day.slice(0, 7), dL = ngayLK(L), W = {}, C = B && B.cuoiNgay;
  ((await env.DB.prepare('SELECT k,v FROM kv WHERE k>=? AND k<=?').bind('wk:' + th + '-01', 'wk:' + th + '-31').all()).results || []).forEach(r => { try { const w = JSON.parse(r.v); if (w.st != null) W[r.k.slice(3)] = { st: +w.st, nv: Object.fromEntries(Object.keys(w.nv || {}).map(m => [m, +w.nv[m].dt || 0])) }; } catch (e) {} });
  if (C && C.tongDT != null && dmy(C.ngay) && !W[dmy(C.ngay)]) W[dmy(C.ngay)] = { st: +C.tongDT, nv: Object.fromEntries((C.nv || []).map(x => [String(x.ma), +x.dt || 0])) };
  const uL = (/^\d{1,2}\/\d{1,2}\/\d{4}/.exec(String(L.capNhat || '')) || [''])[0], ngayVN = s => new Date(Date.parse(s) + 252e5).toISOString().slice(0, 10);
  // số của 1 bạn up khác ngày với ảnh siêu thị thì đến hết hôm trước ngày up
  const denNV = v => { const u = v && v.capNhat && !isNaN(Date.parse(v.capNhat)) ? ngayVN(v.capNhat) : ''; return !u || u === dmy(uL) ? dL : addDays_(u, -1); };
  const don = (T, lay, lk, den) => {
    if (!(T > 0)) return null; const goc = T / G.tong, ra = tg => ({ tg: Math.max(goc, tg), goc }); if (!G.tay && dL.slice(0, 7) !== th) return ra(goc);
    const cong = (a, b) => Object.keys(W).reduce((s, d) => d > a && d < b ? s + lay(W[d]) : s, 0); let ban;
    if (lk != null && den.slice(0, 7) === th) {
      if (den < day) ban = lk + cong(den, day); else { ban = lk; for (let d = day; d <= den; d = addDays_(d, 1)) { if (!W[d]) return ra(goc); ban -= lay(W[d]); } }
    } else ban = cong(th, day);
    return ra((T - ban) / Math.max(1, G.tong - +day.slice(8) + 1));
  };
  return { G, st: don(G.st, w => w.st, L.dtqdLuyKe, dL), nv: (m, v) => don(G.cua(m, v), w => w.nv[m] || 0, v && v.dt != null ? +v.dt : null, denNV(v)) };
}
const docs = async (env, P) => { const o = {}; ((await env.DB.prepare('SELECT path,d FROM dash_doc WHERE del=0 AND (path IN (' + P.map(() => '?').join(',') + ") OR (path>='nhanVien/' AND path<'nhanVien0'))").bind(...P).all()).results || []).forEach(r => { try { o[r.path] = JSON.parse(r.d); } catch (e) {} }); return o; };
const pic = (X, n) => ({ n, pic: X.pic[n] || '' });
async function nen(X, them) {
  const D = await docs(X.env, ['meta/luyKeST', 'meta/baoCaoNgay'].concat(them || [])), L = D['meta/luyKeST'] || {}, M = await maMap(X.env, X.H.staffNames, X.H.kvGet), N = {}, an = {};
  Object.keys(D).filter(p => p.startsWith('nhanVien/')).forEach(p => { const v = D[p], m = p.slice(9); if (v.hien === false) an[m] = 1; else N[m] = v; });
  const t = X.now.date, tong = +(L.quyThoiGian || {}).tong || new Date(Date.UTC(+t.slice(0, 4), +t.slice(5, 7), 0)).getUTCDate(), ngay = +(L.quyThoiGian || {}).ngay || 0;
  return { D, L, B: D['meta/baoCaoNgay'] || {}, M, N, an: m => an[m] || !N[m] && Object.keys(N).length > 0,   // không phải nhân viên đang hiện trong Số liệu (quản lý, trưởng ca, đã ẩn)
    tong, ngay, ten: (m, x) => M[m] || String((x || N[m] || {}).ten || m).trim().split(/\s+/).pop(), tg: m => !N[m] ? null : N[m].targetDT != null ? +N[m].targetDT : L.targetMoiNV != null ? +L.targetMoiNV : null };
}
/** Số 1 ngày: {st, nv: {mã: dt}, ng: {ngành: {dt, sl, tb}}, gio, xong} hoặc null */
async function ngaySo(X, E, d) {
  const C = E.B.cuoiNgay, R = E.B.realtime, A = C && dmy(C.ngay) === d && C.tongDT != null ? C : d === X.now.date && R && dmy(R.ngay) === d && R.tongDT != null ? R : null;
  if (A) return { st: +A.tongDT, nv: Object.fromEntries((A.nv || []).map(x => [String(x.ma), +x.dt || 0])), ng: Object.fromEntries((A.nganh || []).map(x => [x.ten, { dt: +x.dt || 0, sl: x.sl, tb: x.tb3t }])), gio: A.gio || '', xong: A === C };
  const W = d < X.now.date ? await X.H.kvGet(X.env, 'wk:' + d) : null; if (!W || W.st == null) return null;
  return { st: +W.st, nv: Object.fromEntries(Object.keys(W.nv || {}).map(m => [m, +W.nv[m].dt || 0])), ng: Object.fromEntries(Object.keys(W.nganh || {}).map(k => [k, { dt: +W.nganh[k].dt || 0, sl: W.nganh[k].sl }])), gio: '', xong: true };
}
const CHUANAY = { t: 'Hôm nay chưa có số. Up ảnh Realtime ở Số liệu trong app rồi hỏi lại.' };
const nhanNgay = (X, d) => d === X.now.date ? 'hôm nay' : d === addDays_(X.now.date, -1) ? 'hôm qua' : dm(d), gioTxt = (X, S) => S.xong ? 'Số cuối ngày' : 'Số lúc ' + (S.gio || '?'), canh = (X, S) => S.xong ? '' : cuGio(S.gio, X.now);
/** Tên ngành khách hỏi có trong câu không: "gia dụng", "tủ lạnh" */
const trungNganh = (ten, s) => { const c = ' ' + s.replace(/[^a-z0-9]+/g, ' ') + ' '; return fold(ten).split(/[,&\-]/).map(p => p.replace(/[^a-z0-9]+/g, ' ').trim()).some(p => p.length > 2 && c.indexOf(' ' + p + ' ') >= 0); };

export const PT = {
  async nganh(X, o) {
    const E = await nen(X), d = o.d || X.now.date, a = o.a || ''; let R, sub, note = '', t, dvi;
    if (d === 'thang') {
      const L = E.L.nganhHang || []; if (!L.length) return { t: 'Tháng này chưa có số ngành hàng. Up ảnh lũy kế ngành hàng ở Số liệu trong app.' }; const he = E.ngay ? E.tong / E.ngay : 1;
      R = L.map(x => ({ n: x[0], dt: +x[2] || 0, sl: x[1], p: pc((+x[2] || 0) * he, +x[4]) })); t = 'NGÀNH HÀNG · THÁNG NÀY'; sub = 'Số đến hết ' + (E.L.denHetNgay || 'hôm qua'); dvi = '% = dự kiến tháng so với trung bình 3 tháng';
    } else {
      const S = await ngaySo(X, E, d); if (!S || !Object.keys(S.ng).length) return d === X.now.date ? CHUANAY : { t: 'Ngày ' + dm(d) + ' không có số ngành hàng trong app.' };
      R = Object.keys(S.ng).map(k => ({ n: k, dt: S.ng[k].dt, sl: S.ng[k].sl })); const tg = R.reduce((s, x) => s + x.dt, 0); R.forEach(x => { x.tt = tg ? x.dt / tg * 100 : 0; }); t = 'NGÀNH HÀNG · ' + nhanNgay(X, d).toUpperCase(); sub = gioTxt(X, S); note = canh(X, S); dvi = '% = tỷ trọng trong doanh thu';
    }
    R = R.filter(x => !/chua phan loai/.test(fold(x.n)) || x.dt); const hit = R.filter(x => trungNganh(x.n, a)), yeu = /yeu|kem|thap/.test(a);
    if (hit.length) R = hit; else if (d === 'thang' && yeu) R = R.filter(x => x.p != null && x.p < 100).sort((x, y) => x.p - y.p); else R.sort((x, y) => yeu ? x.dt - y.dt : y.dt - x.dt);
    const tong = R.reduce((s, x) => s + x.dt, 0), kem = R.filter(x => x.p != null && x.p < 100).length;
    return { the: { t, big: hit.length === 1 ? r0(hit[0].dt) + ' tr' : d === 'thang' && yeu ? kem + ' ngành yếu' : r0(tong) + ' tr', sub: (hit.length === 1 ? hit[0].n + ' · ' : '') + sub, canh: note, note: dvi, rows: R.map(x => ({ n: x.n, v: x.tt != null ? Math.round(x.tt) + '%' : x.p == null ? '–' : x.p + '%', c: x.tt != null ? x.dt ? 'n' : 'm' : clsP(x.p), p: x.tt != null ? x.tt : x.p, s: r0(x.dt) + ' tr' + (x.sl != null ? ' · SL ' + r0(x.sl) : '') })), dv: 'ngành', trong: 'Mọi ngành đều kịp mức trung bình 3 tháng.' }, ai: [] };
  },
  async conthieu(X, o) {
    const E = await nen(X), t = X.now.date, S = await ngaySo(X, E, t), thang = o.ky === 'thang', con = E.L.ngayConLai != null ? +E.L.ngayConLai : E.tong - E.ngay, ds = [], ros = thang ? {} : await rosterDay(X.env, t);
    // hôm nay: bạn OFF không tính là thiếu, bạn chưa tới giờ vào ca ghi riêng (giống thẻ doanh số hôm nay)
    const cua = (m, dt) => { const w = ros[E.M[m]], c = w && w.c === 'W' ? caNow(w.ranges, X.now.min) : null; return w && w.c !== 'W' ? dt ? {} : { nghi: 1 } : c && c.in === 0 && /^vào ca/.test(c.t) && X.now.min < Math.min(...w.ranges.map(v => v[0])) ? { chua: c.t } : {}; };
    const Z = await tgDon(X.env, E.L, E.B, t), G = Z.G, m1 = (dt, lk, tg, n, z) => ({ dt, goc: z ? z.goc : tg / n, tgN: !thang && z ? z.tg : tg / n, nay: S ? Math.max(0, (z ? z.tg : tg / n) - dt) : null, thang: lk == null ? null : tg - lk, moi: lk == null || !(con > 0) ? null : Math.max(0, tg - lk) / con });
    Object.keys(E.N).forEach(m => { const v = E.N[m], tay = !thang && G.tay, tg = tay ? G.cua(m, v) : E.tg(m); if (!tg || o.ten && o.ten.indexOf(E.M[m]) < 0) return; ds.push(Object.assign({ n: E.ten(m), app: E.M[m] || '' }, cua(m, S ? S.nv[m] || 0 : 0), m1(S ? S.nv[m] || 0 : 0, !tay && v.dt != null ? +v.dt : null, tg, tay ? G.tong : E.tong, Z.nv(m, v)))); });
    const den = 'Lũy kế đến hết ' + (E.L.denHetNgay || 'hôm qua') + ', còn ' + con + ' ngày', cu = S ? canh(X, S) : 'Hôm nay chưa có ảnh Realtime.';
    if (!thang && !S) return CHUANAY; const O = (r, dd) => [[r.nay == null ? '–' : r.nay ? r0(r.nay) + ' tr' : 'Đủ', 'Hôm nay còn thiếu', r.nay == null ? 'm' : r.nay ? 'd' : 'x'], [r.thang == null ? '–' : r.thang > 0 ? r0(r.thang) + ' tr' : 'Vượt ' + r0(-r.thang) + ' tr', r.thang > 0 ? 'Tháng còn thiếu' : 'Target tháng', r.thang == null ? 'm' : r.thang > 0 ? 'd' : 'x'], thang ? [r.moi == null ? '–' : r.moi ? so1(r.moi) + ' tr' : 'Đã đủ', 'Cần mỗi ngày', r.moi == null ? 'm' : r.moi > r.goc * 1.2 ? 'd' : r.moi ? 'v' : 'x'] : [so1(r.tgN) + ' tr', 'Target hôm nay', r.tgN > r.goc * 1.2 ? 'd' : r.tgN > r.goc + 0.05 ? 'v' : 'n'], [so1(r.goc) + ' tr', 'Mức gốc mỗi ngày', 'n']];
    if (o.ten && o.ten.length) {
      if (!ds.length) return { t: o.ten.join(', ') + ' chưa có target trong Số liệu.' };
      if (ds.length === 1 && !thang && ds[0].nghi) return { t: ds[0].n + ' hôm nay nghỉ, không tính target ngày. Hỏi "' + ds[0].n + ' cần bán bao nhiêu mỗi ngày" để xem cả tháng.' };
      if (ds.length === 1) { const r = ds[0], v = thang ? r.moi : r.nay; return { the: { t: 'CÒN THIẾU · ' + r.n.toUpperCase(), big: v == null ? '–' : v ? so1(v) + ' tr' + (thang ? '/ngày' : '') : 'Đã đủ', sub: thang ? den : r0(r.dt) + ' / ' + r0(r.tgN) + ' tr hôm nay · ' + gioTxt(X, S), xanh: v === 0, canh: thang ? '' : cu, o: O(r), note: thang ? '' : den + '.' }, ai: r.app ? [r.app] : [], cau: v ? (thang ? 'Mỗi ngày cần bán ' + so1(v) + ' tr để đủ target tháng.' : 'Hôm nay còn thiếu ' + r0(v) + ' tr.') : 'Đủ target rồi, giữ nhịp nhé.', nd: 'số còn thiếu' + (thang ? ' tháng này' : ' hôm nay') }; }
    }
    const st = !thang && G.tay ? m1(S.st, null, G.st, G.tong, Z.st) : E.L.targetThang ? m1(S ? S.st : 0, E.L.dtqdLuyKe, +E.L.targetThang, E.tong, Z.st) : null, k = thang ? 'moi' : 'nay', L = ds.filter(x => x[k] && !x.nghi && !x.chua).sort((a, b) => b[k] - a[k]), du = ds.filter(x => x[k] === 0).length, cho = ds.filter(x => x.chua), big = st && !o.ten ? st[k] : null;
    return { the: { t: 'CÒN THIẾU · ' + (thang ? 'THÁNG NÀY' : 'HÔM NAY'), big: big == null ? L.length + ' bạn' : big ? r0(big) + ' tr' + (thang ? '/ngày' : '') : thang ? 'Đã về đích' : 'Đủ target', sub: thang ? den : (st ? r0(S.st) + ' / ' + r0(st.tgN) + ' tr · ' : '') + gioTxt(X, S), xanh: big === 0, canh: thang ? '' : cu, o: st && !o.ten ? O(st) : null, note: [L.length && du ? du + ' bạn đã đủ target.' : '', cho.length ? 'Chưa vào ca: ' + cho.map(x => x.n).join(', ') + '.' : ''].filter(Boolean).join(' '),
      rows: L.map(x => Object.assign(pic(X, x.app || x.n), { v: thang ? so1(x.moi) + ' tr/ngày' : 'thiếu ' + r0(x.nay), c: thang ? x.moi > x.tgN * 1.2 ? 'd' : 'v' : clsP(pc(x.dt, x.tgN)), s: thang ? 'thiếu ' + r0(x.thang) + ' tr' : r0(x.dt) + '/' + r0(x.tgN) + ' tr' })), trong: 'Tất cả đã đủ target.' },
      ai: L.map(x => x.app).filter(Boolean), cau: thang ? 'Số cần bán mỗi ngày để đủ target tháng ở thẻ trên.' : 'Số còn thiếu hôm nay ở thẻ trên, cố lên nhé.', nd: 'số còn thiếu' + (thang ? ' tháng này' : ' hôm nay'), loi: Object.fromEntries(L.filter(x => x.app).map(x => [x.app, thang ? 'cần ' + so1(x.moi) + ' tr/ngày' : 'thiếu ' + r0(x.nay) + ' tr'])) };
  },
  async toinay(X) {
    const E = await nen(X), S = await ngaySo(X, E, X.now.date); if (!S) return CHUANAY; const Z = (await tgDon(X.env, E.L, E.B, X.now.date)).st, tg = Z ? Z.tg : null, qua = S.xong ? DONG - MO : Math.min(DONG - MO, Math.max(0, (phut(S.gio) || 0) - MO)), con = DONG - MO - qua;
    if (qua < 60) return { t: 'Ảnh Realtime lúc ' + (S.gio || '?') + ' còn sớm quá, chưa ước được. Sau 08:30 up ảnh mới rồi hỏi lại.' };
    const dk = S.st / qua * (DONG - MO), p = pc(dk, tg), thieu = tg ? Math.max(0, tg - S.st) : 0;
    return { the: { t: 'DỰ KIẾN TỐI NAY', big: r0(dk) + ' tr', sub: (S.xong ? 'Đã chốt cuối ngày' : 'Theo tốc độ bán đến ' + S.gio) + (p == null ? '' : '\nĐạt ' + p + '% target ngày'), mood: moodP(p), canh: canh(X, S), o: [[r0(S.st) + ' tr', S.xong ? 'Đã bán' : 'Đã bán lúc ' + S.gio, 'n'], [tg ? r0(tg) + ' tr' : '–', 'Target ngày' + gocTxt(Z), 'n'], [thieu ? r0(thieu) + ' tr' : 'Đủ', 'Còn thiếu', thieu ? 'd' : 'x'], [thieu && con ? so1(thieu / (con / 60)) + ' tr' : '–', 'Cần mỗi giờ tới 22h', thieu && con ? 'v' : 'm']], note: S.xong ? '' : 'Ước chia đều theo giờ mở cửa 7h30–22h. Tối thường đông hơn nên số thật có thể khác.' }, ai: [] };
  },
  /** Thi đua lũy kế của siêu thị: mọi môn, theo % dự kiến tháng */
  async tdst(X) {
    const E = await nen(X, ['meta/thiDuaLuyKe']), T = ((E.D['meta/thiDuaLuyKe'] || {}).rows || []).filter(x => x && x[0]); if (!T.length) return { t: 'Tháng này chưa có số thi đua siêu thị. Up ảnh thi đua lũy kế ở Số liệu trong app.' };
    const R = T.map(x => ({ n: x[0], dv: String(x[1]).toUpperCase() === 'SL' ? '' : ' tr', lk: +x[3] || 0, tg: +x[4] || 0, p: x[6] == null ? null : Math.floor(+x[6]) })).map(x => Object.assign(x, { ve: x.tg > 0 && x.lk >= x.tg })).sort((a, b) => (b.p == null ? -1 : b.p) - (a.p == null ? -1 : a.p)), d = f => R.filter(f).length, dat = d(x => x.p >= 100), gan = d(x => x.p >= 80 && x.p < 100), bd = R.length - dat - gan;
    return { the: { t: 'THI ĐUA SIÊU THỊ · LŨY KẾ', big: dat + '/' + R.length + ' môn đạt', sub: 'Dự kiến tháng, số đến ' + (E.L.denHetNgay || '?'), mood: dat * 2 >= R.length ? 'tim' : dat * 3 >= R.length ? 'lo' : 'gian', o: [[gan + ' môn', 'Gần đạt (80–99%)', gan ? 'v' : 'm'], [bd + ' môn', 'Dưới 80%', bd ? 'd' : 'x']], max: 30, dv: 'môn', rows: R.map(x => ({ n: x.n, tron: false, v: x.p == null ? '–' : x.p + '%', c: clsP(x.p), p: x.ve ? null : x.p, s: so1(x.lk) + (x.tg ? '/' + so1(x.tg) : '') + x.dv + (x.ve ? ' · đã về số' : '') })) }, ai: [] };
  },
  async monday(X, o) {
    const E = await nen(X, ['meta/chiTietNV']), C = E.D['meta/chiTietNV']; if (!C || !(C.mons || []).length) return { t: 'Chưa có bảng thi đua từng nhân viên trong Số liệu.' };
    const den = 'Dự kiến tháng, số đến ' + (C.denHetNgay || '?'), dv = m => String(m.loai).toUpperCase() === 'SL' ? '' : ' tr', con = E.L.ngayConLai > 0 ? +E.L.ngayConLai : 0, vs = m => m.vs != null ? !!m.vs : m.tg > 0 && m.lk >= m.tg;
    if (o.ten && o.ten.length) {
      const v = (C.nv || []).find(x => E.M[String(x.ma)] === o.ten[0]); if (!v) return { t: o.ten[0] + ' chưa có số thi đua trong Số liệu.' };
      const R = C.mons.map((m, i) => ({ m, p: Math.floor(+(v.dk || [])[i] || 0), b: +(v.kq || [])[i] || 0, tg: (v.tgm || [])[i] })).filter(x => !vs(x.m) && x.p < 100).sort((a, b) => a.p - b.p), liet = R.filter(x => !x.p).length;
      return { the: { t: 'MÔN YẾU · ' + o.ten[0].toUpperCase(), big: R.length + ' môn', sub: den + '\nĐạt ' + v.monDat + '/' + C.mons.length + ' môn' + (liet ? ' · ' + liet + ' môn còn 0%' : ''), xanh: !R.length, mood: !R.length ? 'tim' : liet > 3 ? 'gian' : 'lo', rows: R.map(x => ({ n: x.m.ten, v: x.p + '%', c: clsP(x.p), p: x.p, s: so1(x.b) + (x.tg ? '/' + so1(x.tg) : '') + dv(x.m) })), dv: 'môn', trong: 'Môn nào siêu thị còn phải bán bạn cũng đạt.', note: 'Chỉ tính môn siêu thị chưa về số.' }, ai: [o.ten[0]], cau: 'Mấy môn cần kéo lên ở thẻ trên nhé.', nd: 'các môn còn yếu' };
    }
    const T = C.mons.map((m, i) => ({ m, p: Math.floor(+m.dk || 0), thap: (C.nv || []).map(v => ({ n: E.M[String(v.ma)] || String(v.ten).split(/\s+/).pop(), p: +(v.dk || [])[i] || 0 })).sort((a, b) => a.p - b.p).slice(0, 3).map(x => x.n) })).filter(x => !vs(x.m) && x.p < 100), G = T.filter(x => x.p >= 70).sort((a, b) => b.p - a.p), K = T.filter(x => x.p < 70).sort((a, b) => b.p - a.p);
    const dong = x => { const th = Math.max(0, (+x.m.tg || 0) - (+x.m.lk || 0)); return { n: x.m.ten, v: x.p + '%', c: clsP(x.p), p: x.p, s: 'Thiếu ' + so1(th) + dv(x.m) + (con ? ', cần ' + so1(th / con) + dv(x.m) + '/ngày' : '') + '\nThấp nhất: ' + x.thap.join(', ') }; };
    return { the: { t: 'MÔN CẦN ĐẨY', big: G.length ? G.length + ' môn gần đạt' : 'Không có', sub: den, mood: G.length ? 'lo' : '', rows: G.concat(K.slice(0, Math.max(0, 8 - G.length))).map(dong), dv: 'môn', note: G.length ? 'Gần đạt (70–99%) xếp trước, dưới là môn còn xa.' : 'Không có môn nào ở mức 70–99%.', more: K.length + G.length > 8 ? 'còn ' + (K.length + G.length - Math.max(8, G.length)) + ' môn còn xa hơn' : '', trong: 'Mọi môn đã đạt.' }, ai: [] };
  },
  async sosanh(X, o) {
    const E = await nen(X), A = await ngaySo(X, E, o.d), B = await ngaySo(X, E, o.d2), na = nhanNgay(X, o.d), nb = nhanNgay(X, o.d2); if (!A) return o.d === X.now.date ? CHUANAY : { t: 'Ngày ' + dm(o.d) + ' không có số trong app.' }; if (!B) return { t: 'Ngày ' + dm(o.d2) + ' không có số trong app (app lưu từ 21/12).' };
    const ra = await rosterDay(X.env, o.d), rb = await rosterDay(X.env, o.d2), ng = (R, n) => R[n] && R[n].c !== 'W', c = v => v > 0 ? 'x' : v < 0 ? 'd' : 'm', dau = v => (v > 0 ? '+' : v < 0 ? '−' : '') + r0(Math.abs(v)), L = [...new Set(Object.keys(A.nv).concat(Object.keys(B.nv)))].filter(m => !E.an(m) && (!o.ten || o.ten.indexOf(E.M[m]) >= 0)).map(m => ({ n: E.ten(m), a: A.nv[m] || 0, b: B.nv[m] || 0 })).filter(x => x.a || x.b || o.ten).sort((x, y) => (x.a - x.b) - (y.a - y.b));
    const G = [...new Set(Object.keys(A.ng).concat(Object.keys(B.ng)))].map(k => ({ k, v: ((A.ng[k] || {}).dt || 0) - ((B.ng[k] || {}).dt || 0) })).filter(x => Math.round(x.v)).sort((x, y) => x.v - y.v), giam = G.filter(x => x.v < 0).slice(0, 3), tang = G.filter(x => x.v > 0).slice(-3).reverse(), one = o.ten && L.length === 1 ? L[0] : null, x = one || { a: A.st, b: B.st }, p = x.b ? Math.round((x.a - x.b) / x.b * 100) : null, dd = !A.xong;
    return { the: { t: (na + ' SO VỚI ' + nb).toUpperCase() + (one ? ' · ' + one.n.toUpperCase() : ''), big: p == null ? dau(x.a - x.b) + ' tr' : (p > 0 ? '+' : p < 0 ? '−' : '') + Math.abs(p) + '%', sub: na[0].toUpperCase() + na.slice(1) + ' ' + r0(x.a) + ' tr' + (dd ? ' (lúc ' + A.gio + ')' : '') + '\n' + nb[0].toUpperCase() + nb.slice(1) + ' ' + r0(x.b) + ' tr cả ngày', mood: dd ? '' : x.a >= x.b ? 'tim' : 'lo', canh: canh(X, A), note: [dd ? 'Hôm nay chưa hết ngày nên số còn thấp hơn là bình thường.' : '', o.ten || !tang.length ? '' : 'Ngành tăng: ' + tang.map(g => g.k + ' ' + dau(g.v)).join(' · '), o.ten || !giam.length ? '' : 'Ngành giảm: ' + giam.map(g => g.k + ' ' + dau(g.v)).join(' · ')].filter(Boolean).join('\n'), rows: one ? [] : L.map(y => Object.assign(pic(X, y.n), { v: dau(y.a - y.b) + ' tr', c: c(Math.round(y.a - y.b)), s: (!y.b && ng(rb, y.n) ? 'nghỉ' : r0(y.b)) + ' → ' + (!y.a && ng(ra, y.n) ? 'nghỉ' : r0(y.a) + ' tr') })), trong: one ? dd ? '' : 'Cả hai ngày đều là số cuối ngày.' : 'Hai ngày này chưa có số từng bạn.' }, ai: [] };
  },
  async soban(X, o) {
    const E = await nen(X, ['meta/chiTietNV']), S = await ngaySo(X, E, X.now.date), C = E.D['meta/chiTietNV'] || {}, Z = await tgDon(X.env, E.L, E.B, X.now.date), R = o.ten.slice(0, 5).map(n => { const m = Object.keys(E.N).find(k => E.M[k] === n), v = E.N[m]; if (!v || v.dt == null) return { n }; const tg = E.tg(m), dk = v.dtDuKien != null ? +v.dtDuKien : E.ngay ? v.dt * E.tong / E.ngay : +v.dt, c = (C.nv || []).find(y => String(y.ma) === m); return { n, dt: +v.dt, dk: pc(dk, tg), nay: S ? S.nv[m] || 0 : null, pn: S && tg ? pc(S.nv[m] || 0, (Z.nv(m, v) || {}).tg) : null, mon: c ? c.monDat : null }; });
    const thieu = R.filter(x => x.dt == null).map(x => x.n); if (thieu.length) return { t: thieu.join(', ') + ' chưa có số trong Số liệu.' };
    const hon = R.slice().sort((a, b) => (b.dk == null ? -1 : b.dk) - (a.dk == null ? -1 : a.dk)), hoa = hon[0].dk === hon[1].dk, K = [['dk', 'dự kiến tháng', v => v + '%'], ['dt', 'đã bán tháng', v => r0(v) + ' tr'], ['nay', 'hôm nay', v => r0(v) + ' tr'], ['mon', 'môn đạt', v => v + '/' + (C.mons || []).length]], the = { t: 'SO ' + R.map(x => x.n).join(' · ').toUpperCase(), big: hoa ? 'Ngang nhau' : hon[0].n + ' hơn', sub: hoa ? 'Cùng ' + hon[0].dk + '% dự kiến tháng' : 'Theo % dự kiến target tháng', canh: S ? canh(X, S) : '' };
    if (R.length === 2) the.o = [].concat(...K.map(([k, l, f]) => R.map((x, i) => { const y = R[1 - i]; return [x[k] == null ? '–' : f(x[k]), x.n + ' · ' + l, x[k] == null || y[k] == null || x[k] === y[k] ? 'n' : x[k] > y[k] ? 'x' : 'd']; })));
    else the.rows = hon.map((x, i) => Object.assign(pic(X, x.n), { hang: i + 1, v: x.dk == null ? '–' : x.dk + '%', c: clsP(x.dk), p: x.dk, s: K.slice(1).filter(k => x[k[0]] != null).map(k => (k[0] === 'dt' ? 'tháng ' : k[0] === 'nay' ? 'hôm nay ' : 'môn ') + k[2](x[k[0]])).join(' · ') }));
    return { the, ai: o.ten };
  },
  async nhieungay(X, o) {
    const E = await nen(X), P = {}, co = []; let st = 0, cu = '', dd = '';
    const W = {}; ((await X.env.DB.prepare('SELECT k,v FROM kv WHERE k>=? AND k<=?').bind('wk:' + o.tu, 'wk:' + o.den).all()).results || []).forEach(r => { try { const w = JSON.parse(r.v); if (w.st != null) W[r.k.slice(3)] = w; } catch (e) {} });
    for (let d = o.tu; d <= o.den; d = addDays_(d, 1)) {
      const S = W[d] && d < X.now.date ? { st: +W[d].st, nv: Object.fromEntries(Object.keys(W[d].nv || {}).map(m => [m, +W[d].nv[m].dt || 0])), xong: true } : [X.now.date, addDays_(X.now.date, -1)].indexOf(d) >= 0 ? await ngaySo(X, E, d) : null; if (!S) continue;
      co.push(d); st += S.st; if (!S.xong) { cu = canh(X, S); dd = ', hôm nay tính đến ' + S.gio; } Object.keys(S.nv).forEach(m => { if (E.an(m)) return; const p = P[m] = P[m] || { dt: 0, n: 0 }; p.dt += S.nv[m]; if (S.nv[m] > 0) p.n++; });
    }
    if (!co.length) return { t: 'Khoảng này chưa có số từng ngày. App lưu từ 21/12.' };
    const n = Math.round((Date.parse(o.den) - Date.parse(o.tu)) / 864e5) + 1; let L = Object.keys(P).map(m => ({ n: E.ten(m), app: E.M[m] || '', dt: P[m].dt, k: P[m].n })).sort((a, b) => b.dt - a.dt), hang = 1; L.forEach((x, i) => { x.h = i + 1; });
    const max = L.length ? L[0].dt : 0; if (o.ten && o.ten.length) L = L.filter(x => o.ten.indexOf(x.app) >= 0); else if (o.op === 'bot') { L = L.slice(-o.so).reverse(); hang = 0; } else if (o.op === 'top') L = L.slice(0, o.so);
    return { the: { t: 'DOANH THU · ' + o.nhan, big: L.length === 1 ? L[0].n : o.op === 'het' || !L.length ? r0(st) + ' tr' : o.op === 'top' ? 'Top ' + L.length : L.length + ' bạn thấp nhất', sub: dm(o.tu) + '–' + dm(o.den) + ': cả siêu thị ' + r0(st) + ' tr' + dd, canh: cu, note: co.length < n ? 'Mới có số ' + co.length + '/' + n + ' ngày (' + co.map(dm).join(', ') + ').' : '', rows: L.map(x => Object.assign(pic(X, x.app || x.n), { hang: hang ? x.h : 0, v: r0(x.dt) + ' tr', c: hang ? 'n' : 'v', p: max ? x.dt / max * 100 : 0, s: x.k ? 'TB ' + so1(x.dt / x.k) + ' tr/ngày bán' : 'chưa có số' })), trong: 'Chưa có số từng bạn trong khoảng này.' },
      ai: o.op === 'het' ? [] : L.map(x => x.app).filter(Boolean), cau: o.op === 'top' ? 'Làm tốt lắm.' : 'Doanh thu ' + o.nhan.toLowerCase() + ' còn thấp, cố lên nhé.', nd: 'doanh thu ' + o.nhan.toLowerCase() + ' còn thấp' };
  },
  /** Doanh thu từng ngày, 7 ngày đã qua + hôm nay: cả siêu thị hoặc 1 bạn */
  async dien(X, o) {
    const E = await nen(X), t = X.now.date, tu = addDays_(t, -7), W = {}, n = (o.ten || [])[0] || '', ma = n ? Object.keys(E.M).find(m => E.M[m] === n) : '', so = S => n ? S.nv[ma] : S.st, tg = (n ? E.tg(ma) : +E.L.targetThang || null);
    ((await X.env.DB.prepare('SELECT k,v FROM kv WHERE k>=? AND k<=?').bind('wk:' + tu, 'wk:' + addDays_(t, -1)).all()).results || []).forEach(r => { try { const w = JSON.parse(r.v); if (w.st != null) W[r.k.slice(3)] = { st: +w.st, nv: Object.fromEntries(Object.keys(w.nv || {}).map(m => [m, +w.nv[m].dt || 0])) }; } catch (e) {} });
    const D = []; for (let d = tu; d <= t; d = addDays_(d, 1)) { const S = d === t ? await ngaySo(X, E, d) : W[d]; if (!S || n && so(S) == null) continue; D.push({ d, v: so(S), gio: d === t && !S.xong ? S.gio || '?' : '', cu: d === t ? canh(X, S) : '' }); }
    if (!D.length) return { t: (n || 'Siêu thị') + ' chưa có số từng ngày. App lưu từ 21/12.' };
    const Q = D.filter(x => x.d < t && (!n || x.v > 0)), tb = Q.length ? Q.reduce((a, x) => a + x.v, 0) / Q.length : null, tn = tg ? tg / E.tong : null, max = Math.max(...D.map(x => x.v), 1), thu = d => { const i = isoDow_(d); return i === 7 ? 'CN' : 'T' + (i + 1); };
    return { the: { t: 'TỪNG NGÀY · ' + (n || 'SIÊU THỊ').toUpperCase(), big: tb == null ? '–' : 'TB ' + (n ? so1(tb) : r0(tb)) + ' tr/ngày', sub: 'Trung bình ' + Q.length + ' ngày đã qua có bán' + (tn ? ' · target mỗi ngày ' + (n ? so1(tn) : r0(tn)) + ' tr' : ''), canh: (D[D.length - 1] || {}).cu || '', rows: D.slice().reverse().map(x => ({ n: thu(x.d) + ' ' + dm(x.d) + (x.gio ? ' (tới ' + x.gio + ')' : x.d === t ? ' (hôm nay)' : ''), v: (n ? so1(x.v) : r0(x.v)) + ' tr', c: tn ? clsP(pc(x.v, tn)) : 'n', p: x.v / max * 100, s: tn ? pc(x.v, tn) + '% target ngày' : '' })), dv: 'ngày' }, ai: [] };
  }
};
