// Bot LINE · lệnh xem số kiểu thẻ mới. Mỗi mục trong XEM trả {the: nội dung thẻ, ai: [tên cần tag], nd: việc cần làm (để nhắc / đòi giải trình), loi: {tên: dòng riêng}, kind, url} hoặc {t: câu chữ}.
// Số liệu luôn lấy từ app (X.goi gọi thẳng API trong app). KHÔNG đưa tên, SĐT khách vào nhóm.
import { addDays_, toMin_ } from '../gas/core.js';
import { getConfig_, readPosts_, daysRecs_, computeAlerts_ } from '../gas/staff.js';
import { rosterDay, caNow } from '../roster.js';
import { maMap } from '../dash.js';
import { dm, short, period, dueTxt } from './core.js';
import { vpLive } from './vp.js';
import { clsP } from './the.js';
import { tr, f1 } from './so.js';
import { PT, cuGio } from './pt.js';

const r0 = v => Math.round(+v || 0).toLocaleString('de-DE'), all = async (env, sql, ...a) => (await env.DB.prepare(sql).bind(...a).all()).results || [];
/** % chưa đủ thì không ghi 100% */
const pc = (a, b) => !(b > 0) ? null : a >= b ? Math.round(a / b * 100) : Math.floor(a / b * 100 + 1e-9);
const dmy = s => { const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s || ''); return m ? m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0') : ''; };
const hms = ms => { const d = new Date(ms + 252e5).toISOString(); return d.slice(11, 16); }, ngayMs = ms => new Date(ms + 252e5).toISOString().slice(0, 10);
const luc = (X, ms) => ngayMs(ms) === X.now.date ? hms(ms) : hms(ms) + ' ' + dm(ngayMs(ms));
const lau = p => (p = Math.round(p)) < 60 ? Math.max(1, p) + ' phút' : p < 2880 ? Math.floor(p / 60) + ' giờ' + (p % 60 && p < 600 ? ' ' + p % 60 + ' phút' : '') : Math.floor(p / 1440) + ' ngày';
export const tenPic = (X, n) => ({ n, pic: X.pic[n] || '' });
const dem = (n, t) => n + ' ' + t, APP = (l, u) => ({ l: l || 'Mở app', u });
const docs = async (env, paths) => { const o = {}; (await all(env, 'SELECT path,d FROM dash_doc WHERE del=0 AND (path IN (' + paths.map(() => '?').join(',') + ") OR (path>='nhanVien/' AND path<'nhanVien0'))", ...paths)).forEach(r => { try { o[r.path] = JSON.parse(r.d); } catch (e) {} }); return o; };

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
  const day = d === 'qua' ? addDays_(now.date, -1) : d === 'nay' ? now.date : d, nay = day === now.date; let nv = null, gio = '', st = null;
  const C = B.cuoiNgay, R = B.realtime, A = C && dmy(C.ngay) === day ? C : nay && R && dmy(R.ngay) === day ? R : null;
  if (A) { nv = Object.fromEntries((A.nv || []).map(x => [String(x.ma), x])); st = A.tongDT; gio = A === C ? 'Số cuối ngày' : 'Số lúc ' + (A.gio || '?'); }
  else if (!nay) { const W = await X.H.kvGet(env, 'wk:' + day); if (W && W.nv && Object.keys(W.nv).length) { nv = W.nv; st = W.st; gio = 'Số cuối ngày'; } }
  if (!nv) return { none: nay ? 'Hôm nay chưa có số. Up ảnh Realtime ở Số liệu trong app rồi hỏi lại.' : 'Ngày ' + dm(day) + ' không có số trong app.' };
  const ros = await rosterDay(env, day), ds = [];
  new Set(Object.keys(nv).concat(Object.keys(N))).forEach(m => {
    if (N[m] === undefined && D['nhanVien/' + m]) return;   // đã ẩn khỏi danh sách
    const x = nv[m], n = ten(m, x || N[m]), r = ros[M[m]], dt = +((x || {}).dt) || 0, lam = r && r.c === 'W'; if (!dt && !lam) return;
    const tg = tgM(N[m]), c = nay && r ? caNow(r.ranges, now.min) : null, chua = nay && !dt && c && c.in === 0 && /^vào ca/.test(c.t);
    ds.push({ n, ma: m, app: M[m] || '', dt, tg: tg == null ? null : tg / tong, p: tg == null ? null : pc(dt, tg / tong), chua: chua ? c.t : '', off: !lam && !!r });
  });
  const tgST = L.targetThang ? L.targetThang / tong : null;
  return { t: nay ? 'HÔM NAY' : d === 'qua' ? 'HÔM QUA ' + dm(day) : 'NGÀY ' + dm(day), gio, st: { dt: st, tg: tgST, p: pc(st, tgST) }, ds, day, cu: A && A !== C ? cuGio(A.gio, now) : '' };
}
const hut = x => x.tg == null ? '' : (x.dk != null ? x.dk : x.dt) >= x.tg ? 'vượt ' + r0((x.dk != null ? x.dk : x.dt) - x.tg) + ' tr' : 'thiếu ' + r0(x.tg - (x.dk != null ? x.dk : x.dt)) + ' tr';
const dongNV = (X, x, S) => Object.assign(tenPic(X, x.app || x.n), x.chua ? { v: 'chưa vào ca', c: 'm', s: x.chua } : { v: x.p == null ? '–' : x.p + '%', c: clsP(x.p), p: x.p, s: S.thang ? r0(x.dk) + (x.tg == null ? '' : '/' + r0(x.tg)) + ' tr' : r0(x.dt) + (x.tg == null ? ' tr' : '/' + r0(x.tg) + ' tr · ' + hut(x).replace(/ tr$/, '')) });
const seg = L => [L.filter(x => x.p != null && x.p < 80).length, L.filter(x => x.p >= 80 && x.p < 100).length, L.filter(x => x.p >= 100).length];

/** Lọc theo %: {d, op: '<' '>' 'bot' 'top' 'het', so} */
export async function loc(X, o) {
  const S = await soNV(X, o.d); if (S.none) return { t: S.none };
  const co = S.ds.filter(x => !x.chua && x.p != null).sort((a, b) => a.p - b.p || a.dt - b.dt), xuoi = o.op === '>' || o.op === 'top'; let L = co;
  if (o.op === '<') L = co.filter(x => x.p < o.so); if (o.op === '>') L = co.filter(x => x.p >= o.so).reverse(); if (o.op === 'bot') L = co.slice(0, o.so); if (o.op === 'top') L = co.slice(-o.so).reverse();
  const nhan = { '<': 'DƯỚI ' + o.so + '%', '>': 'TỪ ' + o.so + '%', bot: L.length > 1 ? L.length + ' BẠN THẤP NHẤT' : 'THẤP NHẤT', top: L.length > 1 ? 'TOP ' + L.length : 'CAO NHẤT', het: 'DOANH THU' }[o.op], chua = o.op === '<' || o.op === 'het' ? S.ds.filter(x => x.chua) : [];
  const xanh = o.op === '<' && !L.length, low = o.op === 'het' ? S.st.p : L.length ? L[0].p : null, bot = o.op === 'bot' || o.op === '<', big = o.op === 'het' && S.st.dt != null ? (S.st.p != null ? S.st.p + '%' : r0(S.st.dt) + ' tr') : xanh ? 'Không ai' : L.length === 1 && o.op !== '<' && o.op !== '>' ? L[0].n : L.length + ' bạn';
  const ai = L.filter(x => x.app && (o.op !== 'het' || x.p < 100)).map(x => x.app);
  return {
    the: { t: S.t + ' · ' + nhan, big, sub: (o.op === 'het' && S.st.dt != null ? r0(S.st.dt) + (S.st.tg ? ' / ' + r0(S.st.tg) : '') + ' tr · ' : '') + S.gio, xanh: xanh || (xuoi && L.length > 0 && L[0].p >= 100), mood: xanh || (xuoi && L.length && L[0].p >= 100) ? 'tim' : low == null ? '' : low >= 100 ? 'tim' : low >= 80 ? 'lo' : 'gian', seg: seg(co),
      rows: (xanh ? co.slice().reverse().filter(x => x.p >= 100) : L).map((x, i) => Object.assign(dongNV(X, x, S), xuoi || xanh ? { hang: i + 1 } : {})).concat(chua.map(x => dongNV(X, x, S))), trong: 'Chưa có bạn nào.', canh: S.cu || '',
      btns: [bot && L.length ? { l: 'Hỏi lý do', h: 'yêu cầu giải trình' } : { l: S.thang ? 'Ai dưới 80%?' : 'Ai chưa đạt?', h: S.thang ? 'tháng này ai dưới 80%' : 'ai chưa đạt target hôm nay' }, S.thang ? { l: 'Hôm nay', h: 'doanh số hôm nay' } : { l: 'Cả tháng', h: 'doanh số tháng này' }] },
    ai, cau: o.op === 'het' ? 'Chưa đạt target' + (S.thang ? ' tháng (theo dự kiến)' : ' ngày') + ', cố lên nhé.' : o.op === '<' ? 'Doanh thu ' + S.t.toLowerCase() + ' dưới ' + o.so + '%.' : xuoi ? 'Làm tốt lắm.' : '', nd: 'doanh thu ' + S.t.toLowerCase() + (o.op === '<' ? ' dưới ' + o.so + '%' : ' còn thấp'), kq: L, loi: Object.fromEntries(L.filter(x => x.app).map(x => [x.app, (S.thang ? 'dự kiến ' : '') + x.p + '%, ' + hut(x)])), chu: S.st.dt == null ? '' : (S.thang ? 'Tháng này' : S.t === 'HÔM NAY' ? 'Hôm nay' : S.t[0] + S.t.slice(1).toLowerCase()) + ' bán ' + r0(S.st.dt) + ' tr' + (S.st.p == null ? '' : ', ' + (S.thang ? 'dự kiến ' : 'đạt ') + S.st.p + '%') + ' (target ' + r0(S.st.tg) + ' tr).\n' + S.gio + '.' + (S.cu ? ' ' + S.cu : ''), kind: 'msg', url: '/#db'
  };
}
/** Thi đua 1 môn theo từng NV (bảng Chi Tiết NV trên Dashboard) */
export async function mon(X, o) {
  const r = await X.env.DB.prepare("SELECT d FROM dash_doc WHERE path='meta/chiTietNV' AND del=0").first().catch(() => null), C = r ? JSON.parse(r.d) : null, T = (C && C.mons) || [], g = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(), q = g(o.mon);
  if (!T.length) return { t: 'Chưa có bảng thi đua từng nhân viên trong Số liệu.' };
  const ten = T.map(m => typeof m === 'string' ? m : m.ten || m.n || ''), i = [t => g(t) === q, t => g(t).indexOf(q) >= 0, t => q.split(' ').every(w => g(t).split(' ').indexOf(w) >= 0)].reduce((a, f) => a >= 0 ? a : ten.findIndex(f), -1);
  if (i < 0) return { t: 'Không thấy môn "' + o.mon + '". Các môn: ' + ten.join(', ') + '.' };
  const M = await maMap(X.env, X.H.staffNames, X.H.kvGet), ds = (C.nv || []).map(v => ({ app: M[String(v.ma)] || '', n: String(v.ten || '').split(/\s+/).pop(), p: v.dk && v.dk[i] != null ? Math.floor(+v.dk[i]) : 0, b: v.kq && v.kq[i] != null ? +v.kq[i] : 0, tg: v.tgm && v.tgm[i] })).sort((a, b) => a.p - b.p), L = o.op === '>' ? ds.filter(x => x.p >= o.so).reverse() : ds.filter(x => x.p < o.so);
  return { the: { t: 'THI ĐUA · ' + ten[i], big: L.length ? L.length + ' bạn' : 'Không ai', sub: (o.op === '>' ? 'từ ' + o.so + '%' : o.so <= 1 ? 'còn 0%' : 'dưới ' + o.so + '%') + ' · dự kiến tháng' + (C.denHetNgay ? ', số đến ' + C.denHetNgay : ''), xanh: o.op !== '>' && !L.length, mood: o.op === '>' || !L.length ? 'tim' : L[0].p < 80 ? 'gian' : 'lo', seg: seg(ds), rows: L.map(x => Object.assign(tenPic(X, x.app || x.n), { v: x.p + '%', c: clsP(x.p), p: x.p, s: 'Đã bán ' + f1(x.b).replace(/,0$/, '') + (x.tg ? ' / ' + f1(x.tg).replace(/,0$/, '') : '') })), btns: [{ l: 'Hỏi lý do', h: 'yêu cầu giải trình' }, { l: 'Chi tiết', h: 'thi đua chi tiết' }] },
    ai: L.map(x => x.app).filter(Boolean), nd: 'thi đua ' + ten[i] + (o.so <= 1 ? ' còn 0%' : ' chưa đạt'), url: '/#db' };
}
/** Nói trống tên môn ("Sim + Vas sao rồi e"): cả câu chỉ có tên 1 môn + chữ hỏi thì ra môn đó, còn chữ khác thì thôi */
export async function timMon(X, cau) {
  const g = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9% ]/g, ' ').replace(/\s+/g, ' ').trim(), W = g(cau).split(' ').filter(Boolean); if (!W.length || W.length > 12) return null;
  const r = await X.env.DB.prepare("SELECT d FROM dash_doc WHERE path='meta/chiTietNV' AND del=0").first().catch(() => null), T = r ? (JSON.parse(r.d).mons || []) : []; let hit = null;
  T.forEach(m => { const ten = typeof m === 'string' ? m : m.ten || ''; [ten].concat(ten.split(/[,/&()]/)).forEach(p => { const w = g(p).split(' ').filter(Boolean); if (w.length && w.join('').length > 2 && w.every(x => W.indexOf(x) >= 0) && (!hit || w.length > hit.w.length)) hit = { ten, w }; }); }); if (!hit) return null;
  const con = W.filter(x => hit.w.indexOf(x) < 0).join(' ').replace(/\b(hang|mon|thi dua|nganh|sao|roi|the nao|nhu nao|ra|ai|ban nao|nhung|chua|dat|con|dang|duoc|ban|bao nhieu|may|toi dau|hom nay|thang nay|thang|luy ke|nay|xem|cho|cua|minh|st|sieu thi|nv|nhan vien|anh|chi|em|e|a|vay|the|nhe|nha|nhi|bot|oi|thap|yeu|duoi|tren|phan tram|\d+%?)\b/g, '').replace(/[% ]/g, ''); if (con) return null;
  const z = /(\d{1,3})\s*%/.exec(cau); return { k: 'mon', mon: hit.ten, op: '<', so: z ? +z[1] || 1 : 100 };
}
/** Thẻ 1 người: vòng tròn % hôm nay + 4 ô */
export async function nguoi(X, n) {
  const { env, now } = X, S = await soNV(X, 'nay'), K = await X.H.B4._nv(env, n).catch(() => null), ros = (await rosterDay(env, now.date))[n], x = (S.ds || []).find(y => y.app === n), vp = (await vpLive(X, now.date.slice(0, 7) + '-01')).filter(v => v.staff === n && v.date.slice(0, 7) === now.date.slice(0, 7) && v.type !== 'nhac').length, W = await viecNo(X, n);
  const ca = X.caTxt(ros), pt = K && K.tg ? pc(K.dk, K.tg) : null, co = x && !x.chua && x.p != null, t = co ? r0(x.dt) + ' / ' + r0(x.tg) + ' tr · ' + hut(x) : S.none ? 'Hôm nay chưa có số' : x && x.chua ? x.chua : ros && ros.c === 'OFF' ? 'Hôm nay nghỉ' : 'Hôm nay chưa có doanh thu';
  return { the: { t: ('HÔM NAY · ' + (ros ? ca : 'chưa có lịch')).toUpperCase(), big: n, sub: t, ring: { p: co ? x.p : 0, c: co ? clsP(x.p) : 'v' }, o: [[pt == null ? '–' : pt + '%', 'Dự kiến tháng', clsP(pt)], [K && K.td ? K.td.dat + '/' + K.td.n : '–', 'Môn thi đua đạt', K && K.td ? (K.td.dat / K.td.n >= 0.5 ? 'x' : K.td.dat / K.td.n >= 0.33 ? 'v' : 'd') : 'm'], [String(vp), 'Lỗi tháng này', vp ? 'd' : 'x'], [String(W.length), 'Việc còn nợ', W.length ? 'v' : 'x']],
    note: W.length ? 'Còn nợ: ' + W.slice(0, 3).join(' · ') + (W.length > 3 ? '…' : '') : '', canh: S.cu || '', btns: [{ l: 'Lịch tuần', h: 'lịch ' + n + ' tuần này' }, { l: 'Hồ sơ', h: 'hồ sơ ' + n }] }, ai: [n], nd: 'số bán hôm nay', loi: { [n]: co ? 'hôm nay ' + x.p + '%, ' + hut(x) : '' } };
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
  const tiep = ['sang', 'chieu', 'vesinh', 'tiktok'].filter(k => toMin_(cfg.tasks[k].deadline) > X.now.min).map(k => { const w = cfg.staff.filter(n => !(recs[n] && (recs[n].nghi || k === 'vesinh' && recs[n].stk))), c = w.filter(n => !(recs[n] && recs[n][k] && !((recs[n][k].missing || []).length))); return { k, l: cfg.tasks[k].label, dl: cfg.tasks[k].deadline, n: w.length, chua: c }; });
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

export const XEM = {
  ...PT,
  async homnay(X) {
    const { env, now } = X, t = Date.now(), R = [], add = (i, n, v, s, h, c) => R.push({ i, n, v: String(v), s, h, c: c || 'd' });
    const V = await treViec(X); if (V.tre.length) add('V', 'Việc trễ', V.tre.reduce((s, x) => s + x.ds.length, 0), V.tre.map(x => x.l + ': ' + x.ds.map(y => y.name).join(', ')).join(' · '), 'ai trễ việc');
    const T = await X.H.kvGet(env, 'cvql_tien'), H = (T && T.holders) || []; if (H.length) add('đ', 'NV giữ tiền', tr(H.reduce((s, h) => s + (+h.amt || 0), 0)), H.map(h => (h.app || String(h.name).split(/\s+/).pop()) + ' ' + tr(h.amt)).join(' · '), 'ai giữ tiền', 'v');
    const cn = await all(env, "SELECT nv,nvt,no,han,st,het FROM cn_don WHERE st='mo' AND het=0"), q = cn.filter(d => cnQua(d, t)); if (cn.length) add('N', 'Công nợ', cn.length + ' đơn', tr(cn.reduce((s, d) => s + d.no, 0)) + (q.length ? ' · ' + q.length + ' đơn quá 24 giờ: ' + [...new Set(q.map(d => d.nv || d.nvt || 'chưa rõ NV'))].join(', ') : ''), 'công nợ', q.length ? 'd' : 'v');
    const D = await X.H.kvGet(env, 'cvql_don'), dl = D && ngayMs(D.at) === now.date ? D.list || [] : []; if (dl.length) add('G', 'Đơn chưa gán', dl.length, 'Quét lúc ' + hms(D.at), 'đơn chưa gán');
    const k = (await all(env, "SELECT wait_since w FROM chat_conv WHERE wait_since>0 AND st='open' ORDER BY wait_since").catch(() => [])); if (k.length) add('K', 'Khách chờ trả lời', k.length, 'Lâu nhất ' + lau((t - k[0].w) / 6e4), 'khách chờ', t - k[0].w > 9e5 ? 'd' : 'v');
    const O = await cho(env), kn = (await all(env, "SELECT COUNT(*) n FROM vp_kn WHERE st='cho'"))[0].n; if (O.length || kn) add('D', 'Đơn chờ duyệt', O.length + kn, [O.length ? O.length + ' xin OFF' : '', kn ? kn + ' khiếu nại' : ''].filter(Boolean).join(' · '), 'chờ duyệt', 'v');
    const qs = (await all(env, "SELECT st,COUNT(*) n FROM qst_gd WHERE st IN ('duyet','chi') GROUP BY st").catch(() => [])); if (qs.length) add('Q', 'Quỹ siêu thị', qs.reduce((s, x) => s + x.n, 0), qs.map(x => x.n + (x.st === 'duyet' ? ' khoản chờ duyệt' : ' khoản chờ chi')).join(' · '), 'quỹ siêu thị', 'v');
    const G = await all(env, "SELECT COUNT(*) n FROM line_viec WHERE done=0 AND due<?", now.date + ' ' + now.hm); if (G[0].n) add('B', 'Việc giao quá hạn', G[0].n, '', 'việc đã giao');
    const do_ = R.filter(r => r.c === 'd').length;
    return { the: { t: 'HÔM NAY · CẦN XỬ LÝ', big: R.length ? R.length + ' mục' : 'Không có gì', sub: 'Lúc ' + now.hm + (R.length ? ' · bấm từng dòng để xem' : ' · mọi việc đã xong'), xanh: !R.length, mood: do_ ? 'gian' : R.length ? 'lo' : 'tim', rows: R, dv: 'mục', trong: 'Không có việc trễ, tiền giữ, công nợ hay khách chờ.', btns: [{ l: 'Doanh số', h: 'doanh số hôm nay' }, APP()] }, ai: [] };
  },
  async quy(X, o) {
    const T = (await X.goi('GET /api/cvql/quy')).tien; if (!T) return { t: 'Chưa có số kiểm quỹ. Gõ "quét lại tiền" để máy CVQL kiểm.' };
    let L = (T.holders || []).slice().sort((a, b) => b.amt - a.amt); if (o.ten) L = L.filter(h => o.ten.indexOf(h.app) >= 0);
    if (o.ten && !L.length) return { t: o.ten.join(', ') + ' không giữ tiền (kiểm lúc ' + luc(X, T.at) + ').', nguoi: o.ten };
    const s = L.reduce((a, h) => a + (+h.amt || 0), 0), het = h => h.ca && h.ca.in === 0;
    return { the: { t: 'KIỂM QUỸ · NV GIỮ TIỀN', big: L.length ? tr(s) : 'Không ai giữ', sub: (L.length ? L.length + ' bạn · ' : '') + 'kiểm lúc ' + luc(X, T.at), xanh: !L.length, mood: !L.length ? 'tim' : L.some(het) ? 'gian' : 'lo', rows: L.map(h => Object.assign(tenPic(X, h.app || String(h.name || '').split(/\s+/).pop()), { v: tr(h.amt), c: het(h) ? 'd' : 'v', s: h.ca && h.ca.t ? (h.ca.in ? 'Trong ca, ' : '') + h.ca.t + (het(h) ? ' mà còn giữ tiền' : '') : 'Chưa có lịch' })), trong: 'Mọi người đã nộp hết tiền.', btns: L.length ? [{ l: 'Nhắc nộp', h: 'nhắc nộp tiền' }, { l: 'Quét lại', h: 'quét lại tiền' }] : [{ l: 'Quét lại', h: 'quét lại tiền' }, APP('Mở app', '/#quy')] },
      ai: L.map(h => h.app).filter(Boolean), nd: 'nộp tiền quỹ', loi: Object.fromEntries(L.filter(h => h.app).map(h => [h.app, 'đang giữ ' + tr(h.amt)])), kind: 'quy', url: '/#quy' };
  },
  async congno(X, o) {
    const R = await X.goi('GET /api/cn'), t = Date.now(); let L = R.ds.filter(d => d.st === 'mo' && !d.het); const cho = R.ds.length - L.length; if (o.ten) L = L.filter(d => o.ten.indexOf(d.nv) >= 0);
    L.sort((a, b) => a.han - b.han); const s = L.reduce((a, d) => a + d.no, 0), qua = L.filter(d => cnQua(d, t)), P = {}; L.forEach(d => { if (d.nv) (P[d.nv] = P[d.nv] || []).push(d); });
    return { the: { t: 'CÔNG NỢ' + (o.ten ? ' · ' + o.ten.join(', ') : ''), big: L.length ? tr(s) : 'Không còn nợ', sub: (L.length ? L.length + ' đơn' + (qua.length ? ' · ' + qua.length + ' đơn quá 24 giờ' : '') : 'Không đơn nào chưa thu') + (R.tieu ? '\n' + short(R.tieu, 60) : ''), xanh: !L.length, mood: !L.length ? 'tim' : qua.length ? 'gian' : 'lo', rows: L.map(d => Object.assign(tenPic(X, d.nv || d.nvt || 'Chưa rõ NV'), { v: tr(d.no), c: cnQua(d, t) ? 'd' : 'v', s: '…' + d.mdh.slice(-6) + ' · ' + (cnQua(d, t) ? 'quá hạn ' + lau((t - d.han) / 6e4) : 'còn ' + lau((d.han - t) / 6e4)) })), dv: 'đơn', trong: cho ? cho + ' đơn đã nộp bill, chờ sheet cập nhật.' : 'Đã thu đủ tiền các đơn.', btns: L.length ? [{ l: 'Nhắc thu nợ', h: 'nhắc công nợ' }, APP('Mở app', '/#cn')] : [APP('Mở app', '/#cn')] },
      ai: Object.keys(P), nd: 'thu tiền và nộp bill công nợ', loi: Object.fromEntries(Object.keys(P).map(n => [n, P[n].length + ' đơn, ' + tr(P[n].reduce((a, d) => a + d.no, 0))])), kind: 'cn', url: '/#cn', api: ten => X.goi('POST /api/cn/nhac', { body: { nv: ten }, who: X.quyen }) };
  },
  async quyst(X) {
    const Q = await X.goi('GET /api/qst'), ST = { cho: 'chờ duyệt', duyet: 'chờ duyệt', chi: 'chờ chi', ung: 'chưa nộp hoá đơn', hd: 'chờ quyết toán', no: 'còn nợ quỹ', nop: 'chờ xác nhận nộp' }, L = Q.mo || [], tre = L.filter(g => g.tre);
    return { the: { t: 'QUỸ SIÊU THỊ', big: r0(Q.du) + 'đ', sub: 'Số dư lúc ' + X.now.hm + '\nTháng này thu ' + tr(Q.bc.thu) + ', chi ' + tr(Q.bc.chi), rows: L.map(g => Object.assign(tenPic(X, g.nv || g.ten || 'Khoản thu'), { v: tr(g.tien), c: g.tre ? 'd' : 'n', s: (g.nd || g.muc) + ' · ' + (g.viec || ST[g.st] || '') })), dv: 'khoản', trong: 'Không có khoản nào đang chờ.', btns: [APP('Mở Quỹ ST', '/#qst')] }, ai: [...new Set(tre.map(g => g.nv).filter(Boolean))], nd: 'nộp quỹ / hoá đơn đã trễ', kind: 'qst', url: '/#qst' };
  },
  async don(X) {
    const D = await X.H.kvGet(X.env, 'cvql_don'), L = (D && D.list) || []; if (!D) return { t: 'Chưa có danh sách đơn từ máy CVQL.' };
    const M = await maMap(X.env, X.H.staffNames, X.H.kvGet), ros = await rosterDay(X.env, X.now.date), ca = (D.staff || []).map(s => M[s.code] || String(s.name).split(/\s+/).pop()).filter(n => !ros[n] || (caNow(ros[n].ranges, X.now.min) || {}).in);
    return { the: { t: 'ĐƠN GIAO CHƯA GÁN', big: L.length ? L.length + ' đơn' : 'Không có', sub: 'Quét lúc ' + luc(X, D.at), xanh: !L.length, mood: L.length ? 'lo' : 'tim', note: ca.length && L.length ? 'Đang trong ca: ' + ca.join(', ') : '', rows: L.map(d => ({ n: '…' + d.code.slice(-6), i: 'G', v: d.gio || '', c: 'v', s: d.nvb ? 'NV bán: ' + d.nvb : 'Chưa rõ NV bán' })), dv: 'đơn', trong: 'Mọi đơn đã có người giao.', btns: [{ l: 'Quét lại', h: 'quét lại đơn' }, APP('Mở app', '/#cvql')] }, them: L.length ? 'Gán: "@Bot gán ' + L[0].code.slice(-6) + ' cho ' + (ca[0] || 'Vũ') + '"' : '', ai: [] };
  },
  async realtime(X) { return loc(X, { d: 'nay', op: 'het' }); },
  async cuoingay(X) { const S = await loc(X, { d: 'nay', op: 'het' }); return S; },
  async doso(X) { return loc(X, { d: 'thang', op: 'het' }); },
  async event(X) {
    const E = await X.goi('GET /api/ev'); if (E.none) return { t: 'Chưa có Event nào đang chạy.' };
    const R = E.rt && !E.rt.none ? E.rt : null, M = await maMap(X.env, X.H.staffNames, X.H.kvGet), L = ((R && R.nv) || []).slice().sort((a, b) => (a.p == null ? 999 : a.p) - (b.p == null ? 999 : b.p)), thap = L.filter(v => v.p != null && v.p < 100);
    return { the: { t: 'EVENT · ' + E.cfg.name, big: (E.p == null ? '–' : E.p + '%'), sub: r0(E.done) + ' / ' + r0(E.cfg.tg) + ' tr · ' + (E.sap ? 'chưa bắt đầu' : E.het ? 'đã kết thúc' : 'còn ' + E.conNgay + ' ngày') + (E.pDk != null ? '\nDự kiến ' + E.pDk + '%' : ''), mood: E.pDk == null ? '' : E.pDk >= 100 ? 'tim' : E.pDk >= 80 ? 'lo' : 'gian', note: R ? 'Hôm nay ' + r0(R.st) + ' / ' + r0(R.can) + ' tr (' + (R.p == null ? '–' : R.p + '%') + '), số lúc ' + (R.gio || '?') : E.today ? 'Hôm nay cần ' + r0(E.today.can) + ' tr, chưa có số Realtime' : '', rows: L.map(v => Object.assign(tenPic(X, M[String(v.ma)] || v.ten), { v: v.p == null ? '–' : v.p + '%', c: clsP(v.p), p: v.p, s: r0(v.dt) + (v.tg == null ? '' : ' / ' + r0(v.tg)) + ' tr' })), trong: 'Chưa có số từng nhân viên hôm nay.', btns: [{ l: 'Doanh số', h: 'doanh số hôm nay' }, APP('Mở Số liệu', '/#db')] },
      ai: thap.map(v => M[String(v.ma)]).filter(Boolean), cau: 'Chưa đạt target Event hôm nay, cố lên nhé.', nd: 'target Event hôm nay', url: '/#db' };
  },
  async pg(X) {
    const P = await X.H.PGS.overview(X.env), D = {}; (await all(X.env, 'SELECT pg, COUNT(DISTINCT ma) n, COALESCE(SUM(gia),0) g FROM pg_don WHERE day=? GROUP BY pg', X.now.date)).forEach(r => { D[r.pg] = r; });
    return { the: { t: 'PG HÔM NAY', big: tr(P.tien), sub: P.don + ' đơn · ' + P.ca + ' PG có ca · lúc ' + X.now.hm, mood: P.chua.length ? 'lo' : P.ca ? 'tim' : '', rows: P.chua.map(n => Object.assign(tenPic(X, n), { v: 'chưa có đơn', c: 'd' })).concat(Object.values(D).sort((a, b) => b.g - a.g).map(r => Object.assign(tenPic(X, r.pg), { v: tr(r.g), c: 'x', s: r.n + ' đơn' }))), trong: 'Hôm nay không có PG nào.', btns: [P.chua.length ? { l: 'Nhắc nhập đơn', h: 'nhắc PG' } : APP('Mở app', '/#bh'), { l: 'Cần xử lý', h: 'có gì cần xử lý' }] }, ai: P.chua, nd: 'nhập đơn bán hôm nay', kind: 'pgs', url: '/#bh' };
  },
  async khach(X) {
    const L = (await all(X.env, "SELECT src,wait_since,assignee FROM chat_conv WHERE wait_since>0 AND st='open' ORDER BY wait_since LIMIT 60")), t = Date.now(), du = L.length ? await X.H.CHATDUTY(X.env) : [];
    return { the: { t: 'KHÁCH CHỜ TRẢ LỜI', big: L.length ? L.length + ' khách' : 'Không ai chờ', sub: L.length ? 'Lâu nhất ' + lau((t - L[0].wait_since) / 6e4) : 'Lúc ' + X.now.hm, xanh: !L.length, mood: !L.length ? 'tim' : t - L[0].wait_since > 9e5 ? 'gian' : 'lo', rows: L.map(c => ({ n: c.src === 'zl' ? 'Zalo' : 'Facebook', i: c.src === 'zl' ? 'Z' : 'F', v: lau((t - c.wait_since) / 6e4), c: t - c.wait_since > 9e5 ? 'd' : 'v', s: c.assignee ? c.assignee + ' đang giữ' : 'Chưa ai nhận' })), dv: 'khách', trong: 'Đã trả lời hết khách.', btns: [APP('Mở Tin nhắn', '/#chat')] }, ai: [...new Set(L.map(c => c.assignee || '').filter(Boolean).concat(L.some(c => !c.assignee) ? du : []))].filter(n => X.staff.indexOf(n) >= 0), cau: 'Vào Tin nhắn trả lời khách giúp nhé.', nd: 'trả lời khách nhắn tin', kind: 'chat', url: '/#chat' };
  },
  async cuoica(X) {
    const C = await X.H.CCA._mini(X.env, { level: 2, role: 'admin', name: 'ADMIN' }); if (!C || !C.bang.length) return { t: 'Hôm nay không có bảng Cuối ca nào.' };
    const L = C.bang, g = L.filter(b => b.gui).length, tre = L.filter(b => b.tre);
    return { the: { t: 'CUỐI CA', big: g + '/' + L.length + ' bảng đã gửi', sub: 'Lúc ' + X.now.hm + (C.xem ? ' · ' + C.xem + ' ảnh cần xem' : ''), xanh: g === L.length, mood: g === L.length ? 'tim' : tre.length ? 'gian' : '', rows: L.map(b => ({ n: b.t, v: b.gui ? 'đã gửi ' + hms(b.gui) : b.x + '/' + b.n, c: b.gui ? 'x' : b.tre ? 'd' : 'n', p: b.gui ? 100 : b.n ? b.x / b.n * 100 : 0, s: (b.ng.join(', ') || 'chưa có người') + (b.gui ? '' : ' · hạn ' + b.han) })), dv: 'bảng', btns: [tre.length ? { l: 'Nhắc gửi', h: 'nhắc cuối ca' } : { l: 'Cần xử lý', h: 'có gì cần xử lý' }, APP('Mở app', '/#chotca')] }, ai: [...new Set((tre.length ? tre : []).flatMap(b => b.ng))], nd: 'gửi bảng Cuối ca', kind: 'cca', url: '/#chotca' };
  },
  async kiemke(X, o) {
    const K = (await X.goi('GET /api/kk')).ky; if (!K.length) return { t: 'Không có kỳ kiểm kê nào đang chạy.' };
    const P = {}; K.forEach(k => (k.chia || []).forEach(c => { const n = c.nv || 'Chưa chia', p = P[n] = P[n] || { n: 0, x: 0 }; p.n++; if (c.xong) p.x++; })); const t = K.reduce((s, k) => s + k.t, 0), x = K.reduce((s, k) => s + k.x, 0), han = Math.min(...K.map(k => k.han)), qua = Date.now() > han, L = Object.keys(P).filter(n => !o.ten || o.ten.indexOf(n) >= 0).sort((a, b) => P[a].x / P[a].n - P[b].x / P[b].n), con = L.filter(n => P[n].x < P[n].n && n !== 'Chưa chia');
    return { the: { t: 'KIỂM KÊ', big: x + '/' + t + ' nhóm', sub: (x === t ? 'Đã xong hết' : (qua ? 'Đã quá hạn ' : 'Hạn ') + luc(X, han)), xanh: x === t, mood: x === t ? 'tim' : qua ? 'gian' : '', rows: L.map(n => Object.assign(tenPic(X, n), { v: P[n].x + '/' + P[n].n, c: P[n].x === P[n].n ? 'x' : qua ? 'd' : 'v', p: P[n].x / P[n].n * 100 })), btns: [{ l: 'Nhắc kiểm kê', h: 'nhắc kiểm kê' }, APP('Mở app', '/#kk')] }, ai: con, nd: 'kiểm kê nhóm còn lại', loi: Object.fromEntries(con.map(n => [n, 'còn ' + (P[n].n - P[n].x) + ' nhóm'])), kind: 'kk', url: '/#kk' };
  },
  async toroi(X) {
    const T = await X.H.toroiToday(X.env); if (!T) return { t: 'Tờ rơi chưa có dữ liệu.' };
    return { the: { t: 'TỜ RƠI HÔM NAY', big: T.route + ' tuyến xong', sub: 'Lúc ' + X.now.hm, o: [[String(T.ppl), 'Người có phát', T.ppl ? 'x' : 'm'], [String(T.photo), 'Ảnh đã nộp', 'n'], [String(T.rs), 'Roadshow xong', 'n'], [String(T.dup), 'Ảnh trùng', T.dup ? 'd' : 'x']], btns: [APP('Mở Tờ rơi', '/#tr=ks')] }, ai: [] };
  },
  async vpp(X) {
    const V = await X.goi('GET /api/vpp'), S = {}; (V.sp || []).forEach(s => { S[s.id] = s; }); const L = ((V.don && V.don.ct) || []).filter(c => c.sl > 0 && S[c.sp]), s = L.reduce((a, c) => a + c.sl * S[c.sp].gia, 0), cho = (V.cu || []).filter(d => d.st === 'dat').length;
    return { the: { t: 'ĐẶT VPP', big: L.length ? r0(s) + 'đ' : 'Đơn trống', sub: (L.length ? L.length + ' món đang gom' : 'Chưa ai đặt món nào') + (cho ? ' · ' + cho + ' đơn chờ nhận hàng' : ''), rows: L.map(c => ({ n: S[c.sp].ten, i: String(c.sl), v: tr(c.sl * S[c.sp].gia), c: 'n', s: c.sl + ' ' + S[c.sp].dvt + (c.by ? ' · ' + c.by : '') })), dv: 'món', trong: 'Chưa có món nào trong đơn.', btns: [APP('Mở Đặt VPP', '/#vpp')] }, ai: [] };
  },
  async camket(X, o) {
    const K = await X.goi('GET /api/ck'); if (!K.chay || !(K.ds || []).length) return { t: K.chay ? 'Kỳ này không có bạn nào phải cam kết.' : 'Cam kết bắt đầu chạy từ ' + dm(K.tu) + '/' + K.tu.slice(0, 4) + '.' };
    const ST = { cho: ['chưa gửi', 'd'], gui: ['đã gửi', 'x'], dat: ['đạt', 'x'], truot: ['chưa đạt', 'd'], mien: ['miễn', 'm'] }, L = K.ds.filter(r => !o.ten || o.ten.indexOf(r.nv) >= 0), ch = L.filter(r => r.st === 'cho');
    return { the: { t: 'CAM KẾT · ' + K.t, big: L.length + ' bạn', sub: ch.length ? ch.length + ' bạn chưa gửi' : 'Đã gửi đủ', mood: ch.length ? 'lo' : '', rows: L.map(r => { const s = ST[r.st] || [r.st, 'n']; return Object.assign(tenPic(X, r.nv), { v: s[0], c: s[1], s: [r.dt ? 'Doanh thu ' + r0(r.dt) + ' tr' : '', (r.mon || []).length ? r.mon.map(m => m.n || m.t).join(', ') : ''].filter(Boolean).join(' · ') }); }), btns: [ch.length ? { l: 'Nhắc gửi', h: 'nhắc cam kết' } : { l: 'Cần xử lý', h: 'có gì cần xử lý' }, APP('Mở app', '/#camket')] }, ai: ch.map(r => r.nv), nd: 'gửi cam kết', kind: 'ck', url: '/#camket' };
  },
  async chuyencan(X, o) {
    const C = await X.goi('GET /api/cc', { q: { p: 'm' } }), L = C.list.filter(s => !o.ten || o.ten.indexOf(s.n) >= 0).slice().sort((a, b) => a.score - b.score);
    return { the: { t: 'CHUYÊN CẦN · ' + C.label, big: L.length ? Math.round(L.reduce((s, x) => s + x.score, 0) / L.length) + ' điểm' : 'Chưa có', sub: L.length > 1 ? 'Trung bình ' + L.length + ' bạn, thấp nhất ở trên' : '', rows: L.map(s => Object.assign(tenPic(X, s.n), { v: String(s.score), c: s.score >= 90 ? 'x' : s.score >= 70 ? 'v' : 'd', p: s.score, s: s.ok + '/' + s.need + ' việc đúng hạn' + (s.late ? ' · ' + s.late + ' trễ' : '') + (s.miss ? ' · ' + s.miss + ' bỏ' : '') + (s.vp ? ' · ' + s.vp + ' lỗi' : '') })), btns: [{ l: 'Sổ vi phạm', h: 'sổ vi phạm' }, APP('Mở Số liệu', '/#cc')] }, ai: L.filter(s => s.score < 70).map(s => s.n), cau: 'Chuyên cần tháng này dưới 70 điểm.', nd: 'chuyên cần tháng này', url: '/#cc' };
  },
  async baocao(X) {
    const V = await treViec(X), P = {}; V.tre.forEach(t => t.ds.forEach(x => { (P[x.name] = P[x.name] || []).push(t.l + (/thiếu/.test(x.note) ? ' (' + x.note + ')' : '')); })); const L = Object.keys(P).sort((a, b) => P[b].length - P[a].length), s = V.tiep[0];
    return { the: { t: 'VIỆC HẰNG NGÀY', big: L.length ? L.length + ' bạn trễ' : 'Không ai trễ', sub: 'Lúc ' + X.now.hm, xanh: !L.length, mood: L.length ? 'gian' : 'tim', note: V.tiep.map(t => t.l + ' (hạn ' + t.dl + '): còn ' + t.chua.length + '/' + t.n + ' bạn').join('\n'), rows: L.map(n => Object.assign(tenPic(X, n), { v: P[n].length + ' việc', c: 'd', s: P[n].join(' · ') })), trong: 'Chưa có việc nào quá hạn.', btns: [{ l: 'Nhắc làm việc', h: 'nhắc việc trễ' }, { l: 'Bảng chi tiết', h: 'bảng việc hằng ngày' }] },
      ai: L, nd: 'làm bù việc đã trễ', loi: Object.fromEntries(L.map(n => [n, P[n].join(', ')])), kind: 'rem', url: '/#cv', sau: s ? { l: s.l, ds: s.chua } : null };
  },
  async vipham(X, o) {
    const P = period(o.a, X.now.date, 'thang') || period('thang', X.now.date), V = (await vpLive(X, P.from)).filter(v => v.date >= P.from && v.date <= P.to), B = {}; V.forEach(v => { const b = B[v.staff] = B[v.staff] || { l: 0, n: 0, ct: [] }; if (v.type === 'nhac') b.n++; else b.l++; b.ct.push(v); });
    const L = Object.keys(B).sort((a, b) => B[b].l - B[a].l || B[b].n - B[a].n), loi = V.filter(v => v.type !== 'nhac').length;
    return { the: { t: 'VI PHẠM · ' + P.label.toUpperCase(), big: V.length ? loi + ' lỗi' : 'Không có', sub: V.length ? L.length + ' bạn' + (V.length > loi ? ' · ' + (V.length - loi) + ' nhắc nhở' : '') : 'Chưa ai bị ghi nhận', xanh: !V.length, mood: loi ? 'gian' : V.length ? 'lo' : 'tim', rows: L.map(n => { const x = B[n].ct[B[n].ct.length - 1]; return Object.assign(tenPic(X, n), { v: B[n].l ? B[n].l + ' lỗi' : B[n].n + ' nhắc', c: B[n].l ? 'd' : 'v', s: 'Gần nhất ' + dm(x.date) + ': ' + short(x.content, 60), h: n + ' có lỗi gì' }); }), btns: [{ l: 'Sổ đầy đủ', h: 'sổ vi phạm' + (/tuan/.test(o.a || '') ? ' tuan' : '') }, { l: 'Hôm nay', h: 'hôm nay ai bị lỗi' }] }, ai: L.filter(n => X.staff.indexOf(n) >= 0), nd: 'lỗi đã ghi nhận', loi: Object.fromEntries(L.map(n => [n, B[n].l + ' lỗi'])), kind: 'gn', url: '/#vp' };
  },
  /* ---------- 8 mục thêm ở 4.67.0. KHÔNG hiện tên, SĐT khách ---------- */
  async snv(X, o) {
    const t = X.now.date, R = (await all(X.env, "SELECT nv,loai,ngay FROM snv WHERE st='mo' ORDER BY ngay")).filter(v => !o.ten || o.ten.indexOf(v.nv) >= 0), P = {}; R.forEach(v => { const p = P[v.nv] = P[v.nv] || { n: 0, tre: 0, hn: 0, hen: 0 }; p.n++; if (v.ngay < t) p.tre++; else if (v.ngay === t) p.hn++; if (v.loai === 'hen' && v.ngay <= t) p.hen++; });
    const L = Object.keys(P).sort((a, b) => P[b].tre - P[a].tre || P[b].hn - P[a].hn || P[b].n - P[a].n), tong = k => L.reduce((s, n) => s + P[n][k], 0), can = L.filter(n => P[n].tre + P[n].hn);
    return { the: { t: 'SỔ NHẮC VIỆC', big: R.length ? R.length + ' việc' : 'Không có', sub: R.length ? tong('tre') + ' quá hạn · ' + tong('hn') + ' tới hạn hôm nay' : 'Không còn việc nào đang mở', xanh: !R.length, mood: tong('tre') ? 'gian' : tong('hn') ? 'lo' : 'tim', note: tong('hen') ? tong('hen') + ' khách hẹn mua đã tới ngày mà chưa xong' : '', rows: L.map(n => Object.assign(tenPic(X, n), { v: P[n].tre ? P[n].tre + ' quá hạn' : P[n].hn ? P[n].hn + ' hôm nay' : P[n].n + ' việc', c: P[n].tre ? 'd' : P[n].hn ? 'v' : 'n', s: 'Đang mở ' + P[n].n + ' việc' + (P[n].hen ? ' · ' + P[n].hen + ' khách hẹn tới ngày' : '') })), btns: [can.length ? { l: 'Nhắc các bạn', h: 'nhắc sổ nhắc việc' } : { l: 'Cần xử lý', h: 'có gì cần xử lý' }, APP('Mở app', '/#snv')] }, ai: can, nd: 'làm việc tới hạn trong Sổ nhắc việc', loi: Object.fromEntries(can.map(n => [n, 'còn ' + (P[n].tre + P[n].hn) + ' việc tới hạn'])), kind: 'snv', url: '/#snv' };
  },
  async bg(X, o) {
    const m = Date.parse(X.now.date.slice(0, 7) + '-01T00:00:00+07:00'), R = (await all(X.env, "SELECT nv, COUNT(*) n, SUM(st='chot') c, SUM(st='cho' AND gui>0) d, SUM(CASE WHEN st='chot' THEN tong ELSE 0 END) t FROM bg WHERE tao>=? GROUP BY nv ORDER BY n DESC", m)).filter(r => !o.ten || o.ten.indexOf(r.nv) >= 0), s = k => R.reduce((a, r) => a + (+r[k] || 0), 0);
    return { the: { t: 'BÁO GIÁ THÁNG ' + +X.now.date.slice(5, 7), big: R.length ? s('n') + ' báo giá' : 'Chưa có', sub: R.length ? 'Chốt ' + s('c') + ' · ' + tr(s('t')) : 'Tháng này chưa ai lập báo giá', o: R.length ? [[String(s('c')), 'Khách chốt', 'x'], [String(s('d')), 'Đang chờ khách', s('d') ? 'v' : 'm']] : null, rows: R.map(r => Object.assign(tenPic(X, r.nv), { v: r.n + ' báo giá', c: 'n', s: 'Chốt ' + (r.c || 0) + (r.t ? ' · ' + tr(r.t) : '') + (r.d ? ' · chờ khách ' + r.d : '') })), btns: [APP('Mở Báo giá', '/#bg')] }, ai: [] };
  },
  async dk(X, o) {
    const L = (await X.goi('GET /api/dk')).list, P = {}; L.forEach(v => v.people.forEach(p => { if (p.done || p.off || o.ten && o.ten.indexOf(p.n) < 0) return; (P[p.n] = P[p.n] || []).push(v.name + (p.part ? ' (' + short(p.part, 40) + ')' : '')); })); if (!L.length) return { t: 'Hôm nay không có việc định kỳ nào.' };
    const ai = Object.keys(P), qua = v => X.now.min >= toMin_(v.dl), tre = L.some(v => qua(v) && v.people.some(p => !p.done && !p.off));
    return { the: { t: 'VIỆC ĐỊNH KỲ HÔM NAY', big: ai.length ? ai.length + ' bạn chưa làm' : 'Đã xong hết', sub: 'Lúc ' + X.now.hm, xanh: !ai.length, mood: !ai.length ? 'tim' : tre ? 'gian' : 'lo', note: L.map(v => v.name + ' (hạn ' + v.dl + '): xong ' + v.people.filter(p => p.done).length + '/' + v.people.length).join('\n'), rows: ai.map(n => Object.assign(tenPic(X, n), { v: P[n].length + ' việc', c: tre ? 'd' : 'v', s: P[n].join(' · ') })), trong: ' ', btns: [ai.length ? { l: 'Nhắc các bạn', h: 'nhắc việc định kỳ' } : { l: 'Cần xử lý', h: 'có gì cần xử lý' }, APP('Mở app', '/#dk')] }, ai, nd: 'làm việc định kỳ hôm nay', loi: Object.fromEntries(ai.map(n => [n, P[n].join(', ')])), kind: 'rem', url: '/#cv' };
  },
  async phancong(X, o) {
    const t = X.now.date, sau = /sau/.test(o.a || ''), d = /^\d{4}-/.test(o.a || '') ? o.a : '', thu2 = x => addDays_(x, -((new Date(x + 'T00:00:00Z').getUTCDay() + 6) % 7)), w = thu2(sau ? addDays_(t, 7) : d || t), P = await X.goi('GET /api/pc', { q: { week: w } }); if (!P.hasLich && !P.days.some(x => x.mxh)) return { t: 'Tuần ' + P.label + ' chưa có lịch nên chưa phân công.' };
    const x = d && P.days.find(y => y.iso === d);
    return { the: { t: 'PHÂN CÔNG · ' + P.label, big: x ? (x.mxh ? x.mxh.n : 'Chưa có') : 'Tuần ' + (sau ? 'sau' : w === thu2(t) ? 'này' : dm(w)), sub: (x ? 'Trực BCNB - MXH ' + (d === t ? 'hôm nay' : 'ngày ' + dm(d)) + '\n' : '') + '8NTTT: ' + (P.img.join(', ') || 'chưa có'), rows: P.days.filter(y => !x || y === x || y.iso >= t).map(y => Object.assign(y.mxh ? tenPic(X, y.mxh.n) : { n: 'Chưa có' }, { v: y.dow + ' ' + y.date, c: y.iso === (d || t) ? 'v' : y.iso < t ? 'm' : 'n', s: y.mxh ? 'BCNB - MXH' + (y.mxh.cas ? ' · ca ' + y.mxh.cas : '') : y.note || 'Không ai trực' })), btns: [sau ? { l: 'Tuần này', h: 'phân công tuần này' } : { l: 'Tuần sau', h: 'phân công tuần sau' }, APP('Mở Phân công', '/#pc')] }, ai: [] };
  },
  async kehoach(X) {
    const t0 = X.now.date.slice(0, 7), t1 = addDays_(t0 + '-28', 7).slice(0, 7), R = await all(X.env, 'SELECT th,k,st,by_ FROM kh_ban WHERE th IN (?,?) ORDER BY th', t0, t1), th = R.some(r => r.th === t1) ? t1 : t0, T = { ch: 'Cơ hội', tn: 'Tài nguyên', pc: 'Phần cứng' }, S = { nhap: ['đang soạn', 'v'], cho: ['chờ duyệt', 'd'], tra: ['cần sửa lại', 'd'], duyet: ['đã duyệt', 'x'] }, L = R.filter(r => r.th === th); if (!L.length) return { t: 'Chưa có kế hoạch tháng ' + +t0.slice(5) + ' hay tháng ' + +t1.slice(5) + '. App tự soạn nháp ngày 25.' };
    const n = L.filter(r => r.st === 'duyet').length;
    return { the: { t: 'KẾ HOẠCH THÁNG ' + +th.slice(5), big: 'Duyệt ' + n + '/' + L.length, sub: n === L.length ? 'Đã duyệt đủ' : L.filter(r => r.st === 'cho').length + ' phần đang chờ duyệt', xanh: n === L.length, rows: Object.keys(T).map(k => { const r = L.find(y => y.k === k), s = S[(r || {}).st] || ['chưa có', 'm']; return { n: T[k], v: s[0], c: s[1], s: r && r.by_ ? 'Sửa cuối: ' + r.by_ : '' }; }), btns: [APP('Mở Kế hoạch', '/#kehoach=' + th)] }, ai: [] };
  },
  async vtb(X) {
    const K = (await X.goi('GET /api/vtb')).kq; if (!K.at) return { t: 'Chưa đọc được bảng kết quả của vùng.' + (K.err ? ' ' + K.err : '') };
    const L = K.ds.filter(x => !x.ngoai && (x.st === 'cho' || x.st === 'dang')), tre = L.filter(x => x.tre).length;
    return { the: { t: 'VTB · ĐƠN NHỜ VÙNG', big: L.length ? L.length + ' đơn chờ' : 'Không có', sub: 'Đọc bảng lúc ' + luc(X, K.at) + (tre ? '\n' + tre + ' đơn quá 1 ngày chưa trả lời' : ''), xanh: !L.length, mood: tre ? 'gian' : L.length ? 'lo' : 'tim', rows: L.map(x => ({ n: x.viec, v: x.st === 'dang' ? 'đang xử lý' : 'chưa trả lời', c: x.tre ? 'd' : 'v', s: 'Gửi ' + luc(X, x.t) })), dv: 'đơn', trong: 'Vùng đã trả lời hết.', btns: [APP('Mở kết quả', '/#vtb=kq')] }, ai: [] };
  },
  async tuan(X, o) {
    const T = await X.goi('GET /api/tuan', { q: /truoc/.test(o.a || '') ? { d: addDays_(X.now.date, -7) } : {} }), pt = v => v == null ? '–' : (v > 0 ? '+' : '') + String(v).replace('.', ',') + '%', c = v => v == null ? 'm' : v >= 0 ? 'x' : 'd', B = await maMap(X.env, X.H.staffNames, X.H.kvGet); if (T.st.b == null) return { t: 'Tuần này chưa có số Cuối ngày nào để so.' };
    const L = T.nv.filter(v => v.p != null).sort((a, b) => a.p - b.p);
    return { the: { t: 'SO SÁNH TUẦN', big: pt(T.st.p), sub: dm(T.w.from) + '–' + dm(T.w.to) + ': ' + r0(T.st.b) + ' tr/ngày (' + T.w.n + ' ngày có số)\n' + dm(T.p.from) + '–' + dm(T.p.to) + ': ' + (T.st.a == null ? 'chưa có số' : r0(T.st.a) + ' tr/ngày'), mood: T.st.p == null ? '' : T.st.p >= 0 ? 'tim' : T.st.p >= -10 ? 'lo' : 'gian', note: T.dem && T.dem.b ? 'Thi đua: đạt ' + T.dem.b.dat + '/' + T.dem.b.n + ' môn' + (T.dem.a ? ', tuần trước đó ' + T.dem.a.dat + '/' + T.dem.a.n : '') : '', rows: L.map(v => Object.assign(tenPic(X, B[v.ma] || v.ten), { v: pt(v.p), c: c(v.p), s: r0(v.a) + ' → ' + r0(v.b) + ' tr/ngày' })), trong: 'Chưa đủ số 2 tuần để so từng bạn.', btns: [{ l: 'Tháng này', h: 'doanh số tháng này' }, APP('Mở Số liệu', '/#db')] }, ai: [] };
  },
  async gopy(X) {
    const L = await all(X.env, 'SELECT at,who,anon,cat,body,st FROM gopy ORDER BY id DESC LIMIT 60'), M = L.filter(g => !g.st), D = M.length ? M : L.slice(0, 5);
    return { the: { t: 'GÓP Ý', big: M.length ? M.length + ' mới' : 'Không có mới', sub: M.length ? 'Chưa trả lời' : L.length ? 'Mấy góp ý gần nhất ở dưới' : 'Chưa ai góp ý', rows: D.map(g => Object.assign(g.anon || !g.who ? { n: 'Ẩn danh' } : tenPic(X, g.who), { v: luc(X, g.at), c: g.st ? 'm' : 'v', s: ({ cv: 'Công việc', hh: 'Hàng hoá', kh: 'Khách hàng' }[g.cat] || 'App, khác') + ': ' + short(g.body, 90) })), dv: 'góp ý', trong: 'Chưa có góp ý nào.', btns: [APP('Mở Góp ý', '/#gopy')] }, ai: [] };
  }
};
export { hms, luc, lau, r0, dueTxt };
