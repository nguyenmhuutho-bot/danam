// Bot LINE · lệnh xem số kiểu thẻ mới. Mỗi mục trong XEM trả {the: nội dung thẻ, ai: [tên cần tag], nd: việc cần làm (để nhắc / đòi giải trình), loi: {tên: dòng riêng}, kind, url} hoặc {t: câu chữ}.
// Số liệu luôn lấy từ app (X.goi gọi thẳng API trong app). KHÔNG đưa tên, SĐT khách vào nhóm.
import { choSql, TEN_CHO } from '../chatcho.js';
import { addDays_, toMin_, mienViec_ } from '../gas/core.js';
import { getConfig_, readPosts_, daysRecs_, computeAlerts_ } from '../gas/staff.js';
import { vsMap_, hinhMa } from '../gas/vesinh.js';
import { rosterDay, rosterRange, pickGroup, caNow } from '../roster.js';
import { maMap } from '../dash.js';
import { dm, short, period, dueTxt, mondayOf, norm } from './core.js';
import { vpLive } from './vp.js';
import { clsP } from './the.js';
import { tr, f1 } from './so.js';
import { PT, cuGio, tgDon, gocTxt } from './pt.js';

const r0 = v => Math.round(+v || 0).toLocaleString('de-DE'), all = async (env, sql, ...a) => (await env.DB.prepare(sql).bind(...a).all()).results || [];
/** % chưa đủ thì không ghi 100% */
const pc = (a, b) => !(b > 0) ? null : a >= b ? Math.round(a / b * 100) : Math.floor(a / b * 100 + 1e-9);
const dmy = s => { const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s || ''); return m ? m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0') : ''; };
const hms = ms => { const d = new Date(ms + 252e5).toISOString(); return d.slice(11, 16); }, ngayMs = ms => new Date(ms + 252e5).toISOString().slice(0, 10);
const luc = (X, ms) => ngayMs(ms) === X.now.date ? hms(ms) : hms(ms) + ' ' + dm(ngayMs(ms));
const lau = p => (p = Math.round(p)) < 60 ? Math.max(1, p) + ' phút' : p < 2880 ? Math.floor(p / 60) + ' giờ' + (p % 60 && p < 600 ? ' ' + p % 60 + ' phút' : '') : Math.floor(p / 1440) + ' ngày';
export const tenPic = (X, n) => ({ n, pic: X.pic[n] || '' });
const dem = (n, t) => n + ' ' + t;
const docs = async (env, paths) => { const o = {}; (await all(env, 'SELECT path,d FROM dash_doc WHERE del=0 AND (path IN (' + paths.map(() => '?').join(',') + ") OR (path>='nhanVien/' AND path<'nhanVien0'))", ...paths)).forEach(r => { try { o[r.path] = JSON.parse(r.d); } catch (e) {} }); return o; };

/** % dự kiến hết ngày của 1 bạn = đã bán ÷ phần ca đã làm tới giờ của số liệu ÷ target ngày. Làm chưa đủ 1 giờ thì chưa ước (null). xong = số cuối ngày, không ước nữa. */
export function dkNgay(dt, tg, ranges, min, xong) {
  if (!(tg > 0)) return null; if (xong) return pc(dt, tg);
  const R = ranges || [], ca = R.reduce((s, r) => s + r[1] - r[0], 0), lam = R.reduce((s, r) => s + Math.max(0, Math.min(min, r[1]) - r[0]), 0);
  return !ca || lam < 60 ? null : pc(dt * ca / lam, tg);
}
/** Số doanh thu từng NV. d: 'nay' | 'qua' | 'thang' | 'YYYY-MM-DD' → {t nhãn, gio, st:{dt,tg,p}, ds:[{n, app, dt, tg, p, ca}]} hoặc {none: câu báo chưa có số} */
export async function soNV(X, d) {
  const { env, now } = X, D = await docs(env, ['meta/baoCaoNgay', 'meta/luyKeST']), L = D['meta/luyKeST'] || {}, B = D['meta/baoCaoNgay'] || {}, M = await maMap(env, X.H.staffNames, X.H.kvGet), N = {};
  Object.keys(D).filter(p => p.startsWith('nhanVien/')).forEach(p => { if (D[p].hien !== false) N[p.slice(9)] = D[p]; });
  const ten = (ma, x) => M[ma] || String((x || {}).ten || ma).trim().split(/\s+/).pop(), tgM = v => v && v.targetDT != null ? +v.targetDT : L.targetMoiNV != null ? +L.targetMoiNV : null;
  const Q = L.quyThoiGian || {}, tong = +Q.tong || +new Date(Date.UTC(+now.date.slice(0, 4), +now.date.slice(5, 7), 0)).getUTCDate();
  if (d === 'thang') {
    const ds = Object.keys(N).filter(m => N[m].dt != null).map(m => { const v = N[m], tg = tgM(v), dk = v.dtDuKien != null ? +v.dtDuKien : Q.ngay ? v.dt * tong / Q.ngay : v.dt; return { n: ten(m, v), ma: m, app: M[m] || '', dt: +v.dt, dk, tg, p: pc(dk, tg) }; });
    if (!ds.length) return { none: 'Tháng này chưa có số nhân viên trong Số liệu.' };
    return { thang: 1, t: 'THÁNG NÀY', gio: 'Dự kiến tháng, số đến hết ' + (L.denHetNgay || 'hôm qua'), st: { dt: L.dtqdLuyKe, tg: L.targetThang, p: L.pctHTTarget != null ? Math.floor(+L.pctHTTarget) : pc(L.duKienThang, L.targetThang) }, ds };
  }
  const day = d === 'qua' ? addDays_(now.date, -1) : d === 'nay' ? now.date : d, nay = day === now.date, Z = await tgDon(env, L, B, day); let nv = null, gio = '', st = null;
  const C = B.cuoiNgay, R = B.realtime, A = C && dmy(C.ngay) === day ? C : nay && R && dmy(R.ngay) === day ? R : null;
  if (A) { nv = Object.fromEntries((A.nv || []).map(x => [String(x.ma), x])); st = A.tongDT; gio = A === C ? 'Số cuối ngày' : 'Số lúc ' + (A.gio || '?'); }
  else if (!nay) { const W = await X.H.kvGet(env, 'wk:' + day); if (W && W.nv && Object.keys(W.nv).length) { nv = W.nv; st = W.st; gio = 'Số cuối ngày'; } }
  if (!nv) return { none: nay ? 'Hôm nay chưa có số. Up ảnh Realtime ở Số liệu trong app rồi hỏi lại.' : 'Ngày ' + dm(day) + ' không có số trong app.' };
  const ros = await rosterDay(env, day), ds = [];
  new Set(Object.keys(nv).concat(Object.keys(N))).forEach(m => {
    if (N[m] === undefined && Object.keys(N).length) return;   // chỉ nhân viên đang hiện trong Số liệu, không có quản lý, trưởng ca
    const x = nv[m], n = ten(m, x || N[m]), r = ros[M[m]], dt = +((x || {}).dt) || 0, lam = r && r.c === 'W'; if (!dt && !lam) return;
    const z = Z.nv(m, N[m]), tg = z ? z.tg : null, c = nay && r ? caNow(r.ranges, now.min) : null, chua = nay && c && c.in === 0 && /^vào ca/.test(c.t) && now.min < Math.min(...r.ranges.map(v => v[0]));   // chưa tới ca đầu tiên, kể cả đã có đơn (ca gãy nghỉ giữa giờ thì không tính)
    const dkp = lam && !chua ? dkNgay(dt, tg || 0, r.ranges, toMin_(A && A.gio || '') || 0, !nay || A === C) : null;
    ds.push({ n, ma: m, app: M[m] || '', dt, tg, goc: gocTxt(z), p: tg == null ? null : pc(dt, tg), chua: chua ? c.t : '', off: !lam && !!r, dkp, am: !!(r && r.am), pm: !!(r && r.pm) });
  });
  const tgST = Z.st ? Z.st.tg : null;
  return { t: nay ? 'HÔM NAY' : d === 'qua' ? 'HÔM QUA ' + dm(day) : 'NGÀY ' + dm(day), gio, st: { dt: st, tg: tgST, goc: gocTxt(Z.st), p: pc(st, tgST) }, ds, day, uoc: nay && A !== C, cu: A && A !== C ? cuGio(A.gio, now) : '' };
}
const hut = x => x.tg == null ? '' : (x.dk != null ? x.dk : x.dt) >= x.tg ? 'vượt ' + r0((x.dk != null ? x.dk : x.dt) - x.tg) + ' tr' : 'thiếu ' + r0(x.tg - (x.dk != null ? x.dk : x.dt)) + ' tr';
const dongNV = (X, x, S) => Object.assign(tenPic(X, x.app || x.n), x.chua ? { v: 'chưa vào ca', c: 'm', s: (x.dt ? 'đã bán ' + r0(x.dt) + ' tr · ' : '') + x.chua } : S.dk ? { v: x.p + '%', c: clsP(x.p), p: x.p, s: r0(x.dt) + '/' + r0(x.tg) + ' tr' + (x.goc || '') } : { v: x.p == null ? '–' : x.p + '%', c: clsP(x.p), p: x.p, s: S.thang ? r0(x.dk) + (x.tg == null ? '' : '/' + r0(x.tg)) + ' tr' : r0(x.dt) + (x.tg == null ? ' tr' : '/' + r0(x.tg) + ' tr' + (x.goc || '') + ' · ' + (S.uoc && x.dkp != null && x.p < 100 ? 'DK ' + x.dkp + '%' : hut(x).replace(/ tr$/, ''))) });
const seg = L => [L.filter(x => x.p != null && x.p < 80).length, L.filter(x => x.p >= 80 && x.p < 100).length, L.filter(x => x.p >= 100).length];

/** Lọc theo %: {d, op: '<' '>' 'bot' 'top' 'het', so} */
export async function loc(X, o) {
  const S = await soNV(X, o.d); if (S.none) return { t: S.none }; const rieng = o.ten && o.ten.length > 0;
  if (rieng) { S.ds = S.ds.filter(x => o.ten.indexOf(x.app) >= 0); if (!S.ds.length) return { t: o.ten.join(', ') + ' không có doanh thu ' + S.t.toLowerCase() + '.' }; }
  if (o.ca) S.ds = S.ds.filter(x => o.ca === 'sang' ? x.am : x.pm);
  if (o.dk && !S.thang) { S.dk = 1; S.ds = S.ds.filter(x => x.chua || x.dkp != null).map(x => Object.assign(x, { p: x.dkp })); }   // "ca sáng ai dự kiến dưới 100%"
  const co = S.ds.filter(x => (!x.chua || (o.op === 'top' || o.op === '>') && x.dt) && x.p != null).map(x => x.chua ? Object.assign({}, x, { chua: '' }) : x).sort((a, b) => a.p - b.p || a.dt - b.dt), xuoi = o.op === '>' || o.op === 'top'; let L = co;
  if (o.op === '<') L = co.filter(x => x.p < o.so); if (o.op === '>') L = co.filter(x => x.p >= o.so).reverse(); if (o.op === 'bot') L = co.slice(0, o.so); if (o.op === 'top') L = co.slice(-o.so).reverse();
  const nhan = { '<': 'DƯỚI ' + o.so + '%', '>': 'TỪ ' + o.so + '%', bot: L.length > 1 ? L.length + ' BẠN THẤP NHẤT' : 'THẤP NHẤT', top: L.length > 1 ? 'TOP ' + L.length : 'CAO NHẤT', het: rieng ? 'DOANH THU ' + S.ds.length + ' BẠN' : 'DOANH THU' }[o.op], chua = o.op === '<' || o.op === 'het' ? S.ds.filter(x => x.chua) : [];
  const xanh = o.op === '<' && !L.length, low = o.op === 'het' && !rieng ? S.st.p : L.length ? L[0].p : null, bot = o.op === 'bot' || o.op === '<', big = o.op === 'het' && !rieng && S.st.dt != null ? (S.st.p != null ? S.st.p + '%' : r0(S.st.dt) + ' tr') : xanh ? 'Không ai' : L.length === 1 && o.op !== '<' && o.op !== '>' ? L[0].n : L.length + ' bạn';
  const ai = L.filter(x => x.app && (o.op !== 'het' || (S.thang ? x.p : x.dkp) != null && (S.thang ? x.p : x.dkp) < 100)).map(x => x.app);
  return {
    the: { t: S.t + (S.dk ? ' · DỰ KIẾN ' : ' · ') + nhan, big, sub: (o.op === 'het' && !rieng && S.st.dt != null ? r0(S.st.dt) + (S.st.tg ? ' / ' + r0(S.st.tg) : '') + ' tr' + (S.st.goc || '') + ' · ' : '') + S.gio, xanh: xanh || (xuoi && L.length > 0 && L[0].p >= 100), mood: xanh || (xuoi && L.length && L[0].p >= 100) ? 'tim' : low == null ? '' : low >= 100 ? 'tim' : low >= 80 ? 'lo' : 'gian', seg: seg(co),
      rows: (xanh ? co.slice().reverse().filter(x => x.p >= 100) : L).map((x, i) => Object.assign(dongNV(X, x, S), xuoi || xanh ? { hang: i + 1 } : {})).concat(chua.map(x => dongNV(X, x, S))), trong: 'Chưa có bạn nào.', canh: S.cu || '' },
    ai, tap: L.map(x => x.app).filter(Boolean), cau: o.op === 'het' ? 'Chưa đạt target' + (S.thang ? ' tháng (theo dự kiến)' : S.uoc ? ' ngày (theo dự kiến)' : ' ngày') + ', cố lên nhé.' : o.op === '<' ? 'Doanh thu ' + S.t.toLowerCase() + (S.dk ? ' dự kiến' : '') + ' dưới ' + o.so + '%.' : xuoi ? 'Làm tốt lắm.' : '', nd: 'doanh thu ' + S.t.toLowerCase() + (o.op === '<' ? ' dưới ' + o.so + '%' : ' còn thấp'), kq: L, loi: Object.fromEntries(L.filter(x => x.app).map(x => [x.app, (S.thang || S.dk ? 'dự kiến ' : '') + x.p + '%, ' + hut(x)])), chu: S.st.dt == null ? '' : (S.thang ? 'Tháng này' : S.t === 'HÔM NAY' ? 'Hôm nay' : S.t[0] + S.t.slice(1).toLowerCase()) + ' bán ' + r0(S.st.dt) + ' tr' + (S.st.p == null ? '' : ', ' + (S.thang ? 'dự kiến ' : 'đạt ') + S.st.p + '%') + ' (target ' + r0(S.st.tg) + ' tr' + (S.st.goc ? ', gốc ' + S.st.goc.replace(/[^\d.]/g, '') : '') + ').\n' + S.gio + '.' + (S.cu ? ' ' + S.cu : ''), kind: 'msg', url: '/#db'
  };
}
/** Tên các môn thi đua đang có (để hiểu câu) */
export async function tenMon(env) { const r = await env.DB.prepare("SELECT d FROM dash_doc WHERE path='meta/chiTietNV' AND del=0").first().catch(() => null); try { return r ? (JSON.parse(r.d).mons || []).map(m => typeof m === 'string' ? m : m.ten || '').filter(Boolean) : []; } catch (e) { return []; } }
/** Thi đua theo môn, từng NV (bảng Chi Tiết NV trên Dashboard). o.mon = tên hoặc nhiều tên; op: < > bot top het; ve = 1: tính số ĐÃ BÁN so target (về số), không thì theo dự kiến tháng */
export async function mon(X, o) {
  const r = await X.env.DB.prepare("SELECT d FROM dash_doc WHERE path='meta/chiTietNV' AND del=0").first().catch(() => null), C = r ? JSON.parse(r.d) : null, T = (C && C.mons) || [], g = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!T.length) return { t: 'Chưa có bảng thi đua từng nhân viên trong Số liệu.' };
  const ten = T.map(m => typeof m === 'string' ? m : m.ten || m.n || ''), tim = q => [t => g(t) === q, t => g(t).indexOf(q) >= 0, t => q.split(' ').every(w => g(t).split(' ').indexOf(w) >= 0)].reduce((a, f) => a >= 0 ? a : ten.reduce((b, t, k) => f(t) && (b < 0 || t.length < ten[b].length) ? k : b, -1), -1);   // nhiều môn cùng khớp thì lấy tên ngắn nhất
  const Q = [].concat(o.mon), I = [...new Set(Q.map(q => tim(g(q))).filter(i => i >= 0))];
  if (!I.length) { const w = g(Q[0]).split(' ').filter(x => x.length > 2), gan = ten.filter(t => w.some(x => g(t).split(' ').indexOf(x) >= 0)).slice(0, 5); return { t: 'Không thấy môn "' + Q[0] + '". ' + (gan.length ? 'Gần giống: ' + gan.join(' · ') + '.' : 'Nói "danh sách môn" để xem tên các môn.') }; }
  const M = await maMap(X.env, X.H.staffNames, X.H.kvGet), so = v => f1(v).replace(/,0$/, ''), den = C.denHetNgay ? ', số đến ' + C.denHetNgay : '';
  const K = I.map(i => {
    const m = T[i] || {}, dv = String(m.loai).toUpperCase() === 'SL' ? '' : ' tr', ds = (C.nv || []).map(v => { const b = v.kq && v.kq[i] != null ? +v.kq[i] : 0, tg = v.tgm && v.tgm[i]; return { app: M[String(v.ma)] || '', n: String(v.ten || '').split(/\s+/).pop(), p: o.ve ? tg > 0 ? Math.floor(b / tg * 100) : 0 : v.dk && v.dk[i] != null ? Math.floor(+v.dk[i]) : 0, b, tg }; }).filter(x => !o.ten || o.ten.indexOf(x.app) >= 0).sort((a, b) => a.p - b.p || a.b - b.b);
    const L = o.op === '>' ? ds.filter(x => x.p >= o.so).reverse() : o.op === 'het' || o.op === 'top' ? ds.slice().reverse().slice(0, o.op === 'top' ? o.so : 99) : o.op === 'bot' ? ds.slice(0, o.so) : ds.filter(x => x.p < o.so), het = o.op === 'het';
    const st = m.dk != null ? Math.floor(+m.dk) : null, stS = (het && !o.ten ? 'Đã bán ' : 'Siêu thị ') + so(+m.lk || 0) + (m.tg ? '/' + so(+m.tg) : '') + dv, xet = o.op === '>' ? (o.ve ? 'đã về số' : 'từ ' + o.so + '%') : o.op === 'bot' ? 'thấp nhất' : o.op === 'top' ? 'cao nhất' : o.ve ? 'chưa về số' : o.so <= 1 ? 'chưa bán' : 'dưới ' + o.so + '%', p0 = het ? st : L.length ? L[0].p : null, tot = o.op === '>' || o.op === 'top' || !L.length;
    return { the: { t: 'THI ĐUA · ' + ten[i], big: het ? (o.ten && L.length === 1 ? L[0].p + '%' : st == null ? L.length + ' bạn' : 'Siêu thị ' + st + '%') : L.length ? L.length + ' bạn ' + xet : 'Không ai ' + xet, sub: stS + (!het && st != null ? ' (dự kiến ' + st + '%)' : '') + '\n' + (o.ve ? '% = đã bán so target' : '% = dự kiến tháng') + den, xanh: !het && o.op !== '>' && !L.length, mood: tot && !het ? 'tim' : p0 == null ? '' : p0 >= 100 ? 'tim' : p0 >= 80 ? 'lo' : 'gian', seg: o.ten ? null : seg(ds), note: o.nay ? 'Thi đua từng bạn chỉ có số cộng dồn tháng, không có riêng hôm nay.' : '', trong: 'Không có bạn nào.',
      rows: L.map(x => Object.assign(tenPic(X, x.app || x.n), { v: x.p + '%', c: clsP(x.p), p: x.p, s: 'Đã bán ' + so(x.b) + (x.tg ? '/' + so(x.tg) : '') + dv })) }, ai: (het && !o.ten ? ds.filter(x => x.p < 100) : L).map(x => x.app).filter(Boolean), tap: L.map(x => x.app).filter(Boolean), nd: ten[i] + (het && o.ten ? '' : ' ' + xet) };
  });
  return { the: K[0].the, the2: K.slice(1).map(x => x.the), ai: [...new Set(K.flatMap(x => x.ai))], tap: [...new Set(K.flatMap(x => x.tap))], nk: K.map(x => x.nd).join(', '), cau: o.op === '>' || o.op === 'top' ? 'Làm tốt lắm.' : o.op === 'het' ? (o.ten ? 'Xem giúp số thi đua nhé.' : 'Các bạn dưới 100% ráng đẩy thêm nhé.') : '', nd: 'thi đua ' + (K.filter(x => x.ai.length).map(x => x.nd).join(', ') || K[0].nd), url: '/#db' };
}
/** Thẻ 1 người: vòng tròn % hôm nay + 4 ô */
export async function nguoi(X, n) {
  const { env, now } = X, S = await soNV(X, 'nay'), K = await X.H.B4._nv(env, n).catch(() => null), ros = (await rosterDay(env, now.date))[n], x = (S.ds || []).find(y => y.app === n), vp = (await vpLive(X, now.date.slice(0, 7) + '-01')).filter(v => v.staff === n && v.date.slice(0, 7) === now.date.slice(0, 7) && v.type !== 'nhac').length, W = await viecNo(X, n);
  const ca = X.caTxt(ros), pt = K && K.tg ? pc(K.dk, K.tg) : null, co = x && !x.chua && x.p != null, t = co ? r0(x.dt) + ' / ' + r0(x.tg) + ' tr' + (x.goc || '') + ' · ' + hut(x) : S.none ? 'Hôm nay chưa có số' : x && x.chua ? x.chua : ros && ros.c === 'OFF' ? 'Hôm nay nghỉ' : 'Hôm nay chưa có doanh thu';
  return { the: { t: ('HÔM NAY · ' + (ros ? ca : 'chưa có lịch')).toUpperCase(), big: n, sub: t, ring: { p: co ? x.p : 0, c: co ? clsP(x.p) : 'v' }, o: [[pt == null ? '–' : pt + '%', 'Dự kiến tháng', clsP(pt)], [K && K.td ? K.td.dat + '/' + K.td.n : '–', 'Môn thi đua đạt', K && K.td ? (K.td.dat / K.td.n >= 0.5 ? 'x' : K.td.dat / K.td.n >= 0.33 ? 'v' : 'd') : 'm'], [String(vp), 'Lỗi tháng này', vp ? 'd' : 'x'], [String(W.length), 'Việc còn nợ', W.length ? 'v' : 'x']],
    note: W.length ? 'Còn nợ: ' + W.slice(0, 3).join(' · ') + (W.length > 3 ? '…' : '') : '', canh: S.cu || '' }, ai: [n], nd: 'số bán hôm nay', loi: { [n]: co ? 'hôm nay ' + x.p + '%, ' + hut(x) : '' } };
}
/** Việc 1 người còn nợ: việc giao, tiền giữ, công nợ, việc hằng ngày trễ */
async function viecNo(X, n) {
  const { env } = X, o = [], T = await X.H.kvGet(env, 'cvql_tien'), h = T && (T.holders || []).find(y => y.app === n);
  if (h) o.push('giữ ' + tr(h.amt));
  const c = (await all(env, "SELECT COUNT(*) n, COALESCE(SUM(no),0) s FROM cn_don WHERE nv=? AND st='mo' AND het=0", n))[0]; if (c && c.n) o.push(c.n + ' đơn công nợ ' + tr(c.s));
  (await all(env, 'SELECT text FROM line_viec WHERE done=0 AND staff=? ORDER BY due LIMIT 5', n)).forEach(v => o.push(short(v.text, 40)));
  if (X.cfg.nhom.viec || !X.test) { const V = await treViec(X); V.tre.forEach(t => { if (t.ds.some(y => y.name === n)) o.push(t.l + ' trễ'); }); }
  return o;
}
async function treViec(X) {
  const G = X.G, cfg = await getConfig_(G), day = X.now.date, recs = (await daysRecs_(G, cfg, day, day, await readPosts_(G)))[day], al = computeAlerts_(cfg, recs, X.now.min);
  const tre = al.late.map(l => ({ k: l.key, l: cfg.tasks[l.key].label, dl: l.deadline, ds: l.names.filter(x => !/^nộp/.test(x.note)) })).filter(l => l.ds.length);
  const tiep = ['sang', 'chieu', 'vesinh', 'tiktok'].filter(k => toMin_(cfg.tasks[k].deadline) > X.now.min).map(k => { const w = cfg.staff.filter(n => !(recs[n] && (recs[n].nghi || mienViec_(recs[n], k)))), c = w.filter(n => !(recs[n] && recs[n][k] && !((recs[n][k].missing || []).length))); return { k, l: cfg.tasks[k].label, dl: cfg.tasks[k].deadline, n: w.length, chua: c }; });
  return { tre, tiep };
}
const cho = async env => (await all(env, "SELECT week,name,day FROM llv_busy WHERE st=0 AND day IS NOT NULL AND day>=? ORDER BY day", new Date(Date.now() + 252e5).toISOString().slice(0, 10)));
/** Đơn chờ duyệt: OFF + khiếu nại */
export async function choDuyet(X) {
  const off = (await cho(X.env)).map(x => ({ loai: 'off', n: x.name, week: x.week, day: x.day, t: 'Xin OFF ' + thuNgay(x.day), h: 'off ' + x.name }));
  const kn = ((await X.goi('GET /api/vp')).pending || []).map(x => ({ loai: 'kn', id: x.id, n: x.name, t: 'Khiếu nại #' + x.id, s: short((x.v && x.v.content) || '', 60) + ' · NV nói: ' + short(x.reason, 80), h: 'khiếu nại ' + x.id }));
  return off.concat(kn);
}
export const thuNgay = d => { const w = new Date(d + 'T00:00:00Z').getUTCDay(); return (w ? 'T' + (w + 1) : 'CN') + ' ' + dm(d); };
const cnQua = (d, t) => d.st === 'mo' && !d.het && t >= d.han;

/** Lịch 1 ngày (ai làm, ca gì, ai nghỉ) hoặc cả tuần của vài bạn: để trả lời bằng lời và để tìm người theo điều kiện. o = {d | tu, ten, nhom} */
export async function lichK(X, o) {
  const ten = o.ten || [], pc = async d => ((((await X.H.kvGet(X.env, 'pc:' + mondayOf(d))) || {}).mxh || {})[d] || {}).n || '';
  if (o.tu) { const R = await rosterRange(X.env, o.tu, addDays_(o.tu, 6)), N = ten.length ? ten : [...new Set(Object.values(R).flatMap(x => Object.keys(x)))]; if (!Object.keys(R).length) return { t: 'Tuần ' + dm(o.tu) + ' chưa có lịch.' }; return { the: { t: 'LỊCH TUẦN ' + dm(o.tu) + '–' + dm(addDays_(o.tu, 6)), big: N.length + ' bạn', sub: '', rows: N.map(n => Object.assign(tenPic(X, n), { v: '', s: Object.keys(R).sort().map(d => thuNgay(d) + ' ' + X.caTxt(R[d][n]).replace(/ \(.*\)$/, '')).join(', ') })) }, ai: [], tap: N, nd: 'lịch tuần' }; }
  const d = o.d || X.now.date, R = await rosterDay(X.env, d); if (!Object.keys(R).length) return { t: 'Ngày ' + dm(d) + ' chưa có lịch.' };
  let N = Object.keys(R).filter(n => !ten.length || ten.indexOf(n) >= 0); if (o.nhom && o.nhom !== 'all') { const g = pickGroup(o.nhom, R, X.staff, new Set(Object.keys((await X.H.kvGet(X.env, 'pg_cfg')) || {})), X.now.min); N = N.filter(n => g.indexOf(n) >= 0); }
  const lam = N.filter(n => R[n].c === 'W'), mx = await pc(d); return { the: { t: 'LỊCH ' + thuNgay(d), big: lam.length + ' bạn đi làm', sub: mx ? 'Trực MXH: ' + mx : '', rows: N.map(n => Object.assign(tenPic(X, n), { v: R[n].c === 'OFF' ? 'nghỉ' : '', c: R[n].c === 'OFF' ? 'm' : 'n', s: X.caTxt(R[n]).replace(/^nghỉ \(OFF\)$/, '') })) }, ai: [], tap: lam, nd: 'đi làm ' + (d === X.now.date ? 'hôm nay' : thuNgay(d)) };
}
/** Sơ đồ vệ sinh → {cua: {tên: [khu]}, trong: [khu chưa có người], chua: [bạn chưa có khu], co(khu)}; người đã nghỉ việc không tính */
function khuVs(X, m) {
  const cua = {}, co = z => (z.persons || []).filter(n => X.staff.indexOf(n) >= 0); m.zones.forEach(z => co(z).forEach(n => (cua[n] = cua[n] || []).push(z.name)));
  return { cua, co, trong: m.zones.filter(z => !co(z).length).map(z => z.name), chua: X.staff.filter(n => !cua[n]) };
}
/** Mục chưa tới hạn: còn bạn nào chưa làm (không tag, chưa trễ thì chưa ai có lỗi) */
const chuaLam = (X, t) => ({ the: { t: t.l.toUpperCase(), big: t.chua.length ? 'Còn ' + t.chua.length + '/' + t.n + ' bạn' : 'Đủ hết', sub: 'Hạn ' + t.dl + ', chưa ai trễ', xanh: !t.chua.length, mood: t.chua.length ? '' : 'tim', rows: t.chua.map(n => Object.assign(tenPic(X, n), { v: 'chưa', c: 'v' })), trong: 'Ai cũng làm xong.' }, ai: [], tap: t.chua, nd: 'làm ' + t.l, kind: 'rem', url: '/#cv', sau: { l: t.l, ds: t.chua } });
export const XEM = {
  /** Ai chưa chấm công hôm nay (máy MWG đọc lúc 30 và 60 phút sau giờ vào ca) */
  async chamcong(X) {
    const C = await X.H.kvGet(X.env, 'cham_ngay'); if (!C || C.d !== X.now.date || !C.at) return { t: 'Hôm nay chưa có số chấm công. Máy chạy MWG đọc bảng lúc 30 và 60 phút sau giờ vào ca.' };
    const da = new Set(C.da || []), T = Object.keys(C.ca || {}).filter(n => !da.has(n)), gio = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
    return { the: { t: 'CHẤM CÔNG HÔM NAY', big: T.length ? T.length + ' bạn chưa' : 'Đủ hết', sub: 'Đọc lúc ' + hms(C.at) + ' · ' + da.size + ' bạn đã chấm', xanh: !T.length, mood: T.length ? 'gian' : 'tim', rows: T.map(n => Object.assign(tenPic(X, n), { v: 'chưa', c: 'd', s: 'Ca ' + C.ca[n][0] + ', vào ' + gio(C.ca[n][1]) })), trong: 'Ai tới giờ cũng đã chấm.' }, ai: T.filter(n => X.staff.indexOf(n) >= 0), nd: 'chấm công', api: ai => X.goi('POST /api/cvql/chamnhac', { body: { n: ai } }), kind: 'cham', url: '/#tb' };
  },
  /** Tin app 24 giờ qua ai chưa đọc */
  async doctin(X) {
    const L = (await all(X.env, 'SELECT who, COUNT(*) n, SUM(xem IS NULL) c, SUM(xem IS NULL AND gui=0) k FROM ntheo WHERE at>? GROUP BY who ORDER BY c DESC', Date.now() - 864e5)).filter(x => X.staff.indexOf(x.who) >= 0), T = L.filter(x => x.c > 0); if (!L.length) return { t: 'Trong 24 giờ qua app không gửi tin nào cho nhân viên.' };
    return { the: { t: 'ĐỌC TIN APP · 24 GIỜ', big: T.length ? T.length + ' bạn chưa đọc hết' : 'Đọc hết', sub: L.length + ' bạn được gửi tin', xanh: !T.length, mood: T.length ? 'lo' : 'tim', rows: T.map(x => Object.assign(tenPic(X, x.who), { v: x.c + '/' + x.n, c: x.c === x.n ? 'd' : 'v', s: 'tin chưa đọc' + (x.k ? ', máy chưa bật thông báo' : '') })), trong: 'Ai cũng đã đọc.' }, ai: T.map(x => x.who), nd: 'đọc tin trong app', url: '/#tb' };
  },
  /** Phiếu bảo hành khách 30 ngày (không nêu tên, SĐT khách) */
  async baohanh(X) {
    const L = await all(X.env, "SELECT nv, COUNT(*) n, SUM(gui=0) g FROM pbh WHERE st='mo' AND sua>? GROUP BY nv ORDER BY n DESC", Date.now() - 30 * 864e5), S = L.reduce((a, x) => [a[0] + x.n, a[1] + x.g], [0, 0]);
    return { the: { t: 'BẢO HÀNH KHÁCH · 30 NGÀY', big: S[0] + ' phiếu', sub: S[1] + ' phiếu chưa gửi khách', rows: L.map(x => Object.assign(tenPic(X, x.nv), { v: String(x.n), c: x.g ? 'v' : 'x', s: x.g ? x.g + ' chưa gửi khách' : 'đã gửi hết' })), trong: 'Chưa có phiếu nào.' }, ai: L.filter(x => x.g).map(x => x.nv).filter(n => X.staff.indexOf(n) >= 0), nd: 'gửi thông tin bảo hành cho khách', url: '/#pbh' };
  },
  ...PT,
  async homnay(X) {
    const { env, now } = X, t = Date.now(), R = [], add = (i, n, v, s, h, c) => R.push({ i, n, v: String(v), s, h, c: c || 'd' });
    const V = await treViec(X); if (V.tre.length) add('V', 'Việc trễ', V.tre.reduce((s, x) => s + x.ds.length, 0), V.tre.map(x => x.l + ': ' + x.ds.map(y => y.name).join(', ')).join(' · '), 'ai trễ việc');
    const T = await X.H.kvGet(env, 'cvql_tien'), H = (T && T.holders) || []; if (H.length) add('đ', 'NV giữ tiền', tr(H.reduce((s, h) => s + (+h.amt || 0), 0)), H.map(h => (h.app || String(h.name).split(/\s+/).pop()) + ' ' + tr(h.amt)).join(' · '), 'ai giữ tiền', 'v');
    const cn = await all(env, "SELECT nv,nvt,no,han,st,het FROM cn_don WHERE st='mo' AND het=0"), q = cn.filter(d => cnQua(d, t)); if (cn.length) add('N', 'Công nợ', cn.length + ' đơn', tr(cn.reduce((s, d) => s + d.no, 0)) + (q.length ? ' · ' + q.length + ' đơn quá 24 giờ: ' + [...new Set(q.map(d => d.nv || d.nvt || 'chưa rõ NV'))].join(', ') : ''), 'công nợ', q.length ? 'd' : 'v');
    const D = await X.H.kvGet(env, 'cvql_don'), dl = D && ngayMs(D.at) === now.date ? D.list || [] : []; if (dl.length) add('G', 'Đơn chưa gán', dl.length, 'Quét lúc ' + hms(D.at), 'đơn chưa gán');
    const k = (await all(env, "SELECT wait_since w FROM chat_conv WHERE " + choSql(t) + " ORDER BY wait_since").catch(() => [])); if (k.length) add('K', 'Khách chờ trả lời', k.length, 'Lâu nhất ' + lau((t - k[0].w) / 6e4), 'khách chờ', t - k[0].w > 9e5 ? 'd' : 'v');
    const O = await cho(env), kn = (await all(env, "SELECT COUNT(*) n FROM vp_kn WHERE st='cho'"))[0].n; if (O.length || kn) add('D', 'Đơn chờ duyệt', O.length + kn, [O.length ? O.length + ' xin OFF' : '', kn ? kn + ' khiếu nại' : ''].filter(Boolean).join(' · '), 'chờ duyệt', 'v');
    const qs = (await all(env, "SELECT st,COUNT(*) n FROM qst_gd WHERE st IN ('duyet','chi') GROUP BY st").catch(() => [])); if (qs.length) add('Q', 'Quỹ siêu thị', qs.reduce((s, x) => s + x.n, 0), qs.map(x => x.n + (x.st === 'duyet' ? ' khoản chờ duyệt' : ' khoản chờ chi')).join(' · '), 'quỹ siêu thị', 'v');
    const G = await all(env, "SELECT COUNT(*) n FROM line_viec WHERE done=0 AND due<?", now.date + ' ' + now.hm); if (G[0].n) add('B', 'Việc giao quá hạn', G[0].n, '', 'việc đã giao');
    const do_ = R.filter(r => r.c === 'd').length;
    return { the: { t: 'HÔM NAY · CẦN XỬ LÝ', big: R.length ? R.length + ' mục' : 'Không có gì', sub: 'Lúc ' + now.hm + (R.length ? '' : ' · mọi việc đã xong'), xanh: !R.length, mood: do_ ? 'gian' : R.length ? 'lo' : 'tim', rows: R, dv: 'mục', trong: 'Không có việc trễ, tiền giữ, công nợ hay khách chờ.' }, ai: [] };
  },
  async quy(X, o) {
    const T = (await X.goi('GET /api/cvql/quy')).tien; if (!T) return { t: 'Chưa có số kiểm quỹ. Gõ "quét lại tiền" để máy CVQL kiểm.' };
    let L = (T.holders || []).slice().sort((a, b) => b.amt - a.amt); if (o.ten) L = L.filter(h => o.ten.indexOf(h.app) >= 0);
    if (o.ten && !L.length) return { t: o.ten.join(', ') + ' không giữ tiền (kiểm lúc ' + luc(X, T.at) + ').', nguoi: o.ten };
    const s = L.reduce((a, h) => a + (+h.amt || 0), 0), het = h => h.ca && h.ca.in === 0;
    return { the: { t: 'KIỂM QUỸ · NV GIỮ TIỀN', big: L.length ? tr(s) : 'Không ai giữ', sub: (L.length ? L.length + ' bạn · ' : '') + 'kiểm lúc ' + luc(X, T.at), xanh: !L.length, mood: !L.length ? 'tim' : L.some(het) ? 'gian' : 'lo', rows: L.map(h => Object.assign(tenPic(X, h.app || String(h.name || '').split(/\s+/).pop()), { v: tr(h.amt), c: het(h) ? 'd' : 'v', s: h.ca && h.ca.t ? (h.ca.in ? 'Trong ca, ' : '') + h.ca.t + (het(h) ? ' mà còn giữ tiền' : '') : 'Chưa có lịch' })), trong: 'Mọi người đã nộp hết tiền.' },
      ai: L.map(h => h.app).filter(Boolean), nd: 'nộp tiền quỹ', loi: Object.fromEntries(L.filter(h => h.app).map(h => [h.app, 'đang giữ ' + tr(h.amt)])), kind: 'quy', url: '/#quy' };
  },
  async congno(X, o) {
    const R = await X.goi('GET /api/cn'), t = Date.now(); let L = R.ds.filter(d => d.st === 'mo' && !d.het); const cho = R.ds.length - L.length; if (o.ten) L = L.filter(d => o.ten.indexOf(d.nv) >= 0);
    L.sort((a, b) => a.han - b.han); const s = L.reduce((a, d) => a + d.no, 0), qua = L.filter(d => cnQua(d, t)), P = {}; L.forEach(d => { if (d.nv) (P[d.nv] = P[d.nv] || []).push(d); });
    return { the: { t: 'CÔNG NỢ' + (o.ten ? ' · ' + o.ten.join(', ') : ''), big: L.length ? tr(s) : 'Không còn nợ', sub: (L.length ? L.length + ' đơn' + (qua.length ? ' · ' + qua.length + ' đơn quá 24 giờ' : '') : 'Không đơn nào chưa thu') + (R.tieu ? '\n' + short(R.tieu, 60) : ''), xanh: !L.length, mood: !L.length ? 'tim' : qua.length ? 'gian' : 'lo', rows: L.map(d => Object.assign(tenPic(X, d.nv || d.nvt || 'Chưa rõ NV'), { v: tr(d.no), c: cnQua(d, t) ? 'd' : 'v', s: '…' + d.mdh.slice(-6) + ' · ' + (cnQua(d, t) ? 'quá hạn ' + lau((t - d.han) / 6e4) : 'còn ' + lau((d.han - t) / 6e4)) })), dv: 'đơn', trong: cho ? cho + ' đơn đã nộp bill, chờ sheet cập nhật.' : 'Đã thu đủ tiền các đơn.' },
      ai: Object.keys(P), nd: 'thu tiền và nộp bill công nợ', loi: Object.fromEntries(Object.keys(P).map(n => [n, P[n].length + ' đơn, ' + tr(P[n].reduce((a, d) => a + d.no, 0))])), kind: 'cn', url: '/#cn', api: ten => X.goi('POST /api/cn/nhac', { body: { nv: ten }, who: X.quyen }) };
  },
  async quyst(X) {
    const Q = await X.goi('GET /api/qst'), ST = { cho: 'chờ duyệt', duyet: 'chờ duyệt', chi: 'chờ chi', ung: 'chưa nộp hoá đơn', hd: 'chờ quyết toán', no: 'còn nợ quỹ', nop: 'chờ xác nhận nộp' }, L = Q.mo || [], tre = L.filter(g => g.tre);
    return { the: { t: 'QUỸ SIÊU THỊ', big: r0(Q.du) + 'đ', sub: 'Số dư lúc ' + X.now.hm + '\nTháng này thu ' + tr(Q.bc.thu) + ', chi ' + tr(Q.bc.chi), rows: L.map(g => Object.assign(tenPic(X, g.nv || g.ten || 'Khoản thu'), { v: tr(g.tien), c: g.tre ? 'd' : 'n', s: (g.nd || g.muc) + ' · ' + (g.viec || ST[g.st] || '') })), dv: 'khoản', trong: 'Không có khoản nào đang chờ.' }, ai: [...new Set(tre.map(g => g.nv).filter(Boolean))], nd: 'nộp quỹ / hoá đơn đã trễ', kind: 'qst', url: '/#qst' };
  },
  async don(X) {
    const D = await X.H.kvGet(X.env, 'cvql_don'), L = (D && D.list) || []; if (!D) return { t: 'Chưa có danh sách đơn từ máy CVQL.' };
    const M = await maMap(X.env, X.H.staffNames, X.H.kvGet), ros = await rosterDay(X.env, X.now.date), ca = (D.staff || []).map(s => M[s.code] || String(s.name).split(/\s+/).pop()).filter(n => !ros[n] || (caNow(ros[n].ranges, X.now.min) || {}).in);
    return { the: { t: 'ĐƠN GIAO CHƯA GÁN', big: L.length ? L.length + ' đơn' : 'Không có', sub: 'Quét lúc ' + luc(X, D.at), xanh: !L.length, mood: L.length ? 'lo' : 'tim', note: ca.length && L.length ? 'Đang trong ca: ' + ca.join(', ') : '', rows: L.map(d => ({ n: '…' + d.code.slice(-6), i: 'G', v: d.gio || '', c: 'v', s: d.nvb ? 'NV bán: ' + d.nvb : 'Chưa rõ NV bán' })), dv: 'đơn', trong: 'Mọi đơn đã có người giao.' }, them: L.length ? 'Gán: "@Bot gán ' + L[0].code.slice(-6) + ' cho ' + (ca[0] || 'Vũ') + '"' : '', ai: [] };
  },
  async realtime(X) { return loc(X, { d: 'nay', op: 'het' }); },
  async cuoingay(X) { const S = await loc(X, { d: 'nay', op: 'het' }); return S; },
  async doso(X) { return loc(X, { d: 'thang', op: 'het' }); },
  async event(X) {
    const E = await X.goi('GET /api/ev'); if (E.none) return { t: 'Chưa có Event nào đang chạy.' };
    const R = E.rt && !E.rt.none ? E.rt : null, M = await maMap(X.env, X.H.staffNames, X.H.kvGet), L = ((R && R.nv) || []).slice().sort((a, b) => (a.p == null ? 999 : a.p) - (b.p == null ? 999 : b.p)), thap = L.filter(v => v.p != null && v.p < 100);
    return { the: { t: 'EVENT · ' + E.cfg.name, big: (E.p == null ? '–' : E.p + '%'), sub: r0(E.done) + ' / ' + r0(E.cfg.tg) + ' tr · ' + (E.sap ? 'chưa bắt đầu' : E.het ? 'đã kết thúc' : 'còn ' + E.conNgay + ' ngày') + (E.pDk != null ? '\nDự kiến ' + E.pDk + '%' : ''), mood: E.pDk == null ? '' : E.pDk >= 100 ? 'tim' : E.pDk >= 80 ? 'lo' : 'gian', note: R ? 'Hôm nay ' + r0(R.st) + ' / ' + r0(R.can) + ' tr (' + (R.p == null ? '–' : R.p + '%') + '), số lúc ' + (R.gio || '?') : E.today ? 'Hôm nay cần ' + r0(E.today.can) + ' tr, chưa có số Realtime' : '', rows: L.map(v => Object.assign(tenPic(X, M[String(v.ma)] || v.ten), { v: v.p == null ? '–' : v.p + '%', c: clsP(v.p), p: v.p, s: r0(v.dt) + (v.tg == null ? '' : ' / ' + r0(v.tg)) + ' tr' })), trong: 'Chưa có số từng nhân viên hôm nay.' },
      ai: thap.map(v => M[String(v.ma)]).filter(Boolean), cau: 'Chưa đạt target Event hôm nay, cố lên nhé.', nd: 'target Event hôm nay', url: '/#db' };
  },
  async pg(X) {
    const P = await X.H.PGS.overview(X.env), D = {}; (await all(X.env, 'SELECT pg, COUNT(DISTINCT ma) n, COALESCE(SUM(gia),0) g FROM pg_don WHERE day=? GROUP BY pg', X.now.date)).forEach(r => { D[r.pg] = r; });
    return { the: { t: 'PG HÔM NAY', big: tr(P.tien), sub: P.don + ' đơn · ' + P.ca + ' PG có ca · lúc ' + X.now.hm, mood: P.chua.length ? 'lo' : P.ca ? 'tim' : '', rows: P.chua.map(n => Object.assign(tenPic(X, n), { v: 'chưa có đơn', c: 'd' })).concat(Object.values(D).sort((a, b) => b.g - a.g).map(r => Object.assign(tenPic(X, r.pg), { v: tr(r.g), c: 'x', s: r.n + ' đơn' }))), trong: 'Hôm nay không có PG nào.' }, ai: P.chua, nd: 'nhập đơn bán hôm nay', kind: 'pgs', url: '/#bh' };
  },
  async khach(X) {
    const L = (await all(X.env, "SELECT src,wait_since,assignee,cho,nhan FROM chat_conv WHERE " + choSql(Date.now()) + " ORDER BY wait_since LIMIT 60")), t = Date.now(), du = L.length ? await X.H.CHATDUTY(X.env) : [];
    return { the: { t: 'KHÁCH CHỜ TRẢ LỜI', big: L.length ? L.length + ' khách' : 'Không ai chờ', sub: L.length ? 'Lâu nhất ' + lau((t - L[0].wait_since) / 6e4) : 'Lúc ' + X.now.hm, xanh: !L.length, mood: !L.length ? 'tim' : t - L[0].wait_since > 9e5 ? 'gian' : 'lo', rows: L.map(c => ({ n: c.src === 'zl' ? 'Zalo' : 'Facebook', i: c.src === 'zl' ? 'Z' : 'F', v: lau((t - c.wait_since) / 6e4), c: t - c.wait_since > 9e5 ? 'd' : 'v', s: (TEN_CHO[c.cho] || 'Chờ') + ' · ' + (c.assignee ? c.assignee + (c.nhan ? ' đã nhận' : ' trực, chưa nhận') : 'Chưa ai nhận') })), dv: 'khách', trong: 'Đã trả lời hết khách.' }, ai: [...new Set(L.map(c => c.assignee || '').filter(Boolean).concat(L.some(c => !c.assignee) ? du : []))].filter(n => X.staff.indexOf(n) >= 0), cau: 'Vào Tin nhắn trả lời khách giúp nhé.', nd: 'trả lời khách nhắn tin', kind: 'chat', url: '/#chat' };
  },
  async cuoica(X) {
    const C = await X.H.CCA._mini(X.env, { level: 2, role: 'admin', name: 'ADMIN' }); if (!C || !C.bang.length) return { t: 'Hôm nay không có bảng Cuối ca nào.' };
    const L = C.bang, g = L.filter(b => b.gui).length, tre = L.filter(b => b.tre);
    return { the: { t: 'CUỐI CA', big: g + '/' + L.length + ' bảng đã gửi', sub: 'Lúc ' + X.now.hm + (C.xem ? ' · ' + C.xem + ' ảnh cần xem' : ''), xanh: g === L.length, mood: g === L.length ? 'tim' : tre.length ? 'gian' : '', rows: L.map(b => ({ n: b.t, v: b.gui ? 'đã gửi ' + hms(b.gui) : b.x + '/' + b.n, c: b.gui ? 'x' : b.tre ? 'd' : 'n', p: b.gui ? 100 : b.n ? b.x / b.n * 100 : 0, s: (b.ng.join(', ') || 'chưa có người') + (b.gui ? '' : ' · hạn ' + b.han) })), dv: 'bảng' }, ai: [...new Set((tre.length ? tre : []).flatMap(b => b.ng))], nd: 'gửi bảng Cuối ca', kind: 'cca', url: '/#chotca' };
  },
  async kiemke(X, o) {
    const K = (await X.goi('GET /api/kk')).ky; if (!K.length) return { t: 'Không có kỳ kiểm kê nào đang chạy.' };
    const P = {}; K.forEach(k => (k.chia || []).forEach(c => { const n = c.nv || 'Chưa chia', p = P[n] = P[n] || { n: 0, x: 0 }; p.n++; if (c.xong) p.x++; })); const t = K.reduce((s, k) => s + k.t, 0), x = K.reduce((s, k) => s + k.x, 0), han = Math.min(...K.map(k => k.han)), qua = Date.now() > han, L = Object.keys(P).filter(n => !o.ten || o.ten.indexOf(n) >= 0).sort((a, b) => P[a].x / P[a].n - P[b].x / P[b].n), con = L.filter(n => P[n].x < P[n].n && n !== 'Chưa chia');
    return { the: { t: 'KIỂM KÊ', big: x + '/' + t + ' nhóm', sub: (x === t ? 'Đã xong hết' : (qua ? 'Đã quá hạn ' : 'Hạn ') + luc(X, han)), xanh: x === t, mood: x === t ? 'tim' : qua ? 'gian' : '', rows: L.map(n => Object.assign(tenPic(X, n), { v: P[n].x + '/' + P[n].n, c: P[n].x === P[n].n ? 'x' : qua ? 'd' : 'v', p: P[n].x / P[n].n * 100 })) }, ai: con, nd: 'kiểm kê nhóm còn lại', loi: Object.fromEntries(con.map(n => [n, 'còn ' + (P[n].n - P[n].x) + ' nhóm'])), kind: 'kk', url: '/#kk' };
  },
  async toroi(X) {
    const T = await X.H.toroiToday(X.env); if (!T || !T.dot) return { t: 'Hiện không có đợt tờ rơi nào.' }; const D = T.dot;
    return { the: { t: 'TỜ RƠI · ' + D.ten.toUpperCase(), big: D.n ? D.x + '/' + D.n + ' tuyến xong' : D.sp + ' điểm phát còn lại', sub: D.han ? (D.tre ? 'Đã quá hạn ' : 'Hạn ') + D.han.slice(8, 10) + '/' + D.han.slice(5, 7) : 'Chưa đặt hạn', xanh: D.n > 0 && D.x === D.n, o: [[String(T.ppl), 'Có phát hôm nay', T.ppl ? 'x' : 'm'], [String(T.photo), 'Ảnh hôm nay', 'n'], [String(D.sp), 'Điểm phát còn', 'n'], [String(T.dup), 'Ảnh trùng', T.dup ? 'd' : 'x']] }, ai: [] };
  },
  async vpp(X) {
    const V = await X.goi('GET /api/vpp'), S = {}; (V.sp || []).forEach(s => { S[s.id] = s; }); const L = ((V.don && V.don.ct) || []).filter(c => c.sl > 0 && S[c.sp]), s = L.reduce((a, c) => a + c.sl * S[c.sp].gia, 0), cho = (V.cu || []).filter(d => d.st === 'dat').length;
    return { the: { t: 'ĐẶT VPP', big: L.length ? r0(s) + 'đ' : 'Đơn trống', sub: (L.length ? L.length + ' món đang gom' : 'Chưa ai đặt món nào') + (cho ? ' · ' + cho + ' đơn chờ nhận hàng' : ''), rows: L.map(c => ({ n: S[c.sp].ten, i: String(c.sl), v: tr(c.sl * S[c.sp].gia), c: 'n', s: c.sl + ' ' + S[c.sp].dvt + (c.by ? ' · ' + c.by : '') })), dv: 'món', trong: 'Chưa có món nào trong đơn.' }, ai: [] };
  },
  async camket(X, o) {
    const K = await X.goi('GET /api/ck'); if (!K.chay || !(K.ds || []).length) return { t: K.chay ? 'Kỳ này không có bạn nào phải cam kết.' : 'Cam kết bắt đầu chạy từ ' + dm(K.tu) + '/' + K.tu.slice(0, 4) + '.' };
    const ST = { cho: ['chưa gửi', 'd'], gui: ['đã gửi', 'x'], dat: ['đạt', 'x'], truot: ['chưa đạt', 'd'], mien: ['miễn', 'm'] }, L = K.ds.filter(r => !o.ten || o.ten.indexOf(r.nv) >= 0), ch = L.filter(r => r.st === 'cho');
    return { the: { t: 'CAM KẾT · ' + K.t, big: L.length + ' bạn', sub: ch.length ? ch.length + ' bạn chưa gửi' : 'Đã gửi đủ', mood: ch.length ? 'lo' : '', rows: L.map(r => { const s = ST[r.st] || [r.st, 'n']; return Object.assign(tenPic(X, r.nv), { v: s[0], c: s[1], s: [r.dt ? 'Doanh thu ' + r0(r.dt) + ' tr' : '', (r.mon || []).length ? r.mon.map(m => m.n || m.t).join(', ') : ''].filter(Boolean).join(' · ') }); }) }, ai: ch.map(r => r.nv), nd: 'gửi cam kết', kind: 'ck', url: '/#camket' };
  },
  async chuyencan(X, o) {
    const C = await X.goi('GET /api/cc', { q: { p: 'm' } }), L = C.list.filter(s => !o.ten || o.ten.indexOf(s.n) >= 0).slice().sort((a, b) => a.score - b.score);
    return { the: { t: 'CHUYÊN CẦN · ' + C.label, big: L.length ? Math.round(L.reduce((s, x) => s + x.score, 0) / L.length) + ' điểm' : 'Chưa có', sub: L.length > 1 ? 'Trung bình ' + L.length + ' bạn, thấp nhất ở trên' : '', rows: L.map(s => Object.assign(tenPic(X, s.n), { v: String(s.score), c: s.score >= 90 ? 'x' : s.score >= 70 ? 'v' : 'd', p: s.score, s: s.ok + '/' + s.need + ' việc đúng hạn' + (s.late ? ' · ' + s.late + ' trễ' : '') + (s.miss ? ' · ' + s.miss + ' bỏ' : '') + (s.vp ? ' · ' + s.vp + ' lỗi' : '') })) }, ai: L.filter(s => s.score < 70).map(s => s.n), cau: 'Chuyên cần tháng này dưới 70 điểm.', nd: 'chuyên cần tháng này', url: '/#cc' };
  },
  /** Hình sơ đồ vệ sinh (vsHinh trong vs-edit.js vẽ sẵn): chỉ tên khu, không ghi tên người */
  async sodo(X) {
    const m = await vsMap_(X.G); if (!m || !m.zones.length) return { t: 'Chưa có sơ đồ vệ sinh trong app.' };
    const r = await X.env.DB.prepare("SELECT ma FROM hd_anh WHERE k='sodo' AND v='vs'").first(); if (!r) return XEM.khuvs(X, {});
    const V = khuVs(X, m); return { hinh: X.origin + '/api/line/hd?ma=' + r.ma, them: [V.trong.length ? 'Khu chưa có người: ' + V.trong.join(', ') + '.' : '', V.chua.length ? 'Bạn chưa có khu: ' + V.chua.join(', ') + '.' : '', hinhMa(m) !== r.ma ? 'Sơ đồ vừa sửa, hình này là bản trước. Mở app 1 lần là có hình mới.' : ''].filter(Boolean).join('\n') };
  },
  /** Ai giữ khu nào. o.ten = chỉ các bạn đó, o.a = chữ đang hỏi (có tên khu thì chỉ khu đó), o.trong = khu chưa có người */
  async khuvs(X, o) {
    const m = await vsMap_(X.G); if (!m || !m.zones.length) return { t: 'Chưa có sơ đồ vệ sinh trong app.' };
    const V = khuVs(X, m), s = ' ' + norm(o.a || '') + ' ', nk = z => norm(z.name).replace(/[^a-z0-9]+/g, ' ').trim(), url = '/';
    if ((o.ten || []).length) return { the: { t: 'KHU VỆ SINH', big: o.ten.length === 1 ? o.ten[0] : o.ten.length + ' bạn', sub: 'Khu đang phụ trách', rows: o.ten.map(n => Object.assign(tenPic(X, n), V.cua[n] ? { s: V.cua[n].join(', ') } : { v: 'chưa có khu', c: 'd' })) }, url };
    if (o.trong) return { the: { t: 'KHU VỆ SINH', big: V.trong.length ? V.trong.length + ' khu chưa có người' : 'Khu nào cũng có người', sub: V.chua.length ? V.chua.length + ' bạn chưa có khu' : 'Bạn nào cũng có khu', rows: V.trong.map(k => ({ n: k, v: 'chưa có người', c: 'd', i: '!' })).concat(V.chua.map(n => Object.assign(tenPic(X, n), { v: 'chưa có khu', c: 'v' }))), trong: 'Sơ đồ đã chia đủ.', dv: 'dòng' }, url };
    const Z = m.zones.filter(z => s.indexOf(' ' + nk(z) + ' ') >= 0);
    if (Z.length) return { the: { t: 'KHU VỆ SINH', big: Z.length === 1 ? Z[0].name : Z.length + ' khu', sub: 'Người phụ trách', rows: Z.flatMap(z => { const p = V.co(z); return p.length ? p.map(n => Object.assign(tenPic(X, n), { s: z.name })) : [{ n: z.name, v: 'chưa có người', c: 'd', i: '!' }]; }) }, url };
    return { the: { t: 'KHU VỆ SINH', big: m.zones.length + ' khu', sub: V.trong.length ? V.trong.length + ' khu chưa có người' : 'Khu nào cũng có người', max: 30, canh: V.trong.length ? 'Chưa có người: ' + V.trong.join(', ') : '', rows: X.staff.filter(n => V.cua[n]).map(n => Object.assign(tenPic(X, n), { s: V.cua[n].join(', ') })).concat(V.chua.map(n => Object.assign(tenPic(X, n), { v: 'chưa có khu', c: 'd' }))) }, url };
  },
  /** Jobcard chưa trả / chưa thanh lý, theo bạn giữ. Không nêu tên khách */
  async jobcard(X, o) {
    const J = (await all(X.env, "SELECT loai,ma,sp,nv,st,at FROM jc WHERE st IN ('','hen') ORDER BY at")).filter(v => !o.ten || !o.ten.length || o.ten.indexOf(v.nv) >= 0), P = {}; J.forEach(v => { (P[v.nv || ''] = P[v.nv || ''] || []).push(v); });
    const L = Object.keys(P).sort((a, b) => (a ? 1 : 0) - (b ? 1 : 0) || P[b].length - P[a].length), tl = J.filter(v => v.loai === 'tl').length, hen = J.filter(v => v.st === 'hen').length, co = L.filter(n => X.staff.indexOf(n) >= 0 && P[n].some(v => v.st === ''));
    return { the: { t: 'JOBCARD CHƯA XỬ LÝ', big: J.length ? J.length + ' phiếu' : 'Không còn', sub: J.length ? (J.length - tl) + ' trả máy · ' + tl + ' thanh lý' + (hen ? ' · ' + hen + ' đã hẹn' : '') : 'Đã xử lý hết', xanh: !J.length, mood: J.length ? 'lo' : 'tim', canh: P[''] ? P[''].length + ' phiếu chưa giao cho ai' : '', rows: L.map(n => Object.assign(n ? tenPic(X, n) : { n: 'Chưa giao', i: '!' }, { v: P[n].length + ' phiếu', c: n ? 'v' : 'd', s: P[n].slice(0, 3).map(v => short(v.sp || '…' + String(v.ma).slice(-6), 34)).join(' · ') + (P[n].length > 3 ? '…' : '') })), trong: 'Không còn phiếu nào chờ.' },
      ai: co, nd: 'xử lý Jobcard', loi: Object.fromEntries(co.map(n => [n, 'còn ' + P[n].length + ' phiếu'])), kind: 'rem', url: '/#jobcard' };
  },
  /** Ai chưa đăng ký phép tháng này (chỉ BP All In One, còn phép mà chưa chọn ngày và chưa bấm Không dùng) */
  async phep(X, o) {
    const D = await X.goi('GET /api/phep'), th = +D.th.slice(5), P = D.ppl.filter(p => p.g === 'ai' && (!o.ten || !o.ten.length || o.ten.indexOf(p.ten) >= 0)), T = P.filter(p => p.con !== 0 && !p.don.length && !p.ko), R = P.filter(p => p.don.length), cho = R.filter(p => p.don.some(d => d.st === 'cho')).length;
    if (D.tt === 'chua') return { t: 'Đăng ký phép tháng ' + th + ' mở từ ngày ' + dm(D.d0) + ', chưa có ai đăng ký.' };
    return { the: { t: 'ĐĂNG KÝ PHÉP THÁNG ' + th, big: T.length ? T.length + ' bạn chưa' : 'Đủ hết', sub: R.length + ' bạn đã chọn ngày' + (cho ? ', ' + cho + ' bạn chờ duyệt' : '') + (D.tt === 'khoa' ? '\nĐã khoá' : '\nKhoá 08:00 ngày ' + dm(D.dk)), xanh: !T.length, mood: T.length ? 'lo' : 'tim', rows: T.map(p => Object.assign(tenPic(X, p.ten), { v: p.con == null ? 'chưa' : 'còn ' + p.con + ' ngày', c: 'd' })).concat(R.map(p => Object.assign(tenPic(X, p.ten), { v: p.don.length + ' ngày', c: p.don.some(d => d.st === 'cho') ? 'v' : 'x', s: p.don.map(d => dm(d.d)).join(', ') }))), max: 25, trong: 'Không ai cần đăng ký.' },
      ai: D.tt === 'khoa' ? [] : T.map(p => p.ten).filter(n => X.staff.indexOf(n) >= 0), nd: 'đăng ký ngày phép', kind: 'lich', url: '/#phep' };
  },
  /** Ai đang được kèm môn nào, từ bao nhiêu % lên bao nhiêu % */
  async kem(X, o) {
    const L = (await all(X.env, "SELECT nv,ma,mon,n,tu,den,kem,so,buoi,st FROM kem WHERE st IN ('dang','cho') ORDER BY den")).filter(k => !o.ten || !o.ten.length || o.ten.indexOf(k.nv) >= 0), r = L.length ? await X.env.DB.prepare("SELECT d FROM dash_doc WHERE path='meta/chiTietNV' AND del=0").first().catch(() => null) : null, C = r ? JSON.parse(r.d) : {}, T = (C.mons || []).map(m => typeof m === 'string' ? m : m.ten || '');
    return { the: { t: 'KÈM CẶP', big: L.length ? new Set(L.map(k => k.nv)).size + ' bạn đang kèm' : (o.ten && o.ten.length ? o.ten.join(', ') + ' không có phiếu kèm' : 'Không có ai'), sub: L.length ? L.length + ' phiếu' : '', rows: L.map(k => { const i = T.findIndex(t => t === k.n || t === k.mon), v = (C.nv || []).find(x => String(x.ma) === String(k.ma)), p = i >= 0 && v && v.dk && v.dk[i] != null ? Math.floor(+v.dk[i]) : null; let b = 0; try { b = JSON.parse(k.buoi || '[]').length; } catch (e) {} return Object.assign(tenPic(X, k.nv), { v: p == null ? 'từ ' + Math.round(k.so) + '%' : Math.round(k.so) + '% → ' + p + '%', c: p == null ? 'n' : p > k.so ? 'x' : 'd', s: (k.n || k.mon) + ' · ' + (k.kem ? k.kem + ' kèm · ' : '') + b + ' buổi · tới ' + dm(k.den) + (k.st === 'cho' ? ' · chờ xem kết quả' : '') }); }), dv: 'phiếu', trong: 'Hiện không có phiếu kèm nào đang chạy.' }, ai: [], tap: [...new Set(L.map(k => k.nv))], nd: 'kèm cặp', url: '/#camket' };
  },
  /** o.muc: chỉ 1 mục (sang | chieu | tiktok | vesinh | share = cả sáng và chiều) */
  async baocao(X, o) {
    const V = await treViec(X), Mu = o && o.muc ? (o.muc === 'share' ? ['sang', 'chieu'] : [o.muc]) : null; if (Mu) { V.tre = V.tre.filter(t => Mu.indexOf(t.k) >= 0); V.tiep = V.tiep.filter(t => Mu.indexOf(t.k) >= 0); if (!V.tre.length && V.tiep.length) return chuaLam(X, V.tiep[0]); }
    const TM = Mu ? { sang: 'SHARE SÁNG', chieu: 'SHARE CHIỀU', tiktok: 'TIKTOK', vesinh: 'VỆ SINH', share: 'SHARE BÀI' }[o.muc] : 'VIỆC HẰNG NGÀY', P = {}; V.tre.forEach(t => t.ds.forEach(x => { (P[x.name] = P[x.name] || []).push(t.l + (/thiếu/.test(x.note) ? ' (' + x.note + ')' : '')); })); const L = Object.keys(P).sort((a, b) => P[b].length - P[a].length), s = V.tiep[0];
    return { the: { t: TM, big: L.length ? L.length + ' bạn trễ' : 'Không ai trễ', sub: 'Lúc ' + X.now.hm, xanh: !L.length, mood: L.length ? 'gian' : 'tim', note: V.tiep.map(t => t.l + ' (hạn ' + t.dl + '): còn ' + t.chua.length + '/' + t.n + ' bạn').join('\n'), rows: L.map(n => Object.assign(tenPic(X, n), { v: P[n].length + ' việc', c: 'd', s: Mu && Mu.length === 1 ? (/\(/.test(P[n][0]) ? P[n][0].replace(/^[^(]*\(|\)$/g, '') : '') : P[n].join(' · ') })), trong: Mu ? 'Các bạn làm đủ rồi.' : 'Chưa có việc nào quá hạn.' },
      ai: L, nd: Mu ? 'làm bù ' + TM.toLowerCase().replace('tiktok', 'TikTok') + ' đã trễ' : 'làm bù việc đã trễ', loi: Object.fromEntries(L.map(n => [n, P[n].join(', ')])), kind: 'rem', url: '/#cv', sau: s ? { l: s.l, ds: s.chua } : null };
  },
  async vipham(X, o) {
    const P = period(o.a, X.now.date, 'thang') || period('thang', X.now.date), V = (await vpLive(X, P.from)).filter(v => v.date >= P.from && v.date <= P.to && (!o.ten || !o.ten.length || o.ten.indexOf(v.staff) >= 0)), B = {}; V.forEach(v => { const b = B[v.staff] = B[v.staff] || { l: 0, n: 0, ct: [] }; if (v.type === 'nhac') b.n++; else b.l++; b.ct.push(v); });
    const L = Object.keys(B).sort((a, b) => B[b].l - B[a].l || B[b].n - B[a].n), loi = V.filter(v => v.type !== 'nhac').length;
    return { the: { t: 'VI PHẠM · ' + P.label.toUpperCase(), big: V.length ? loi + ' lỗi' : 'Không có', sub: V.length ? L.length + ' bạn' + (V.length > loi ? ' · ' + (V.length - loi) + ' nhắc nhở' : '') : 'Chưa ai bị ghi nhận', xanh: !V.length, mood: loi ? 'gian' : V.length ? 'lo' : 'tim', rows: L.map(n => { const x = B[n].ct[B[n].ct.length - 1]; return Object.assign(tenPic(X, n), { v: B[n].l ? B[n].l + ' lỗi' : B[n].n + ' nhắc', c: B[n].l ? 'd' : 'v', s: 'Gần nhất ' + dm(x.date) + ': ' + short(x.content, 60), h: n + ' có lỗi gì' }); }) }, ai: L.filter(n => X.staff.indexOf(n) >= 0), nd: 'lỗi đã ghi nhận', loi: Object.fromEntries(L.map(n => [n, B[n].l + ' lỗi'])), kind: 'gn', url: '/#vp' };
  },
  /* ---------- 8 mục thêm ở 4.67.0. KHÔNG hiện tên, SĐT khách ---------- */
  async snv(X, o) {
    const t = X.now.date, R = (await all(X.env, "SELECT nv,loai,ngay FROM snv WHERE st='mo' ORDER BY ngay")).filter(v => !o.ten || o.ten.indexOf(v.nv) >= 0), P = {}; R.forEach(v => { const p = P[v.nv] = P[v.nv] || { n: 0, tre: 0, hn: 0, hen: 0 }; p.n++; if (v.ngay < t) p.tre++; else if (v.ngay === t) p.hn++; if (v.loai === 'hen' && v.ngay <= t) p.hen++; });
    const L = Object.keys(P).sort((a, b) => P[b].tre - P[a].tre || P[b].hn - P[a].hn || P[b].n - P[a].n), tong = k => L.reduce((s, n) => s + P[n][k], 0), can = L.filter(n => P[n].tre + P[n].hn);
    return { the: { t: 'SỔ NHẮC VIỆC', big: R.length ? R.length + ' việc' : 'Không có', sub: R.length ? tong('tre') + ' quá hạn · ' + tong('hn') + ' tới hạn hôm nay' : 'Không còn việc nào đang mở', xanh: !R.length, mood: tong('tre') ? 'gian' : tong('hn') ? 'lo' : 'tim', note: tong('hen') ? tong('hen') + ' khách hẹn mua đã tới ngày mà chưa xong' : '', rows: L.map(n => Object.assign(tenPic(X, n), { v: P[n].tre ? P[n].tre + ' quá hạn' : P[n].hn ? P[n].hn + ' hôm nay' : P[n].n + ' việc', c: P[n].tre ? 'd' : P[n].hn ? 'v' : 'n', s: 'Đang mở ' + P[n].n + ' việc' + (P[n].hen ? ' · ' + P[n].hen + ' khách hẹn tới ngày' : '') })) }, ai: can, nd: 'làm việc tới hạn trong Sổ nhắc việc', loi: Object.fromEntries(can.map(n => [n, 'còn ' + (P[n].tre + P[n].hn) + ' việc tới hạn'])), kind: 'snv', url: '/#snv' };
  },
  async bg(X, o) {
    const m = Date.parse(X.now.date.slice(0, 7) + '-01T00:00:00+07:00'), R = (await all(X.env, "SELECT nv, COUNT(*) n, SUM(st='chot') c, SUM(st='cho' AND gui>0) d, SUM(CASE WHEN st='chot' THEN tong ELSE 0 END) t FROM bg WHERE tao>=? GROUP BY nv ORDER BY n DESC", m)).filter(r => !o.ten || o.ten.indexOf(r.nv) >= 0), s = k => R.reduce((a, r) => a + (+r[k] || 0), 0);
    return { the: { t: 'BÁO GIÁ THÁNG ' + +X.now.date.slice(5, 7), big: R.length ? s('n') + ' báo giá' : 'Chưa có', sub: R.length ? 'Chốt ' + s('c') + ' · ' + tr(s('t')) : 'Tháng này chưa ai lập báo giá', o: R.length ? [[String(s('c')), 'Khách chốt', 'x'], [String(s('d')), 'Đang chờ khách', s('d') ? 'v' : 'm']] : null, rows: R.map(r => Object.assign(tenPic(X, r.nv), { v: r.n + ' báo giá', c: 'n', s: 'Chốt ' + (r.c || 0) + (r.t ? ' · ' + tr(r.t) : '') + (r.d ? ' · chờ khách ' + r.d : '') })) }, ai: [] };
  },
  async dk(X, o) {
    const L = (await X.goi('GET /api/dk')).list, P = {}; L.forEach(v => (v.who === 'mot' && v.people.some(p => p.done) ? [] : v.people).forEach(p => { if (p.done || p.off || o.ten && o.ten.indexOf(p.n) < 0) return; (P[p.n] = P[p.n] || []).push(v.name + (p.part ? ' (' + short(p.part, 40) + ')' : '')); })); if (!L.length) return { t: 'Hôm nay không có việc định kỳ nào.' };
    const ai = Object.keys(P), qua = v => X.now.min >= toMin_(v.dl), tre = L.some(v => qua(v) && v.people.some(p => !p.done && !p.off));
    return { the: { t: 'VIỆC ĐỊNH KỲ HÔM NAY', big: ai.length ? ai.length + ' bạn chưa làm' : 'Đã xong hết', sub: 'Lúc ' + X.now.hm, xanh: !ai.length, mood: !ai.length ? 'tim' : tre ? 'gian' : 'lo', note: L.map(v => v.name + ' (hạn ' + v.dl + '): ' + (v.who === 'mot' ? (v.people[0] && v.people[0].done ? v.people[0].done.by + ' đã báo cáo' : 'chưa ai báo cáo, 1 bạn là đủ') : 'xong ' + v.people.filter(p => p.done).length + '/' + v.people.length)).join('\n'), rows: ai.map(n => Object.assign(tenPic(X, n), { v: P[n].length + ' việc', c: tre ? 'd' : 'v', s: P[n].join(' · ') })), trong: ' ' }, ai, nd: 'làm việc định kỳ hôm nay', loi: Object.fromEntries(ai.map(n => [n, P[n].join(', ')])), kind: 'rem', url: '/#cv' };
  },
  async phancong(X, o) {
    const t = X.now.date, sau = /sau/.test(o.a || ''), d = /^\d{4}-/.test(o.a || '') ? o.a : '', thu2 = x => addDays_(x, -((new Date(x + 'T00:00:00Z').getUTCDay() + 6) % 7)), w = thu2(sau ? addDays_(t, 7) : d || t), P = await X.goi('GET /api/pc', { q: { week: w } }); if (!P.hasLich && !P.days.some(x => x.mxh)) return { t: 'Tuần ' + P.label + ' chưa có lịch nên chưa phân công.' };
    const x = d && P.days.find(y => y.iso === d);
    return { the: { t: 'PHÂN CÔNG · ' + P.label, big: x ? (x.mxh ? x.mxh.n : 'Chưa có') : 'Tuần ' + (sau ? 'sau' : w === thu2(t) ? 'này' : dm(w)), sub: (x ? 'Trực BCNB - MXH ' + (d === t ? 'hôm nay' : 'ngày ' + dm(d)) + '\n' : '') + '8NTTT: ' + (P.img.join(', ') || 'chưa có'), rows: P.days.filter(y => !x || y === x || y.iso >= t).map(y => Object.assign(y.mxh ? tenPic(X, y.mxh.n) : { n: 'Chưa có' }, { v: y.dow + ' ' + y.date, c: y.iso === (d || t) ? 'v' : y.iso < t ? 'm' : 'n', s: y.mxh ? 'BCNB - MXH' + (y.mxh.cas ? ' · ca ' + y.mxh.cas : '') : y.note || 'Không ai trực' })) }, ai: [] };
  },
  async kehoach(X) {
    const t0 = X.now.date.slice(0, 7), t1 = addDays_(t0 + '-28', 7).slice(0, 7), R = await all(X.env, 'SELECT th,k,st,by_ FROM kh_ban WHERE th IN (?,?) ORDER BY th', t0, t1), th = R.some(r => r.th === t1) ? t1 : t0, T = { ch: 'Cơ hội', tn: 'Tài nguyên', pc: 'Phần cứng' }, S = { nhap: ['đang soạn', 'v'], cho: ['chờ duyệt', 'd'], tra: ['cần sửa lại', 'd'], duyet: ['đã duyệt', 'x'] }, L = R.filter(r => r.th === th); if (!L.length) return { t: 'Chưa có kế hoạch tháng ' + +t0.slice(5) + ' hay tháng ' + +t1.slice(5) + '. App tự soạn nháp ngày 25.' };
    const n = L.filter(r => r.st === 'duyet').length;
    return { the: { t: 'KẾ HOẠCH THÁNG ' + +th.slice(5), big: 'Duyệt ' + n + '/' + L.length, sub: n === L.length ? 'Đã duyệt đủ' : L.filter(r => r.st === 'cho').length + ' phần đang chờ duyệt', xanh: n === L.length, rows: Object.keys(T).map(k => { const r = L.find(y => y.k === k), s = S[(r || {}).st] || ['chưa có', 'm']; return { n: T[k], v: s[0], c: s[1], s: r && r.by_ ? 'Sửa cuối: ' + r.by_ : '' }; }) }, ai: [] };
  },
  async vtb(X) {
    const K = (await X.goi('GET /api/vtb')).kq; if (!K.at) return { t: 'Chưa đọc được bảng kết quả của vùng.' + (K.err ? ' ' + K.err : '') };
    const L = K.ds.filter(x => !x.ngoai && (x.st === 'cho' || x.st === 'dang')), tre = L.filter(x => x.tre).length;
    return { the: { t: 'VTB · ĐƠN NHỜ VÙNG', big: L.length ? L.length + ' đơn chờ' : 'Không có', sub: 'Đọc bảng lúc ' + luc(X, K.at) + (tre ? '\n' + tre + ' đơn quá 1 ngày chưa trả lời' : ''), xanh: !L.length, mood: tre ? 'gian' : L.length ? 'lo' : 'tim', rows: L.map(x => ({ n: x.viec, v: x.st === 'dang' ? 'đang xử lý' : 'chưa trả lời', c: x.tre ? 'd' : 'v', s: 'Gửi ' + luc(X, x.t) })), dv: 'đơn', trong: 'Vùng đã trả lời hết.' }, ai: [] };
  },
  async tuan(X, o) {
    const T = await X.goi('GET /api/tuan', { q: /truoc/.test(o.a || '') ? { d: addDays_(X.now.date, -7) } : {} }), pt = v => v == null ? '–' : (v > 0 ? '+' : '') + String(v).replace('.', ',') + '%', c = v => v == null ? 'm' : v >= 0 ? 'x' : 'd', B = await maMap(X.env, X.H.staffNames, X.H.kvGet); if (T.st.b == null) return { t: 'Tuần này chưa có số Cuối ngày nào để so.' };
    const L = T.nv.filter(v => v.p != null).sort((a, b) => a.p - b.p);
    return { the: { t: 'SO SÁNH TUẦN', big: pt(T.st.p), sub: dm(T.w.from) + '–' + dm(T.w.to) + ': ' + r0(T.st.b) + ' tr/ngày (' + T.w.n + ' ngày có số)\n' + dm(T.p.from) + '–' + dm(T.p.to) + ': ' + (T.st.a == null ? 'chưa có số' : r0(T.st.a) + ' tr/ngày'), mood: T.st.p == null ? '' : T.st.p >= 0 ? 'tim' : T.st.p >= -10 ? 'lo' : 'gian', note: T.dem && T.dem.b ? 'Thi đua: đạt ' + T.dem.b.dat + '/' + T.dem.b.n + ' môn' + (T.dem.a ? ', tuần trước đó ' + T.dem.a.dat + '/' + T.dem.a.n : '') : '', rows: L.map(v => Object.assign(tenPic(X, B[v.ma] || v.ten), { v: pt(v.p), c: c(v.p), s: r0(v.a) + ' → ' + r0(v.b) + ' tr/ngày' })), trong: 'Chưa đủ số 2 tuần để so từng bạn.' }, ai: [] };
  },
  async gopy(X) {
    const L = await all(X.env, 'SELECT at,who,anon,cat,body,st FROM gopy ORDER BY id DESC LIMIT 60'), M = L.filter(g => !g.st), D = M.length ? M : L.slice(0, 5);
    return { the: { t: 'GÓP Ý', big: M.length ? M.length + ' mới' : 'Không có mới', sub: M.length ? 'Chưa trả lời' : L.length ? 'Mấy góp ý gần nhất ở dưới' : 'Chưa ai góp ý', rows: D.map(g => Object.assign(g.anon || !g.who ? { n: 'Ẩn danh' } : tenPic(X, g.who), { v: luc(X, g.at), c: g.st ? 'm' : 'v', s: ({ cv: 'Công việc', hh: 'Hàng hoá', kh: 'Khách hàng' }[g.cat] || 'App, khác') + ': ' + short(g.body, 90) })), dv: 'góp ý', trong: 'Chưa có góp ý nào.' }, ai: [] };
  }
};
export { hms, luc, lau, r0, dueTxt };
