// Kế hoạch tháng (4.62.0, 24/12, anh duyệt): chỉ cấp 2. Từ ngày 25 lập kế hoạch tháng sau, 3 phần: ch Cơ hội · tn Quy hoạch tài nguyên · pc Phần cứng (ảnh).
// Trưởng ca soạn → Gửi duyệt → ADMIN duyệt mới ghi lên Drive, ghi đè đúng file cũ nên link giữ nguyên; bản trước khi ghi được chép vào thư mục riêng tư "Kế hoạch (bản lưu)".
// Sửa ô trong file .xlsx làm ở máy người duyệt (public/khxlsx.js) vì file nặng, máy chủ chỉ tải về và ghi lên.
// Mỗi việc có phần đo m:[{k,so}] nối với số thật trong app: share · tiktok · fb · toroi · loa (roadshow) · khach · ds · tay (quản lý tick).
// kv: kh_cfg {folder, ch, tn, ngoai, trong, vt:[{id,k,t}], pc:{<vị trí>: file Drive}} (mã file CHỈ ở kv, không ghi repo) · kh_ngay (nhắc) · kh_fb {ngày:[mã bài Fanpage]} · kh_tuyen · kh_tt (tóm tắt cho trang Hôm nay).
import { Ctx, nowInfo_, addDays_, isoDow_ } from './gas/core.js';
import { rosterRange } from './roster.js';
import { appNameOf } from './lich.js';
import * as google from './google.js';
import { tuNgay } from './mwgds.js';
import { xongBan, xongBuoi } from './rsd.js';

const DRV = 'https://www.googleapis.com/drive/v3/files/', UPD = 'https://www.googleapis.com/upload/drive/v3/files/';
const PHAN = { ch: 'Cơ hội', tn: 'Tài nguyên', pc: 'Phần cứng' }, DOK = ['share', 'tiktok', 'fb', 'toroi', 'loa', 'khach', 'ds', 'tay'];
const VT = [['n1', 'n', 'Mặt tiền tổng thể'], ['n2', 'n', 'Bảng hiệu, đèn'], ['n3', 'n', 'Cửa ra vào, sticker'], ['n4', 'n', 'Bãi xe khách'], ['n5', 'n', 'Standee, phướn, banner'], ['n6', 'n', 'Khu trưng bày trước cửa'],
  ['t1', 't', 'Lối vào, ụ khuyến mãi'], ['t2', 't', 'Quầy điện thoại, laptop'], ['t3', 't', 'Khu tivi, loa'], ['t4', 't', 'Khu tủ lạnh, máy giặt'], ['t5', 't', 'Khu máy lạnh'], ['t6', 't', 'Khu gia dụng'], ['t7', 't', 'Quầy thu ngân']].map(x => ({ id: x[0], k: x[1], t: x[2] }));
const KVS = [['KV1 - Mỹ An', 'Mỹ An'], ['KV2 - Khuê Mỹ', 'Khuê Mỹ'], ['KV3 - Hoà Hải', 'Hòa Hải'], ['KV4 - Hoà Quý', 'Hòa Quý'], ['KV5 - Hoà Xuân', 'Hòa Xuân']];
const now = () => Date.now(), js = (s, v) => { try { return JSON.parse(s) || v; } catch { return v; } };
const chu = (s, n) => String(s == null ? '' : s).normalize('NFC').replace(/\r/g, '').replace(/[ \t]+/g, ' ').trim().slice(0, n || 200), gon = (s, n) => chu(s, n).replace(/\s+/g, ' ');
const isTh = t => /^20\d\d-(0[1-9]|1[0-2])$/.test(t || ''), isDay = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '') && !isNaN(Date.parse(d + 'T00:00:00Z'));
const cuoiT = t => new Date(Date.UTC(+t.slice(0, 4), +t.slice(5), 0)).toISOString().slice(0, 10), dm = d => d.slice(8, 10) + '/' + d.slice(5, 7);
const thCong = (t, n) => { const x = +t.slice(0, 4) * 12 + +t.slice(5) - 1 + n; return Math.floor(x / 12) + '-' + String(x % 12 + 1).padStart(2, '0'); };
const cachT = (a, b) => a === b ? dm(a) : a.slice(5, 7) === b.slice(5, 7) ? a.slice(8, 10) + '–' + dm(b) : dm(a) + '–' + dm(b), short = n => String(n || '').replace(/\s*\(.*\)$/, '');
const maD = () => Math.random().toString(36).slice(2, 8), khongDau = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().trim();
/** Tháng đang lập: từ ngày 25 là tháng sau */
export const thLap = d => +d.slice(8, 10) >= 25 ? thCong(d.slice(0, 7), 1) : d.slice(0, 7);

/** Chữ thời gian ("09–13/12; 19–25/12; 31/12", "28/12–03/01", "Mỗi ngày") → các ngày. Không đọc được thì trả [] */
export function docNgay(s, th) {
  const x = String(s || '').replace(/[–—]/g, '-'), O = new Set(), nam = +th.slice(0, 4), thg = +th.slice(5);
  const iso = (d, m) => { let y = nam; if (m - thg > 6) y--; else if (thg - m > 6) y++; const r = y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0'); return isDay(r) && new Date(r + 'T00:00:00Z').getUTCDate() === +d ? r : ''; };
  for (const m of x.matchAll(/(\d{1,2})(?:\/(\d{1,2}))?\s*-\s*(\d{1,2})\/(\d{1,2})|(\d{1,2})\/(\d{1,2})/g)) {
    const a = m[5] ? iso(m[5], +m[6]) : iso(m[1], +(m[2] || m[4])), b = m[5] ? a : iso(m[3], +m[4]); if (!a || !b) continue; for (let d = a, i = 0; d <= b && i < 100; d = addDays_(d, 1), i++) O.add(d);
  }
  if (!O.size && /mỗi (ngày|tuần)|hằng ngày|cả tháng/i.test(x.normalize('NFC'))) for (let d = th + '-01'; d <= cuoiT(th); d = addDays_(d, 1)) O.add(d);
  return [...O].sort();
}
/** Danh sách ngày rời → chữ "09–13/12; 31/12" */
export function gomNgay(L) { const O = []; [...L].sort().forEach(d => { const o = O[O.length - 1]; if (o && addDays_(o[1], 1) === d) o[1] = d; else O.push([d, d]); }); return O.map(o => cachT(o[0], o[1])).join('; '); }

/** Ngày âm lịch trong tháng (Intl chinese; lệch với lịch Việt rất hiếm, quản lý sửa được) */
function amLich(th) {
  const f = new Intl.DateTimeFormat('en-u-ca-chinese', { timeZone: 'UTC', month: 'numeric', day: 'numeric' }), O = {};
  for (let d = addDays_(th + '-01', -30), i = 0; i < 125; i++, d = addDays_(d, 1)) { const p = f.formatToParts(new Date(d + 'T12:00:00Z')), m = p.find(x => x.type === 'month').value, n = p.find(x => x.type === 'day').value; if (!/bis/.test(m)) O[+n + '/' + +m] = O[+n + '/' + +m] || d; }
  return O;
}
/** Mốc có sẵn trong tháng: r dòng (v Vụ mùa · k KM · e Event), c loại màu */
export function mocThang(th, ev) {
  const a = th + '-01', z = cuoiT(th), m = +th.slice(5), L = [], n = d => th + '-' + String(d).padStart(2, '0');
  const cho = (r, c, x, y, t, le) => { if (!x || !y || y < a || x > z) return; L.push({ id: maD(), r, c, a: x < a ? a : x, b: y > z ? z : y, t, le: le || 0 }); };
  const DL = { 1: [[1, 1, 'Tết Dương lịch', 1]], 2: [[13, 14, 'Valentine']], 3: [[6, 8, 'Quốc tế Phụ nữ 8/3', 1]], 4: [[30, 30, 'Lễ 30/4', 1]], 5: [[1, 1, 'Lễ 1/5', 1]], 6: [[1, 1, 'Quốc tế Thiếu nhi']], 9: [[1, 3, 'Quốc khánh 2/9', 1]], 10: [[18, 20, 'Phụ nữ Việt Nam 20/10', 1]], 11: [[18, 20, 'Ngày Nhà giáo 20/11']], 12: [[19, 25, 'Giáng sinh', 1], [30, 31, 'Tết Dương lịch', 1]] };
  (DL[m] || []).forEach(x => cho('v', 'le', n(x[0]), n(x[1]), x[2], x[3]));
  const A = amLich(th), tet = A['1/1']; if (tet) { cho('v', 'le', addDays_(tet, -14), addDays_(tet, -1), 'Mua sắm Tết', 1); cho('v', 'le', tet, addDays_(tet, 4), 'Tết Nguyên đán'); }
  if (A['10/3']) cho('v', 'le', A['10/3'], A['10/3'], 'Giỗ Tổ Hùng Vương', 1); if (A['15/7']) cho('v', 'le', addDays_(A['15/7'], -2), A['15/7'], 'Lễ Vu Lan'); if (A['15/8']) cho('v', 'le', addDays_(A['15/8'], -4), A['15/8'], 'Trung thu');
  if (m >= 5 && m <= 7) cho('v', 'mua', a, z, 'Mùa nắng nóng: máy lạnh, quạt, tủ lạnh'); if (m === 8) cho('v', 'mua', n(10), z, 'Tựu trường: laptop, điện thoại');
  if (m >= 2) cho('k', 'doi', addDays_(n(m), -1), addDays_(n(m), 1), 'Ngày đôi ' + m + '.' + m, 1);
  const trung = (r, x, y) => L.some(q => q.r === r && q.a <= y && q.b >= x), dat = (c, x, y, t) => { const r = ['v', 'k', 'e'].find(q => !trung(q, x, y)) || 'v'; cho(r, c, x, y, t); };
  if (ev && ev.from && ev.to) cho('e', 'ev', ev.from, ev.to, ev.name || 'Event', 1);
  dat('lr', n(5), n(10), 'Nhận lương resort (KV1, KV2)'); dat('lc', n(10), n(15), 'Nhận lương công nhân, viên chức');
  for (let d = a; d <= z; d = addDays_(d, 1)) if (isoDow_(d) === 5 || d === a && isoDow_(d) > 5) cho('k', 'ct', d, addDays_(d, 7 - isoDow_(d)), 'CUỐI TUẦN');
  return L;
}

export function khRoutes(H) {
  const { session, body, kvGet, kvSet, notify, staffNames, fail, toQL, gemini } = H;
  const all = async (env, sql, ...a) => (await env.DB.prepare(sql).bind(...a).all()).results || [], one = (env, sql, ...a) => env.DB.prepare(sql).bind(...a).first(), run = (env, sql, ...a) => env.DB.prepare(sql).bind(...a).run();
  const byOf = s => s.role === 'admin' ? 'Quản lý' : s.name, cfgOf = async env => Object.assign({ vt: VT, pc: {} }, (await kvGet(env, 'kh_cfg')) || {});
  const ql = async env => ((await kvGet(env, 'tk_ql')) || []).map(x => x.n);
  const bao = async (env, o) => { await notify(env, Object.assign({ kind: 'kh', admin: true, staff: false }, o)); for (const n of await ql(env)) await notify(env, Object.assign({ kind: 'kh', admin: false, staff: [n], force: true }, o)); };
  const ban = r => r && Object.assign({}, r, { d: js(r.d, {}) });
  const staffDs = async env => { try { return JSON.parse((await one(env, "SELECT v FROM props WHERE k='STAFF'")).v) || []; } catch { return []; } };

  /* ---------- người: mã NV Tờ rơi → tên trong app ---------- */
  async function nguoi(env) {
    const S = await staffDs(env), pg = (await kvGet(env, 'pg_cfg')) || {}, W = await tuNgay(env, addDays_(nowInfo_().date, -45)), tr = {}, nhan = {};
    S.forEach(n => { if (pg[n]) nhan[n] = short(n) + ' - ' + (pg[n].brand || 'PG'); }); W.forEach(w => { const n = appNameOf(S, w.user, w.name); if (n && !pg[n]) nhan[n] = w.user + ' - ' + (w.ht || w.name); });
    (await all(env, "SELECT id,d FROM tr_doc WHERE col='staff' AND d IS NOT NULL")).forEach(r => {
      const d = js(r.d, {}); if (d.active === false) return; const l = String(d.llv || ''); let n = '';
      if (/^pg:/.test(l)) n = S.find(x => x === l.slice(3).split('|')[0].normalize('NFC')); else if (l) n = appNameOf(S, l, d.name);
      if (!n || S.indexOf(n) < 0) { const c = S.filter(x => short(x).normalize('NFC') === String(d.name || '').normalize('NFC')); n = c.length === 1 ? c[0] : ''; } if (n) tr[r.id] = n;
    });
    return { S, pg, tr, nhan };
  }
  /** Tên tuyến Tờ rơi (mã khu_số → tên đường), lấy từ dữ liệu bản đồ trong app (bảng tr_map), nhớ ở kv */
  async function tuyen(env) {
    const c = await kvGet(env, 'kh_tuyen'); if (c && now() - c.at < 30 * 864e5) return c;
    try {
      const R = JSON.parse((await all(env, "SELECT b FROM tr_map WHERE f='tuyen' ORDER BY i")).map(x => x.b).join('')), W = KVS.map(x => x[1].normalize('NFC')), o = { at: now(), ten: {}, w: {} };
      R.forEach(r => { const w = String(r.w).normalize('NFC'); if (W.indexOf(w) < 0) return; if (r.no != null) o.ten[khongDau(w).replace(/ /g, '-') + '_' + r.no] = r.n; const l = o.w[w] = o.w[w] || []; if (l.length < 30 && l.indexOf(r.n) < 0) l.push(r.n); });
      await kvSet(env, 'kh_tuyen', o); return o;
    } catch (e) { console.warn('kh tuyen', e && e.message); return c || { ten: {}, w: {} }; }
  }

  /* ---------- số thật trong app ---------- */
  async function soThat(env, a, b, P) {
    const nay = nowInfo_().date, D = {}, NV = {}, o = d => D[d] = D[d] || { sh: 0, shc: 0, tiktok: 0, fb: 0, toroi: 0, loa: 0, khach: 0 }, nv = (n, k, v) => { if (!n) return; const x = NV[n] = NV[n] || { toroi: 0, tuyen: 0, loa: 0, tiktok: 0, khach: 0, share: 0 }; x[k] += v; };
    const trong = d => d >= a && d <= b, ms = d => Date.parse(d + 'T00:00:00+07:00'), ngayMs = t => new Date(+t + 7 * 3600e3).toISOString().slice(0, 10), den = b < nay ? b : nay;
    const nghi = {}; (await all(env, "SELECT d,c FROM rows WHERE sheet='Log' AND d>=? AND d<=?", a, b)).forEach(r => { const c = js(r.c, []), d = String(c[0]).slice(0, 10); if (c[2] === 'nghi') nghi[d + c[1]] = 1; else if (c[2] === 'tiktok') { o(d).tiktok++; nv(c[1], 'tiktok', 1); } else if (c[2] === 'sang' || c[2] === 'chieu') { o(d).sh++; nv(c[1], 'share', 1); } });
    if (a <= den) { const R = await rosterRange(env, a, den).catch(() => ({})); for (let d = a; d <= den; d = addDays_(d, 1)) o(d).shc = 2 * P.S.filter(n => !((R[d] || {})[n] || {}).c || R[d][n].c !== 'OFF').filter(n => !nghi[d + n]).length; }
    const TR = await all(env, "SELECT json_extract(d,'$.items') i FROM tr_doc WHERE col='track' AND d IS NOT NULL");
    TR.forEach(r => { let t = {}; Object.values(js(r.i, {})).forEach(v => { if (!v || v.st !== 'da' || !trong(v.date)) return; const q = +v.qty || 0, n = P.tr[v.staffId]; o(v.date).toroi += q; nv(n, 'toroi', q); if (n) t[n] = 1; }); Object.keys(t).forEach(n => nv(n, 'tuyen', 1)); });
    const RS = (await all(env, "SELECT id,json_extract(d,'$.date') date,json_extract(d,'$.time') time,json_extract(d,'$.status') st,json_extract(d,'$.staffIds') s,json_extract(d,'$.areas') ar,json_extract(d,'$.dl') dl,json_extract(d,'$.xb') xb FROM tr_doc WHERE col='roadshow' AND d IS NOT NULL")).filter(r => trong(r.date || '')).map(r => { r.x = { dl: r.dl, status: r.st, staffIds: js(r.s, []), xb: js(r.xb, {}) }; return r; }).map(r => ({ d: r.date, t: r.time || '', x: xongBuoi(r.x), n: r.x.staffIds.map(i => P.tr[i]).filter(Boolean), nx: r.x.staffIds.filter(i => xongBan(r.x, i)).map(i => P.tr[i]).filter(Boolean), ar: js(r.ar, []) }));
    RS.forEach(r => { if (r.x) o(r.d).loa++; r.nx.forEach(n => nv(n, 'loa', 1)); });
    (await all(env, "SELECT json_extract(d,'$.at') at,json_extract(d,'$.staffId') s FROM tr_doc WHERE col='lead' AND d IS NOT NULL")).forEach(r => { if (!(+r.at >= ms(a) && +r.at < ms(addDays_(b, 1)))) return; o(ngayMs(r.at)).khach++; nv(P.tr[r.s], 'khach', 1); });
    const FB = (await kvGet(env, 'kh_fb')) || {}; Object.keys(FB).forEach(d => { if (trong(d)) o(d).fb = FB[d].length; });
    (await all(env, 'SELECT k,v FROM kv WHERE k>=? AND k<=?', 'wk:' + a, 'wk:' + b)).forEach(r => { const v = js(r.v, {}); if (v.st != null) o(r.k.slice(3)).ds = +v.st; });
    const CP = (await all(env, "SELECT id,d FROM tr_doc WHERE col='campaigns' AND d IS NOT NULL")).map(r => Object.assign(js(r.d, {}), { id: r.id })).filter(c => !c.gom).map(c => ({ id: c.id, n: c.name || 'Đợt phát', a: c.start || (c.createdAt ? ngayMs(c.createdAt) : c.deadline || ''), b: c.deadline || '', total: +c.total || 0, plan: c.plan || {} })).filter(c => c.b && c.a <= b && c.b >= a);
    return { nay, D, NV, RS, CP };
  }
  /** Tiến độ 1 việc: m = [{k, so}], L = các ngày */
  function tienDo(T, x, L, tick) {
    if (!L.length) return { st: 'thieu' };
    const a = L[0], z = L[L.length - 1], qua = L.filter(d => d <= T.nay), het = T.nay > z, M = (x.m || []).map(q => {
      if (q.k === 'tay') return { k: 'tay', ok: !!tick, tick };
      const s = k => qua.reduce((t, d) => t + ((T.D[d] || {})[k] || 0), 0); let co, can = +q.so || 0;
      if (q.k === 'share') { const c = s('shc'); co = c ? Math.floor(s('sh') / c * 100) : 0; } else co = Math.round(s(q.k));
      const nhip = q.k === 'share' ? can : can * qua.filter(d => d < T.nay).length / L.length; return { k: q.k, so: can, co, ok: co >= can && can > 0 && (q.k !== 'share' || het), cham: qua.length > 0 && co < nhip };
    });
    const xong = M.length && M.every(q => q.ok); return { a, z, M, st: !M.length ? 'thieu' : xong ? 'dat' : T.nay < a ? 'cho' : het ? 'khong' : M.some(q => q.cham) ? 'cham' : 'dang' };
  }
  /** Đối chiếu kế hoạch ↔ app: tiến độ từng việc, chỗ lệch */
  async function doiChieu(env, th, B, P) {
    const ch = B.ch && B.ch.d, tn = B.tn && B.tn.d; if (!ch) return null;
    const V = []; (ch.co || []).forEach(x => V.push(Object.assign({ ma: 'c:' + x.id, n: 'Cơ hội' }, x, { t: x.t }))); (ch.le.v || []).forEach(x => V.push({ ma: 'l:' + x.id, n: x.n, t: x.cv, tg: x.tg, m: x.m, ng: x.ng }));
    V.forEach(x => { x.L = docNgay(x.tg, th); }); const m0 = th + '-01', m1 = cuoiT(th); let a = m0, b = m1; V.forEach(x => { if (x.L.length) { if (x.L[0] < a) a = x.L[0]; if (x.L[x.L.length - 1] > b) b = x.L[x.L.length - 1]; } }); if (a < addDays_(m0, -15)) a = addDays_(m0, -15); if (b > addDays_(m1, 15)) b = addDays_(m1, 15);
    const T = await soThat(env, a, b, P), tick = {}; (await all(env, 'SELECT * FROM kh_tick WHERE th=?', th)).forEach(r => { tick[r.ma] = { by: r.by_, at: r.at, gc: r.gc }; });
    const viec = V.map(x => Object.assign({ ma: x.ma, n: x.n, t: x.t, tg: x.tg, ng: x.ng }, tienDo(T, x, x.L, tick[x.ma])));
    const lech = [], coDo = k => V.filter(x => (x.m || []).some(q => q.k === k)), cong = k => V.filter(x => x.ma[0] === 'l').reduce((s, x) => s + (x.m || []).filter(q => q.k === k).reduce((p, q) => p + (+q.so || 0), 0), 0) || Math.max(0, ...coDo(k).map(x => (x.m.find(q => q.k === k) || {}).so || 0));
    const CP = T.CP.filter(c => c.b >= m0 && c.a <= m1), RS = T.RS.filter(r => r.d >= m0 && r.d <= m1), het = T.nay > m1;
    if (!het) {
      if (coDo('toroi').length) { const c = cong('toroi'), t = CP.reduce((s, x) => s + x.total, 0); if (!CP.length) lech.push({ k: 'tr', t: 'Tờ rơi chưa có đợt phát tháng ' + +th.slice(5), s: 'Kế hoạch cần ' + c.toLocaleString('vi-VN') + ' tờ' }); else if (t && t < c) lech.push({ k: 'tr', t: 'Đợt phát trong app ít hơn kế hoạch', s: 'App ' + t.toLocaleString('vi-VN') + ' tờ, kế hoạch ' + c.toLocaleString('vi-VN') + ' tờ' }); }
      else if (CP.length) lech.push({ k: 'ch', t: 'Có đợt phát ' + CP.map(c => c.n).join(', ') + ' chưa vào kế hoạch', s: 'Thêm số tờ rơi vào 1 việc trong kế hoạch' });
      const cL = cong('loa'); if (coDo('loa').length) { if (RS.length < cL) lech.push({ k: 'tr', t: 'Roadshow mới lên lịch ' + RS.length + '/' + cL + ' buổi', s: 'Tạo thêm buổi trong Tờ rơi, Roadshow' }); } else if (RS.length) lech.push({ k: 'ch', t: 'Có ' + RS.length + ' buổi roadshow chưa vào kế hoạch', s: 'Thêm số buổi vào 1 việc trong kế hoạch' });
      const ev = await kvGet(env, 'ev_cfg'), E = (ch.lich || []).filter(x => x.c === 'ev'), e0 = ev && ev.to >= m0 && ev.from <= m1 ? ev : null, ca = E.length && { a: E.map(x => x.a).sort()[0], b: E.map(x => x.b).sort().pop() };
      if (ca && !e0) lech.push({ k: 'ev', t: 'Event ' + cachT(ca.a, ca.b) + ' chưa cài trong Số liệu', s: 'Cài target để app theo dõi mỗi ngày' });
      else if (e0) { const x = e0.from < m0 ? m0 : e0.from, y = e0.to > m1 ? m1 : e0.to; if (!ca) lech.push({ k: 'ch', t: 'Event ' + cachT(x, y) + ' chưa có trong Lịch cơ hội', s: e0.name || '' }); else if (ca.a !== x || ca.b !== y) lech.push({ k: 'ev', t: 'Ngày Event không khớp', s: 'Kế hoạch ' + cachT(ca.a, ca.b) + ', Số liệu đang cài ' + cachT(x, y) }); }
    }
    if (tn) {
      const co = [].concat(...tn.kv.map(k => k.nv.map(x => x.n))), ngoai = co.filter(n => P.S.indexOf(n) < 0), thieu = P.S.filter(n => co.indexOf(n) < 0);
      if (ngoai.length) lech.push({ k: 'tn', t: ngoai.map(short).join(', ') + ' không còn trong danh sách nhân viên', s: 'Đổi người ở Tài nguyên' }); if (thieu.length) lech.push({ k: 'tn', t: thieu.map(short).join(', ') + ' chưa có khu', s: 'Thêm vào 1 khu ở Tài nguyên' });
      const R = await rosterRange(env, m0, m1).catch(() => ({})), off = []; tn.kv.forEach(k => k.nv.forEach(x => { if (isDay(x.ng) && x.ng >= T.nay && ((R[x.ng] || {})[x.n] || {}).c === 'OFF') off.push(short(x.n) + ' ' + dm(x.ng)); })); if (off.length) lech.push({ k: 'tn', t: 'Phát tờ rơi trúng ngày nghỉ', s: off.join(', ') });
    }
    const C = { dat: 0, dang: 0, cham: 0, khong: 0, cho: 0, thieu: 0 }; viec.forEach(x => { C[x.st]++; }); return { viec, lech, C, T };
  }
  const kqNv = (x, qua) => !x || !qua ? '' : [x.toroi ? 'Phát ' + x.toroi.toLocaleString('vi-VN') + ' tờ, ' + x.tuyen + ' tuyến' : '', x.loa ? x.loa + ' buổi roadshow' : '', x.tiktok ? x.tiktok + ' clip TikTok' : '', x.khach ? x.khach + ' khách mới' : ''].filter(Boolean).join('\n');

  /* ---------- soạn nháp ---------- */
  async function nenCh(env, th, P) {
    const ev = await kvGet(env, 'ev_cfg'), lich = mocThang(th, ev), m = +th.slice(5), a = th + '-01', z = cuoiT(th), le = lich.filter(x => x.le), G = (d, n) => { const x = addDays_(d, n); return x > z ? z : x; }, moi = (o) => Object.assign({ id: maD() }, o);
    const ngay = f => gomNgay(new Set([].concat(...le.map(f)))), ds = (x, y) => { const o = []; for (let d = x; d <= y; d = addDays_(d, 1)) o.push(d); return o; }, tgLe = ngay(x => ds(x.a, x.b)), truoc = k => ngay(x => ds(G(x.a, -k), G(x.a, -1)));
    const nS = P.S.length, tuan = Math.round(+z.slice(8) / 7), dot = Math.max(1, Math.min(2, le.length)), rs = docNgay(tgLe, th).slice(0, 12);
    // người phụ trách: theo số thật 45 ngày qua, ưu tiên nhân viên cứng (Xếp ca)
    const T = await soThat(env, addDays_(nowInfo_().date, -45), nowInfo_().date, P), cung = ((await kvGet(env, 'xc_cfg')) || {}).cung || [], W = P.S.filter(n => !P.pg[n]), cg = W.filter(n => cung.indexOf(n) >= 0), U = cg.length >= 4 ? cg : W, da = [];
    const top = f => { const n = U.filter(x => da.indexOf(x) < 0).sort((p, q) => f(T.NV[q] || {}) - f(T.NV[p] || {}))[0] || ''; da.push(n); return n; }, on = top(x => (x.tiktok || 0) * 2 + (x.share || 0)), of = top(x => x.toroi || 0), st1 = top(x => x.share || 0), st2 = top(x => x.khach || 0), qly = (await ql(env))[0] || 'QL - TC';
    const co = le.concat(lich.filter(x => x.c === 'lr' || x.c === 'lc')).sort((p, q) => p.a < q.a ? -1 : 1).map(x => {
      const l = x.c === 'lr' || x.c === 'lc', n = ds(x.a, x.b).length;
      return moi({ t: x.t + ' (' + cachT(x.a, x.b) + ')', sp: '', tg: cachT(G(x.a, l ? 0 : -3), x.b), ts: 'Mỗi ngày', ng: 'QL - TC', dl: '', hd: l ? '1. Đăng bài và share vào nhóm khu vực có ' + (x.c === 'lr' ? 'resort, khách sạn' : 'công ty, cơ quan') + '\n2. Hỏi nhu cầu khách ghé đóng tiền, tư vấn thêm sản phẩm đang có ưu đãi\n3. Chạy roadshow tuyến đông người đi làm về'
        : '1. Phát tờ rơi các tuyến hướng về siêu thị trước chương trình\n2. Đăng bài Fanpage và share nhóm khu vực\n3. Nhắn Zalo khách cũ và khách còn tham khảo trước 1 ngày\n4. Lên clip TikTok giới thiệu chương trình\n5. Chạy roadshow theo khu phân bổ',
        m: l ? [{ k: 'loa', so: 2 }, { k: 'share', so: 90 }] : (x.c === 'ev' && ev.tg && ev.from >= a && ev.to <= z ? [{ k: 'ds', so: Math.round(ev.tg) }] : []).concat([{ k: 'toroi', so: 1000 }, { k: 'loa', so: Math.min(3, n) }, { k: 'tiktok', so: Math.max(5, n) }]) });
    });
    const V = (n, cv, ct, tg, ng, mm) => moi({ n, cv, ct, tg, ng, m: mm });
    return { lich: lich.map(x => { const y = Object.assign({}, x); delete y.le; return y; }), co: co.slice(0, 12), km: '', le: { t: 'Hành động tháng ' + m + (le.length ? ': ' + le.map(x => x.t).join(' – ') : '') + ' (' + cachT(a, z) + '/' + th.slice(0, 4) + ')', v: [
      V('Online', 'Quảng cáo Facebook & Clip Tiktok', '- Lên bài chạy quảng cáo, bán kính 5 km quanh siêu thị\n- Chia đội làm 5 clip/đợt đăng TikTok', tgLe, on, [{ k: 'fb', so: Math.max(4, dot * 5) }, { k: 'tiktok', so: 5 * Math.max(1, le.length) }]),
      V('Online', 'Đăng hội nhóm hằng ngày', '- Trước 9h00 và trước 15h00 mỗi ngày đăng 1 bài vào nhóm khu vực Ngũ Hành Sơn, Hoà Xuân, Hoà Quý', 'Mỗi ngày', on, [{ k: 'share', so: 90 }]),
      V('Online', 'Livestream', '- Livestream theo từng kỳ chương trình giảm giá', tgLe, on, [{ k: 'tay' }]),
      V('Online', 'Đăng bài Zalo và gửi CTKM cho KH cũ', '- Tất cả nhân viên nhắn Zalo khách chưa chốt của mình lúc 19h trước chương trình 1 ngày', truoc(1), on, [{ k: 'tay' }]),
      V('Offline', 'Phát tờ rơi', 'Mỗi khu phát 10 tuyến đông, 50 tờ/tuyến, 5 khu = 2.500 tờ/đợt. Tháng này ' + dot + ' đợt = ' + (2500 * dot).toLocaleString('vi-VN') + ' tờ', truoc(3), of, [{ k: 'toroi', so: 2500 * dot }]),
      V('Offline', 'Bán hàng lưu động', 'Chuẩn bị standee, sản phẩm mẫu và phiếu mua hàng để bán tại chợ, khu dân cư', '', of, [{ k: 'tay' }]),
      V('Offline', 'Chạy roadshow', '- Sáng 6h50 chạy theo khu phân bổ, đeo fomex nội dung chương trình', gomNgay(rs), of, [{ k: 'loa', so: rs.length }]),
      V('Offline', 'Dựng rạp', 'Trước chương trình 1 ngày dựng rạp, chuẩn bị hàng trưng bày', truoc(1), of, [{ k: 'tay' }]),
      V('Tại siêu thị', 'Xe cộ trước siêu thị', 'Sắp xếp theo hướng dẫn của Vùng, ưu tiên lối đi', 'Mỗi ngày', st1, [{ k: 'tay' }]),
      V('Tại siêu thị', 'Sticker, popup giá; ụ quà', 'Dán popup giá sản phẩm chương trình, dựng ụ quà cạnh cửa', truoc(1), st1, [{ k: 'tay' }]),
      V('Tại siêu thị', 'Tồn kho', 'Kiểm tra, xin hàng nội bộ đủ tồn kho sản phẩm chương trình', truoc(2), st2, [{ k: 'tay' }]),
      V('Nhân viên, PG, Quản lý', 'Triển khai bán hàng cho NV', 'Họp 15 phút đầu ca triển khai CTKM, hỏi lại 5 model bất kỳ cuối buổi họp', truoc(1), qly, [{ k: 'tay' }]),
      V('Nhân viên, PG, Quản lý', 'Tìm KH mới', 'Mỗi nhân viên tìm thêm 2 khách mới/tuần từ khu mình phụ trách, lưu vào mục Khách hàng trong Tờ rơi', 'Mỗi tuần', qly, [{ k: 'khach', so: nS * 2 * tuan }]),
      V('Nhân viên, PG, Quản lý', 'Đo lường hằng ngày', 'Gửi cam kết số mỗi đầu chương trình, tương tác khung 12-15-18-21h kèm hành động đã làm', 'Mỗi ngày', qly, [{ k: 'tay' }])
    ] } };
  }
  /** Tuyến, ngày, số tờ, buổi roadshow của từng người lấy từ Tờ rơi */
  async function tuToRoi(env, th, P, T, Y) {
    const O = {}; T.CP.filter(c => c.b >= th + '-01' && c.b <= cuoiT(th)).forEach(c => Object.keys(c.plan).forEach(rid => { const p = c.plan[rid] || {}, n = P.tr[p.staff]; if (!n) return; const x = O[n] = O[n] || { t: [], d: [], q: 0, r: [], ar: [] }, w = Y.ten[rid.split('~')[0]]; if (w && x.t.indexOf(w) < 0) x.t.push(w); if (p.day) x.d.push(p.day); x.q += Object.values(p.items || {}).reduce((s, v) => s + (+v || 0), 0); }));
    T.RS.filter(r => r.d >= th + '-01' && r.d <= cuoiT(th)).forEach(r => r.n.forEach(n => { const x = O[n] = O[n] || { t: [], d: [], q: 0, r: [], ar: [] }; x.r.push((r.t && r.t < '12' ? 'Sáng ' : r.t ? 'Chiều ' : '') + dm(r.d)); r.ar.forEach(q => { if (x.ar.indexOf(q) < 0) x.ar.push(q); }); })); return O;
  }
  async function nenTn(env, th, P, cu) {
    const Y = await tuyen(env), a = th + '-01', z = cuoiT(th), T = await soThat(env, a, z, P), O = await tuToRoi(env, th, P, T, Y), AS = {}; (await all(env, "SELECT d FROM tr_doc WHERE col='assign' AND d IS NOT NULL")).forEach(r => { const d = js(r.d, {}); AS[String(d.w).normalize('NFC')] = (d.staffIds || []).map(i => P.tr[i]).filter(Boolean); });
    const coKhu = [].concat(...Object.values(AS)); P.S.filter(n => coKhu.indexOf(n) < 0).forEach(n => { const w = KVS.map(k => k[1]).sort((p, q) => (AS[p] || []).length - (AS[q] || []).length)[0]; (AS[w] = AS[w] || []).push(n); });
    const da = {}, truoc = {}; if (cu) cu.kv.forEach(k => k.nv.forEach(x => { truoc[x.tu] = 1; })); const R = await rosterRange(env, a, z).catch(() => ({}));
    const kv = KVS.map(([t, w], i) => ({ t, w, nv: (AS[w] || []).filter(n => !da[n] && (da[n] = 1)).map((n, j) => {
      const l = (Y.w[w] || []).filter(x => !truoc[x]), x = O[n]; let ng = addDays_(a, 7 + Math.min(2, i >> 1)); for (let q = 0; q < 6 && ((R[ng] || {})[n] || {}).c === 'OFF'; q++) ng = addDays_(ng, 1); const o = { n, tu: l[j] || (Y.w[w] || [])[j] || '', ng, to: 50, loa: '', gl: (j % 2 ? 'Chiều ' : 'Sáng ') + dm(ng), kn: 'Tiktok', nd: 'Làm content ít nhất 1 clip/ngày', td: 'Mỗi ngày', tp: '', sp: '', gp: '', gc: '', tot: '', kem: '' };
      o.loa = o.tu ? o.tu + ' (lân cận)' : ''; return x ? ghepTR(o, x) : o;
    }) })); return { kv };
  }
  function ghepTR(o, x) { if (x.t.length) { o.tu = x.t.slice(0, 12).join(', ') + (x.t.length > 12 ? ' và ' + (x.t.length - 12) + ' tuyến khác' : ''); o.to = x.q || o.to; if (x.d.length) { const D = [...new Set(x.d)].sort(); o.ng = D.length === 1 ? D[0] : gomNgay(D); } } if (x.r.length) { o.gl = x.r.slice(0, 8).join('\n'); if (x.ar.length) o.loa = x.ar.join(', '); } return o; }

  async function lay(env, th) { const B = {}; (await all(env, 'SELECT * FROM kh_ban WHERE th=?', th)).forEach(r => { B[r.k] = ban(r); }); return B; }
  async function tao(env, th, by, P) {
    const B = await lay(env, th); if (B.ch && B.tn && B.pc) return B; const cu = ban(await one(env, "SELECT * FROM kh_ban WHERE th=? AND k='tn'", thCong(th, -1)));
    const D = { ch: async () => nenCh(env, th, P), tn: async () => nenTn(env, th, P, cu && cu.d), pc: async () => ({ a: {} }) };
    for (const k of ['ch', 'tn', 'pc']) if (!B[k]) await run(env, 'INSERT OR IGNORE INTO kh_ban(th,k,d,st,ver,by_,at) VALUES(?,?,?,?,1,?,?)', th, k, JSON.stringify(await D[k]()), 'nhap', by, now()); return lay(env, th);
  }
  /** Phần còn trống trước khi gửi duyệt */
  function thieu(k, B, th, cf) {
    const d = B[k] && B[k].d, L = []; if (!d) return ['Chưa soạn'];
    if (k === 'ch') { d.co.forEach((x, i) => { const t = [!x.sp && 'sản phẩm', !x.hd && 'hành động', !docNgay(x.tg, th).length && 'thời gian', !(x.m || []).length && !x.dl && 'đo lường'].filter(Boolean); if (t.length) L.push('Cơ hội ' + (i + 1) + ' thiếu ' + t.join(', ')); }); d.le.v.forEach(x => { const t = [!docNgay(x.tg, th).length && 'thời gian', !x.ng && 'người phụ trách', !(x.m || []).length && 'đo lường'].filter(Boolean); if (t.length) L.push(x.cv + ' thiếu ' + t.join(', ')); }); if (!d.co.length) L.push('Chưa có cơ hội nào'); }
    if (k === 'tn') d.kv.forEach(q => { if (!q.nv.length) L.push(q.t + ' chưa có người'); q.nv.forEach(x => { const t = [!x.tu && 'tuyến', !x.ng && 'ngày', !x.to && 'số tờ', !x.loa && 'chỗ chạy loa'].filter(Boolean); if (t.length) L.push(short(x.n) + ' thiếu ' + t.join(', ')); }); });
    if (k === 'pc') { const t = cf.vt.filter(v => !(d.a || {})[v.id]); if (t.length) L.push('Còn ' + t.length + '/' + cf.vt.length + ' vị trí chưa có ảnh'); } return L;
  }
  /** Làm sạch nội dung gửi từ máy */
  function sach(k, d, cu, cf) {
    const id = x => /^[a-z0-9]{4,10}$/.test(x || '') ? x : maD(), mm = l => (Array.isArray(l) ? l : []).filter(q => q && DOK.indexOf(q.k) >= 0).slice(0, 4).map(q => q.k === 'tay' ? { k: 'tay' } : { k: q.k, so: Math.max(0, Math.min(1e6, Math.round(+q.so || 0))) }).filter(q => q.k === 'tay' || q.so > 0);
    if (k === 'ch') return { km: chu(d.km, 6000), lich: (d.lich || []).filter(x => x && isDay(x.a) && isDay(x.b) && x.a <= x.b && gon(x.t)).slice(0, 80).map(x => ({ id: id(x.id), r: ['v', 'k', 'e'].indexOf(x.r) >= 0 ? x.r : 'k', c: /^(km|doi|ev|le|mua|lr|lc|cty|ct)$/.test(x.c) ? x.c : 'km', a: x.a, b: x.b, t: gon(x.t, 160) })),
      co: (d.co || []).slice(0, 12).map(x => ({ id: id(x.id), t: gon(x.t, 160), sp: chu(x.sp, 600), hd: chu(x.hd, 3000), tg: gon(x.tg, 120), ts: gon(x.ts, 80), ng: gon(x.ng, 80), dl: chu(x.dl, 300), m: mm(x.m) })), le: { t: gon((d.le || {}).t, 300), v: ((d.le || {}).v || []).slice(0, 40).map(x => ({ id: id(x.id), n: gon(x.n, 60) || 'Khác', cv: gon(x.cv, 200), ct: chu(x.ct, 2000), tg: gon(x.tg, 160), ng: gon(x.ng, 80), m: mm(x.m) })) } };
    if (k === 'tn') return { kv: KVS.map(([t, w], i) => ({ t, w, nv: (((d.kv || [])[i] || {}).nv || []).slice(0, 12).map(x => { const o = { n: gon(x.n, 60), ng: gon(x.ng, 60), to: Math.max(0, Math.min(1e5, Math.round(+x.to || 0))) }; ['tu', 'loa', 'gl', 'lng', 'kn', 'nd', 'td', 'tp', 'sp', 'gp', 'gc', 'tot', 'kem'].forEach(f => { o[f] = chu(x[f], 500); }); return o; }).filter(x => x.n) })) };
    const a = {}; cf.vt.forEach(v => { const x = (cu.a || {})[v.id]; if (x) a[v.id] = x; }); return { a };
  }

  async function mini(env, s) {
    if (s.level < 2) return null; const nay = nowInfo_().date, lap = thLap(nay), th = nay.slice(0, 7), R = await all(env, 'SELECT th,k,st FROM kh_ban WHERE th=?', lap), S = R.map(r => r.st), tt = (await kvGet(env, 'kh_tt')) || {};
    const o = { th: lap, lap: +nay.slice(8, 10) >= 25, n: 3, cho: S.filter(x => x === 'cho').length, duyet: S.filter(x => x === 'duyet').length, ad: s.role === 'admin', cham: tt.th === th ? tt.cham || 0 : 0, lech: tt.th === lap ? tt.lech || 0 : 0 }; return o.lap || o.cho || o.cham ? o : null;
  }
  async function cron(env) {
    const t = nowInfo_(), d = t.date;
    if (t.min % 30 < 5) {   // sổ bài Fanpage theo ngày (chat_posts chỉ giữ 10 bài mới nhất)
      const p = ((await kvGet(env, 'chat_posts')) || {}).items || [], F = (await kvGet(env, 'kh_fb')) || {}; let doi = 0; p.forEach(x => { const k = new Date(x.at + 7 * 3600e3).toISOString().slice(0, 10), l = F[k] = F[k] || []; if (l.indexOf(x.id) < 0) { l.push(x.id); doi = 1; } });
      if (doi) { const z = addDays_(d, -120); Object.keys(F).forEach(k => { if (k < z) delete F[k]; }); await kvSet(env, 'kh_fb', F); }
    }
    if (t.min < 540 || t.min > 1200) return; const n = (await kvGet(env, 'kh_ngay')) || {}; if (n.d === d) return; await kvSet(env, 'kh_ngay', { d });
    const P = await nguoi(env), nay = d.slice(0, 7), lap = +d.slice(8, 10) >= 25, B0 = await lay(env, nay), tt = { th: nay, cham: 0, lech: 0 };
    if (B0.ch) { const C = await doiChieu(env, nay, B0, P), vao = C.viec.filter(x => x.a === d && x.st !== 'dat'), ch = C.viec.filter(x => x.st === 'cham'), khong = C.viec.filter(x => x.z === addDays_(d, -1) && x.st === 'khong'); tt.cham = ch.length; if (!lap) tt.lech = C.lech.length;
      const L = [vao.length ? 'Bắt đầu hôm nay: ' + vao.map(x => x.t).join(', ') : '', ch.length ? 'Đang chậm: ' + ch.map(x => x.t).join(', ') : '', khong.length ? 'Hết hạn chưa đạt: ' + khong.map(x => x.t).join(', ') : ''].filter(Boolean); if (L.length) await toQL(env, { kind: 'kh', title: 'Kế hoạch tháng ' + +nay.slice(5) + (ch.length ? ': ' + ch.length + ' việc đang chậm' : ''), body: L.join('\n').slice(0, 600), url: '/#kehoach=' + nay }); }
    if (lap) {
      const th = thCong(nay, 1), moi = !(await lay(env, th)).ch, B = await tao(env, th, 'App', P), con = ['ch', 'tn', 'pc'].filter(k => ['nhap', 'tra'].indexOf(B[k].st) >= 0), cho = ['ch', 'tn', 'pc'].filter(k => B[k].st === 'cho'); tt.th = th; tt.lech = ((await doiChieu(env, th, B, P)) || { lech: [] }).lech.length;
      if (con.length) await bao(env, { title: (moi ? 'Lập kế hoạch tháng ' : 'Kế hoạch tháng ') + +th.slice(5) + (moi ? '' : ' chưa xong'), body: (moi ? 'App đã soạn nháp. ' : '') + 'Còn ' + con.map(k => PHAN[k]).join(', '), url: '/#kehoach=' + th, replace: true });
      if (cho.length) await notify(env, { kind: 'kh', admin: true, staff: false, title: 'Kế hoạch tháng ' + +th.slice(5) + ' chờ duyệt', body: cho.map(k => PHAN[k]).join(', '), url: '/#kehoach=' + th });
      tt.th = nay; tt.lapLech = tt.lech; } await kvSet(env, 'kh_tt', tt);
  }
  const phan = b => { if (!PHAN[b.k] || !isTh(b.th)) fail(400, 'Thiếu phần kế hoạch.'); return b.k; };
  const adm = s => { if (s.role !== 'admin') fail(403, 'Chỉ Quản lý duyệt và ghi lên Drive.'); };
  const fileOf = (cf, k) => { const f = k === 'ch' ? cf.ch : k === 'tn' ? cf.tn : ''; if (!f) fail(400, 'Chưa có link file trên Drive.'); return f; };

  return {
    _cron: cron, _mini: mini,
    'GET /api/kh': async (env, req, url) => {
      const s = await session(env, req, 2), nay = nowInfo_().date, lap = thLap(nay), max = thCong(nay.slice(0, 7), 1), q = url.searchParams.get('th'), th = isTh(q) && q <= max ? q : lap, cf = await cfgOf(env), P = await nguoi(env);
      const B = th >= lap ? await tao(env, th, byOf(s), P) : await lay(env, th), C = await doiChieu(env, th, B, P), kq = {}; if (C && th <= nay.slice(0, 7)) P.S.forEach(n => { const k = kqNv(C.T.NV[n], 1); if (k) kq[n] = k; });
      const o = { nay, th, lap, max, ad: s.role === 'admin', S: P.S, ql: await ql(env), nhan: P.nhan, vt: cf.vt, folder: cf.folder ? 'https://drive.google.com/drive/folders/' + cf.folder : '', noi: !!(cf.ch && cf.tn && cf.ngoai && cf.trong), B: {}, viec: C ? C.viec : [], lech: C ? C.lech : [], C: C ? C.C : null, kq, tuyen: (await tuyen(env)).w };
      Object.keys(B).forEach(k => { const x = B[k]; o.B[k] = { d: x.d, st: x.st, ver: x.ver, by: x.by_, at: x.at, gui: x.gui, guiAt: x.gui_at, ly: x.ly, ghi: x.ghi_at, moi: x.ghi_ver > 0 && x.ghi_ver !== x.ver, thieu: thieu(k, B, th, cf) }; }); return o;
    },
    'POST /api/kh/luu': async (env, req) => {
      const s = await session(env, req, 2), b = await body(req), k = phan(b), cf = await cfgOf(env), r = ban(await one(env, 'SELECT * FROM kh_ban WHERE th=? AND k=?', b.th, k)); if (!r) fail(404, 'Chưa có kế hoạch tháng này.'); if (k === 'pc') fail(400, 'Phần cứng chỉ có ảnh.'); if (r.st === 'cho' && s.role !== 'admin') fail(400, 'Đang chờ duyệt. Bấm Rút lại để sửa.');
      const u = await run(env, "UPDATE kh_ban SET d=?,ver=ver+1,by_=?,at=?,st=CASE WHEN st='cho' THEN 'cho' ELSE 'nhap' END WHERE th=? AND k=? AND ver=?", JSON.stringify(sach(k, b.d || {}, r.d, cf)), byOf(s), now(), b.th, k, +b.ver); if (!u.meta.changes) fail(409, 'Người khác vừa sửa phần này. Mở lại để xem bản mới.'); return { ok: 1 };
    },
    'POST /api/kh/soan-lai': async (env, req) => { const s = await session(env, req, 2), b = await body(req), k = phan(b), P = await nguoi(env); if (k === 'pc') fail(400, 'Không áp dụng.'); const r = await one(env, 'SELECT st FROM kh_ban WHERE th=? AND k=?', b.th, k); if (r && r.st === 'cho') fail(400, 'Đang chờ duyệt.'); const cu = ban(await one(env, "SELECT * FROM kh_ban WHERE th=? AND k='tn'", thCong(b.th, -1))), d = k === 'ch' ? await nenCh(env, b.th, P) : await nenTn(env, b.th, P, cu && cu.d); await run(env, "UPDATE kh_ban SET d=?,ver=ver+1,by_=?,at=?,st='nhap' WHERE th=? AND k=?", JSON.stringify(d), byOf(s), now(), b.th, k); return { ok: 1 }; },
    /** Tài nguyên: lấy lại tuyến, ngày, số tờ, roadshow từ Tờ rơi, giữ phần còn lại */
    'POST /api/kh/toroi': async (env, req) => {
      await session(env, req, 2); const b = await body(req); if (!isTh(b.th)) fail(400, 'Thiếu tháng.'); const P = await nguoi(env), T = await soThat(env, b.th + '-01', cuoiT(b.th), P), O = await tuToRoi(env, b.th, P, T, await tuyen(env)); const o = {}; Object.keys(O).forEach(n => { o[n] = ghepTR({}, O[n]); }); return { nv: o };
    },
    'POST /api/kh/may': async (env, req) => {
      await session(env, req, 2); const b = await body(req), km = chu(b.km, 6000); if (!isTh(b.th) || km.length < 20) fail(400, 'Dán nội dung chương trình khuyến mãi trước.');
      const p = 'Bạn là quản lý siêu thị Điện Máy Xanh ở Đà Nẵng, soạn "Cơ hội bán hàng" tháng ' + b.th.slice(5) + '/' + b.th.slice(0, 4) + '.\nCHỈ dùng chương trình khuyến mãi có trong phần CTKM dưới đây, không tự nghĩ thêm mức giảm, sản phẩm hay ngày.\nMỗi chương trình thành 1 mục (gộp chương trình trùng ngày và cùng loại hàng), tối đa 8 mục.\nTrả JSON {"ds":[{"t":"tên ngắn kèm ngày, VD Tuần lễ laptop (05–11/01)","sp":"sản phẩm và mức ưu đãi đúng theo CTKM","hd":"3 đến 6 việc cụ thể, mỗi việc 1 dòng, đánh số 1. 2. 3.","a":"YYYY-MM-DD ngày bắt đầu","b":"YYYY-MM-DD ngày kết thúc","ts":"tần suất, VD Mỗi ngày"}]}.\nViệc chỉ chọn trong: đăng bài Fanpage và share nhóm khu vực, clip TikTok, phát tờ rơi theo tuyến, roadshow, nhắn Zalo khách cũ, gọi khách còn tham khảo, trưng bày, popup giá, dựng rạp, bán hàng lưu động, chuẩn bị tồn kho, họp đầu ca. Viết tiếng Việt ngắn, rõ, không dùng dấu gạch ngang dài.\nCTKM:\n' + km;
      const r = (await gemini(env, p, null, null, 1)).r, L = (Array.isArray(r) ? r : r.ds || []).filter(x => x && x.t && isDay(x.a) && isDay(x.b) && x.a <= x.b).slice(0, 8), m0 = b.th + '-01', m1 = cuoiT(b.th); if (!L.length) fail(400, 'Máy không tách được chương trình nào. Dán rõ tên, ngày và sản phẩm rồi thử lại.');
      return { ds: L.map(x => { const n = Math.min(14, Math.round((Date.parse(x.b) - Date.parse(x.a)) / 864e5) + 1), hd = chu(x.hd, 3000), co = q => q.test(hd.toLowerCase().normalize('NFC')), m = [co(/tờ rơi/) && { k: 'toroi', so: 1000 }, co(/roadshow/) && { k: 'loa', so: Math.min(3, n) }, co(/tiktok|clip/) && { k: 'tiktok', so: Math.max(5, n) }, co(/đăng bài|fanpage/) && { k: 'fb', so: Math.max(1, Math.round(n / 3)) }].filter(Boolean); return { id: maD(), t: gon(x.t, 160), sp: chu(x.sp, 600), hd, tg: cachT(x.a, x.b), ts: gon(x.ts, 80) || 'Mỗi ngày', ng: 'QL - TC', dl: '', m: m.length ? m : [{ k: 'tay' }], a: x.a, b: x.b, ngoai: x.b < m0 || x.a > m1 ? 1 : 0 }; }) };
    },
    'POST /api/kh/gui': async (env, req) => {
      const s = await session(env, req, 2), b = await body(req), k = phan(b); if (b.rut) { await run(env, "UPDATE kh_ban SET st='nhap' WHERE th=? AND k=? AND st='cho'", b.th, k); return { ok: 1 }; }
      const u = await run(env, "UPDATE kh_ban SET st='cho',gui=?,gui_at=?,ly='' WHERE th=? AND k=? AND st IN ('nhap','tra')", byOf(s), now(), b.th, k); if (!u.meta.changes) fail(400, 'Phần này đang chờ duyệt hoặc đã duyệt.');
      await notify(env, { kind: 'kh', admin: true, staff: false, title: 'Duyệt kế hoạch tháng ' + +b.th.slice(5) + ': ' + PHAN[k], body: byOf(s) + ' vừa gửi', url: '/#kehoach=' + b.th }); return { ok: 1 };
    },
    'POST /api/kh/tra': async (env, req) => {
      const s = await session(env, req, 2), b = await body(req), k = phan(b), ly = chu(b.ly, 400); adm(s); if (ly.length < 3) fail(400, 'Ghi cần sửa gì.'); const r = await one(env, "SELECT * FROM kh_ban WHERE th=? AND k=? AND st='cho'", b.th, k); if (!r) fail(400, 'Phần này không chờ duyệt.');
      await run(env, "UPDATE kh_ban SET st='tra',ly=? WHERE th=? AND k=?", ly, b.th, k); for (const n of await ql(env)) await notify(env, { kind: 'kh', admin: false, staff: [n], force: true, title: 'Sửa lại kế hoạch tháng ' + +b.th.slice(5) + ': ' + PHAN[k], body: ly, url: '/#kehoach=' + b.th }); return { ok: 1 };
    },
    /** File gốc trên Drive cho máy người duyệt sửa */
    'GET /api/kh/file': async (env, req, url) => { adm(await session(env, req, 2)); const f = fileOf(await cfgOf(env), url.searchParams.get('k')); const r = await google.gfetch(new Ctx(env), DRV + encodeURIComponent(f) + '?alt=media&supportsAllDrives=true'); return new Response(r.body, { headers: { 'content-type': 'application/octet-stream', 'cache-control': 'no-store' } }); },
    /** Duyệt: chép bản đang có vào thư mục riêng tư rồi ghi đè đúng file đó */
    'POST /api/kh/ghi': async (env, req, url) => {
      const s = await session(env, req, 2), q = url.searchParams, b = { k: q.get('k'), th: q.get('th') }, k = phan(b); adm(s); const cf = await cfgOf(env), f = fileOf(cf, k), by = new Uint8Array(await req.arrayBuffer()), G = new Ctx(env);
      if (by.length < 5000 || by.length > 12e6 || by[0] !== 0x50 || by[1] !== 0x4b) fail(400, 'File chưa đúng, chưa ghi gì lên Drive.'); const r = await one(env, 'SELECT ver FROM kh_ban WHERE th=? AND k=?', b.th, k); if (!r || r.ver !== +q.get('ver')) fail(409, 'Kế hoạch vừa được sửa. Mở lại để xem bản mới.');
      if (await one(env, 'SELECT 1 x FROM kh_ban WHERE th>? AND k=? AND ghi_at>0', b.th, k)) fail(400, 'File trên Drive đã là kế hoạch tháng sau, không ghi lại tháng cũ được.');
      if (!cf.luu) { cf.luu = await google.findOrCreateFolder(G, await google.rootFolder(G), 'Kế hoạch (bản lưu)'); await kvSet(env, 'kh_cfg', cf); }
      const t = nowInfo_(), thu = q.get('thu') === '1', c = await (await google.gfetch(G, DRV + encodeURIComponent(f) + '/copy?supportsAllDrives=true&fields=id', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: PHAN[k] + (thu ? ' (thử) T' : ' trước khi ghi T') + +b.th.slice(5) + ' ' + t.date + ' ' + t.hm.replace(':', 'h'), parents: [cf.luu] }) })).json();
      if (thu) { await google.gfetch(G, UPD + encodeURIComponent(c.id) + '?uploadType=media&supportsAllDrives=true&fields=id', { method: 'PATCH', headers: { 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }, body: by }); return { link: 'https://drive.google.com/file/d/' + c.id + '/view' }; }
      await google.gfetch(G, UPD + encodeURIComponent(f) + '?uploadType=media&supportsAllDrives=true&fields=id', { method: 'PATCH', headers: { 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }, body: by });
      await run(env, "UPDATE kh_ban SET st='duyet',ghi_at=?,ghi_ver=ver,ly='' WHERE th=? AND k=?", now(), b.th, k); const g = await one(env, 'SELECT gui FROM kh_ban WHERE th=? AND k=?', b.th, k), Q = await ql(env); if (g && Q.indexOf(g.gui) >= 0) await notify(env, { kind: 'kh', admin: false, staff: [g.gui], force: true, title: 'Đã duyệt kế hoạch tháng ' + +b.th.slice(5) + ': ' + PHAN[k], body: 'Đã cập nhật lên Drive', url: '/#kehoach=' + b.th }); return { ok: 1 };
    },
    /** Phần cứng: đưa ảnh 1 vị trí vào đúng thư mục Bên ngoài / Bên trong. Vị trí có ảnh cũ thì thay nội dung ảnh, link giữ nguyên. het = ảnh cuối, đánh dấu đã duyệt */
    'POST /api/kh/ghi-anh': async (env, req) => {
      const s = await session(env, req, 2), b = Object.assign(await body(req), { k: 'pc' }); phan(b); adm(s); const cf = await cfgOf(env), r = ban(await one(env, "SELECT * FROM kh_ban WHERE th=? AND k='pc'", b.th)), G = new Ctx(env); if (!r) fail(404, 'Chưa có kế hoạch tháng này.');
      if (await one(env, "SELECT 1 x FROM kh_ban WHERE th>? AND k='pc' AND ghi_at>0", b.th)) fail(400, 'Thư mục trên Drive đã là ảnh tháng sau, không ghi lại tháng cũ được.');
      if (b.het) { await run(env, "UPDATE kh_ban SET st='duyet',ghi_at=?,ghi_ver=ver,ly='' WHERE th=? AND k='pc'", now(), b.th); return { ok: 1 }; }
      const v = cf.vt.find(x => x.id === b.vt), a = v && (r.d.a || {})[v.id], fd = v && (v.k === 'n' ? cf.ngoai : cf.trong); if (!a) fail(400, 'Vị trí này chưa có ảnh.'); if (!fd) fail(400, 'Chưa có thư mục Phần cứng trên Drive.'); if (a.ghi) return { ok: 1 };
      const by = new Uint8Array(await (await google.gfetch(G, DRV + encodeURIComponent(a.f) + '?alt=media')).arrayBuffer()), ten = v.t + '.jpg'; let id = cf.pc[v.id], ok = 0;
      if (id) try { await google.gfetch(G, UPD + encodeURIComponent(id) + '?uploadType=media&supportsAllDrives=true&fields=id', { method: 'PATCH', headers: { 'Content-Type': 'image/jpeg' }, body: by }); ok = 1; } catch (e) { if (!/Google 404/.test(e.message)) throw e; }
      if (!ok) { id = await google.upload(G, fd, ten, 'image/jpeg', by, false); const c2 = await cfgOf(env); c2.pc[v.id] = id; await kvSet(env, 'kh_cfg', c2); }
      r.d.a[v.id].ghi = 1; await run(env, "UPDATE kh_ban SET d=json_set(d,'$.a.' || ? || '.ghi',1) WHERE th=? AND k='pc'", v.id, b.th); return { ok: 1 };
    },
    'POST /api/kh/anh': async (env, req) => {
      const s = await session(env, req, 2), b = Object.assign(await body(req), { k: 'pc' }), cf = await cfgOf(env); phan(b); const v = cf.vt.find(x => x.id === b.vt); if (!v) fail(400, 'Không có vị trí này.'); const r = await one(env, "SELECT st FROM kh_ban WHERE th=? AND k='pc'", b.th); if (!r) fail(404, 'Chưa có kế hoạch tháng này.'); if (r.st === 'cho' && s.role !== 'admin') fail(400, 'Đang chờ duyệt. Bấm Rút lại để sửa.');
      const m = /^data:image\/jpeg;base64,(.+)$/.exec(String(b.img || '')); if (!m) fail(400, 'File không phải ảnh hợp lệ.'); const bin = atob(m[1]); if (bin.length > 8 * 1024 * 1024) fail(400, 'Ảnh quá lớn.'); const by = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) by[i] = bin.charCodeAt(i);
      const G = new Ctx(env); let f = await kvGet(env, 'kh_fd'); if (!f || f.k !== b.th) { f = { k: b.th, id: await google.findOrCreateFolder(G, await google.findOrCreateFolder(G, await google.rootFolder(G), 'Phần cứng'), b.th) }; await kvSet(env, 'kh_fd', f); }
      const id = await google.upload(G, f.id, v.t + ' ' + nowInfo_().stamp + '.jpg', 'image/jpeg', by, false); await run(env, 'INSERT INTO kh_anh(id,by_,at) VALUES(?,?,?)', id, byOf(s), now());
      await run(env, "UPDATE kh_ban SET d=json_set(d,'$.a.' || ?, json(?)),ver=ver+1,by_=?,at=?,st=CASE WHEN st='cho' THEN 'cho' ELSE 'nhap' END WHERE th=? AND k='pc'", v.id, JSON.stringify({ f: id, at: now(), by: byOf(s) }), byOf(s), now(), b.th); return { id };
    },
    'GET /api/kh/anh': async (env, req, url) => { await session(env, req, 2); const id = url.searchParams.get('id'); if (!(await one(env, 'SELECT 1 x FROM kh_anh WHERE id=?', id || ''))) fail(404, 'Không có ảnh này.'); const r = await google.gfetch(new Ctx(env), DRV + encodeURIComponent(id) + '?alt=media'); return new Response(r.body, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'private, max-age=86400', 'x-content-type-options': 'nosniff' } }); },
    'POST /api/kh/tick': async (env, req) => { const s = await session(env, req, 2), b = await body(req); if (!isTh(b.th) || !/^[cl]:[a-z0-9]{4,10}$/.test(b.ma || '')) fail(400, 'Thiếu việc.'); if (b.bo) await run(env, 'DELETE FROM kh_tick WHERE th=? AND ma=?', b.th, b.ma); else await run(env, 'INSERT INTO kh_tick(th,ma,by_,at,gc) VALUES(?,?,?,?,?) ON CONFLICT(th,ma) DO UPDATE SET by_=excluded.by_,at=excluded.at,gc=excluded.gc', b.th, b.ma, byOf(s), now(), gon(b.gc, 200)); return { ok: 1 }; },
    'POST /api/kh/cfg': async (env, req) => {
      const s = await session(env, req, 2), b = await body(req), c = await cfgOf(env), ma = x => (/(?:\/d\/|\/folders\/|[?&]id=)([\w-]{20,})/.exec(String(x || '')) || /^([\w-]{20,})$/.exec(String(x || '').trim()) || [])[1];
      if (b.vt) { const L = b.vt.map(v => ({ id: /^[a-z0-9]{2,10}$/.test(v.id || '') ? v.id : maD(), k: v.k === 't' ? 't' : 'n', t: gon(v.t, 60) })).filter(v => v.t).slice(0, 40); if (!L.length) fail(400, 'Cần ít nhất 1 vị trí.'); c.vt = L; }
      if (b.link) { adm(s); for (const [k, t] of [['folder', 'Thư mục kế hoạch'], ['ch', 'File Cơ hội'], ['tn', 'File Tài nguyên'], ['ngoai', 'Thư mục Bên ngoài'], ['trong', 'Thư mục Bên trong']]) if (b.link[k]) { const x = ma(b.link[k]); if (!x) fail(400, t + ': link chưa đúng.'); if (c[k] !== x && (k === 'ngoai' || k === 'trong')) c.vt.forEach(v => { if ((v.k === 'n') === (k === 'ngoai')) delete c.pc[v.id]; }); c[k] = x; } }
      await kvSet(env, 'kh_cfg', c); return { ok: 1 };
    }
  };
}
