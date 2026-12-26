// Cam kết doanh thu, thi đua (24/12, app 4.53.0, anh duyệt hình mẫu; chạy thật từ 01/01/2027 = ck_cfg.tu).
// Mỗi tuần 2 kỳ: thứ 2 → hết thứ 5 (chấm thứ 6), thứ 6 → hết chủ nhật (chấm thứ 2). NV yếu doanh thu (dự kiến < 80% target) hoặc yếu thi đua (đạt < 1/3 số môn) phải cam kết:
// yếu gì cam kết nấy, thi đua chọn 2 môn, không dưới mức thấp nhất app tính. 7 ngày đầu tháng chọn người theo số tháng trước.
// Chưa đạt: lần 1 gặp quản lý · lần 2 roadshow độc lập tìm khách, khoá đăng ký OFF T6, T7, CN · từ lần 3 tăng ca quan sát, kỳ sau quản lý đặt số. Đạt thì bớt 1 lần. Đếm lại mỗi tháng.
// Không đạt số KHÔNG ghi vi phạm; chỉ ghi khi không gửi cam kết, không chốt số cuối ca. KHÔNG làm phần phạt tiền, trừ lương.
// Số bán: doanh thu = ảnh Cuối ngày (kv wk:<ngày>, tuan.js) · môn thi đua = lũy kế ảnh cá nhân cuối kỳ trừ lũy kế trước kỳ (bảng ck_luy, hàm chup).
import { Ctx, nowInfo_, addDays_, isoDow_, toMin_ } from './gas/core.js';
import { rosterRange } from './roster.js';
import { maMap, khopMon } from './dash.js';
import * as google from './google.js';

const DEF = { on: 1, tu: '2027-01-01', dt: 80, mon: 33, them: 25, khach: 10 };
export const MUC = { 1: 'Gặp quản lý', 2: 'Roadshow tìm khách', 3: 'Tăng ca quan sát' };
export const MON_CAN = ['Tivi', 'Tủ lạnh', 'Máy lạnh', 'Máy giặt', 'Điện thoại', 'Laptop', 'Gia dụng', 'Khác'];   // giống LEAD_NEEDS của toroi.js
export const GOI = ['Quan tâm', 'Hẹn ghé', 'Chưa cần', 'Không nghe máy'];
const KHU = ['Mỹ An', 'An Thượng', 'Khuê Mỹ', 'Hòa Hải'];
const now = () => Date.now();
const clean = (s, n) => String(s == null ? '' : s).normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, n || 120);
const vn = ms => new Date(ms + 7 * 3600e3).toISOString();
const luc = (d, m) => Date.parse(d + 'T00:00:00+07:00') + m * 6e4;
const hm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
const dm = d => d.slice(8, 10) + '/' + d.slice(5, 7);
const thu = d => (isoDow_(d) === 7 ? 'CN' : 'T' + (isoDow_(d) + 1)) + ' ' + dm(d);
const short = n => String(n || '').replace(/\s*\(.*\)$/, '');
const js = (s, v) => { try { return JSON.parse(s) || v; } catch { return v; } };
const so = v => v == null || v === '' || !isFinite(+v) ? null : +v;
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
const isDay = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '') && !isNaN(Date.parse(d + 'T00:00:00Z'));
const soNgayThang = d => new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7), 0)).getUTCDate();
const ten1 = d => d.slice(0, 8) + '01';
/** 12.5 → "12,5" */
export const soT = v => String(r1(+v || 0)).replace('.', ',');
export const dvT = (v, sl) => soT(v) + (sl ? ' cái' : ' tr');

/** Kỳ chứa ngày d: {ky, den} */
export function kyOf(d) { const w = isoDow_(d); return w <= 4 ? { ky: addDays_(d, 1 - w), den: addDays_(d, 4 - w) } : { ky: addDays_(d, 5 - w), den: addDays_(d, 7 - w) }; }
export const kyT = K => isoDow_(K.ky) === 1 ? 'T2 đến T5' : 'T6 đến CN';
export function ngayKy(K) { const o = []; for (let d = K.ky; d <= K.den; d = addDays_(d, 1)) o.push(d); return o; }
/** Kỳ vắt qua cuối tháng thì tách theo tháng, vì lũy kế về 0 */
export function doanThang(a, den) { const o = []; while (a <= den) { const e = a.slice(0, 8) + String(soNgayThang(a)).padStart(2, '0'), b = e < den ? e : den; o.push([a, b]); a = addDays_(b, 1); } return o; }
/** Ngày cuối của số lũy kế trên Dashboard: "23/12" + ngày up ảnh → 2026-12-23 */
export function ngayLK(L) {
  const m = /^(\d{1,2})\/(\d{1,2})/.exec(String((L && L.denHetNgay) || '')), u = /(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(String((L && (L.ngayDL || L.capNhat)) || ''));
  if (!m || !u) return '';
  return (+m[2] > +u[2] ? +u[3] - 1 : +u[3]) + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0');
}
/** Làm tròn lên mức cam kết: môn đếm cái ít nhất 1; môn tính tiền bước 1 tr, môn nhỏ bước 0,5 hoặc 0,1 */
export const buoc = (v, sl) => sl ? 1 : v > 3 ? 1 : v > 0.8 ? 0.5 : 0.1;
export const tron = (v, sl) => { const b = buoc(v, sl); return Math.max(b, r1(Math.ceil(r2(v / b) - 0.001) * b)); };
const TEN = [[/^trả chậm \(không/i, 'Trả chậm, Ví trả sau'], [/^trả chậm home/i, 'Home Credit'], [/^hút bụi/i, 'Hút bụi, Lọc khí, Hút ẩm'], [/^máy giặt/i, 'Giặt, Sấy, Rửa chén'], [/^tủ lạnh/i, 'Tủ lạnh, đông, mát'], [/^vay tiền/i, 'Vay, Mở thẻ'], [/^điện thoại vivo/i, 'Vivo, Realme'], [/^điện thoại oppo/i, 'OPPO'], [/^bảo hiểm tổng/i, 'Bảo hiểm'], [/^tablet/i, 'Tablet, Android'], [/^đồng hồ/i, 'Đồng hồ'], [/^máy lạnh/i, 'Máy lạnh']];
export const tenMon = t => { const x = TEN.find(y => y[0].test(t)); return x ? x[1] : clean(t, 40); };
/** Hạn gửi cam kết: 12:00 ngày mở kỳ; vào ca trễ thì 1 giờ sau khi vào ca; nghỉ thì ngày làm kế tiếp trong kỳ. 0 = nghỉ hết kỳ */
export function hanGui(K, ca, mo) {
  for (const d of ngayKy(K)) {
    const c = ca(d); if (c && c.c !== 'W') continue;
    const a = c && c.ranges.length ? Math.min(...c.ranges.map(x => x[0])) : 480;
    return d === K.ky ? Math.max(luc(d, 720), luc(d, a + 60), mo + 2 * 3600e3) : Math.max(luc(d, Math.max(a + 60, 600)), mo + 2 * 3600e3);
  }
  return 0;
}
/** Đạt khi đủ hết (cho lệch do làm tròn: 0,5 tr doanh thu, 0,05 tr môn). bo = môn không có mốc để tính, bỏ qua */
export function chamKy(r, kq) {
  const mon = r.mon.map((m, i) => kq.mon[i] == null || kq.mon[i] + (m.sl ? 0 : 0.05) >= m.so);
  return { dt: r.dt == null || kq.dt + 0.5 >= r.dt, mon, dat: (r.dt == null || kq.dt + 0.5 >= r.dt) && mon.every(Boolean) };
}

export function ckRoutes(H) {
  const { session, body, kvGet, kvSet, notify, staffNames, fail, toQL, addVp, chotLai } = H;
  const all = async (env, sql, ...a) => (await env.DB.prepare(sql).bind(...a).all()).results || [];
  const one = (env, sql, ...a) => env.DB.prepare(sql).bind(...a).first();
  const run = (env, sql, ...a) => env.DB.prepare(sql).bind(...a).run();
  const me = s => s.role === 'admin' ? '' : s.name, byOf = s => s.role === 'admin' ? 'Quản lý' : s.name;
  const cfgOf = async env => Object.assign({}, DEF, (await kvGet(env, 'ck_cfg')) || {});
  const row = r => r && Object.assign({}, r, { goi: js(r.goi, {}), mon: js(r.mon, []), viec: js(r.viec, []), kq: js(r.kq, {}) });
  const xl = x => x && Object.assign({}, x, { d: js(x.d, {}) });
  const log = (o, s) => (o.ls ? o.ls + '\n' : '') + vn(now()).slice(11, 16) + ' ' + dm(vn(now())) + ' ' + s;
  const bao = (env, n, title, b, id) => notify(env, { kind: 'ck', title, body: b || '', url: '/#camket' + (id ? '=' + id : ''), admin: false, staff: [n], force: true });
  const baoQL = (env, title, b) => toQL(env, { kind: 'ck', title, body: b || '', url: '/#camket' });
  async function lich(env, a, b) { const R = await rosterRange(env, a, b).catch(() => ({})); return (n, d) => (R[d] || {})[n] || null; }

  /* ---------- chép lũy kế "đến hết ngày" của từng NV, chỉ khi Dashboard vừa đổi ---------- */
  async function chup(env) {
    const m = await one(env, 'SELECT MAX(at) a, COUNT(*) n FROM dash_doc').catch(() => null), c = (await kvGet(env, 'ck_cap')) || {};
    if (!m || !m.a || (m.a === c.a && m.n === c.n)) return false;
    const D = {}; (await all(env, "SELECT path,d FROM dash_doc WHERE del=0 AND (path IN ('meta/luyKeST','meta/thiDuaLuyKe') OR (path>='nhanVien/' AND path<'nhanVien0') OR (path>='thiDuaNV/' AND path<'thiDuaNV0'))")).forEach(r => { D[r.path] = js(r.d, null); });
    const L = D['meta/luyKeST'] || {}, day = ngayLK(L), q = L.quyThoiGian || {}, st = ((D['meta/thiDuaLuyKe'] || {}).rows || []).filter(x => x && x[0]);
    if (day && q.ngay && st.length) {
      const nv = Object.keys(D).filter(p => p.startsWith('nhanVien/') && D[p] && D[p].hien !== false), n = +L.soNV || nv.length || 1, khop = khopMon(st.map(x => String(x[0])));
      const ngayNV = x => x && x.capNhat ? addDays_(vn(Date.parse(x.capNhat)).slice(0, 10), -1) : '', Q = [];   // ERP cho số đến hết hôm trước ngày up ảnh; ảnh cá nhân có thể up khác ngày với ảnh siêu thị
      const put = (ma, d, day) => Q.push(env.DB.prepare('INSERT INTO ck_luy(ma,day,d) VALUES(?,?,?) ON CONFLICT(ma,day) DO UPDATE SET d=excluded.d').bind(ma, day, JSON.stringify(d)));
      put('', { soNV: n, ngay: q.ngay, tong: q.tong || 30, dt: so(L.dtqdLuyKe), mon: st.filter(x => !x[7]).map(x => [String(x[0]), x[1] === 'SL' ? 1 : 0, so(x[3]), so(x[4])]),   // x[7] = môn thiếu trên ảnh, đang giữ số cũ
        ng: (L.nganhHang || []).map(x => [String(x[0]), so(x[1]), so(x[2])]) }, day);
      for (const p of nv) {
        const v = D[p], T = D['thiDuaNV/' + p.slice(9)], dn = ngayNV(v); if (v.dt == null || !dn || dn.slice(0, 7) !== day.slice(0, 7) || (T && ngayNV(T) !== dn)) continue;
        const he = soNgayThang(dn) / +dn.slice(8), tg = so(v.targetDT != null ? v.targetDT : L.targetMoiNV), dk = v.dtDuKien != null ? +v.dtDuKien : v.dt * he, o = { ten: v.ten || '', dt: +v.dt, sl: so(v.soLuong), tg, p: tg ? Math.round(dk / tg * 100) : null, m: {}, dat: 0, n: 0 };
        if (T && Array.isArray(T.rows)) {
          const mp = new Map(); T.rows.forEach(x => { const t = khop(x[0]); if (t && !mp.has(t) && so(x[1]) != null) mp.set(t, +x[1]); });
          st.forEach(x => { const sl = x[1] === 'SL', t = String(x[0]), pc = mp.get(t) || 0, tm = so(x[4]) == null ? 0 : sl ? Math.max(1, Math.round(x[4] / n)) : x[4] / n, d = Math.round(pc * he); o.m[t] = [d, sl ? Math.round(pc / 100 * tm) : r2(pc / 100 * tm)]; o.n++; if (d >= 100) o.dat++; });
        }
        put(p.slice(9), o, dn);
      }
      Q.push(env.DB.prepare('DELETE FROM ck_luy WHERE day<?').bind(addDays_(day, -100)));
      await env.DB.batch(Q);
    }
    await kvSet(env, 'ck_cap', { a: m.a, n: m.n, day }); return true;
  }

  const wkOf = async (env, a, b) => { const o = {}; (await all(env, 'SELECT k,v FROM kv WHERE k>=? AND k<=?', 'wk:' + a, 'wk:' + b)).forEach(r => { const x = js(r.v, null); if (x && x.st != null) o[r.k.slice(3)] = x.nv || {}; }); return o; };
  /** Số đã bán trong kỳ của mọi NV: W {ngày: {ma: {dt}}} (ngày có bản Cuối ngày) · mon {ma: {tên môn: số}} · den {ma: số lũy kế tới ngày nào} · lk {ma: doanh thu theo lũy kế} */
  async function daBan(env, K) {
    const W = await wkOf(env, K.ky, K.den), D = doanThang(K.ky, K.den);
    const co = await all(env, "SELECT ma,day FROM ck_luy WHERE day>=? AND day<=? AND ma!=''", ten1(K.ky), K.den), M = {};
    co.forEach(x => (M[x.ma] = M[x.ma] || []).push(x.day)); Object.values(M).forEach(l => l.sort());
    const can = {}, cap = {}; Object.keys(M).forEach(ma => { cap[ma] = D.map(([a, b]) => { const c = M[ma].filter(d => d >= a && d <= b).pop(), g = a === ten1(a) ? '' : M[ma].filter(d => d < a && d >= ten1(a)).pop(); if (c) can[c] = 1; if (g) can[g] = 1; return { a, c, g }; }); });
    const ds = Object.keys(can), V = {}; if (ds.length) (await all(env, "SELECT ma,day,d FROM ck_luy WHERE ma!='' AND day IN (" + ds.map(() => '?').join(',') + ')', ...ds)).forEach(x => { V[x.ma + x.day] = js(x.d, {}); });
    const o = { W, mon: {}, den: {}, lk: {} };
    Object.keys(cap).forEach(ma => {
      const m = {}; let dt = 0, hut = false;
      cap[ma].forEach(({ a, c, g }) => {
        if (!c) return; if (!g && a !== ten1(a)) { hut = true; return; }   // không có mốc trước kỳ thì không biết bán bao nhiêu
        const y = V[ma + c] || {}, z = g ? V[ma + g] || {} : {}; dt += (y.dt || 0) - (z.dt || 0); Object.keys(y.m || {}).forEach(t => { m[t] = r2((m[t] || 0) + Math.max(0, y.m[t][1] - ((z.m || {})[t] || [0, 0])[1])); });
      });
      if (!hut) { o.mon[ma] = m; o.lk[ma] = r1(dt); } o.den[ma] = cap[ma][cap[ma].length - 1].c || '';
    });
    return o;
  }
  const dtNV = (B, ma, d) => +((B.W[d] || {})[ma] || {}).dt || 0;
  /** Kết quả tới lúc này của 1 dòng cam kết */
  function kqOf(r, B) { const ds = Object.keys(B.W).sort(), ngay = {}; ds.forEach(d => { ngay[d] = dtNV(B, r.ma, d); }); return { dt: r1(ds.reduce((a, d) => a + ngay[d], 0)), mon: r.mon.map(m => B.mon[r.ma] ? (B.mon[r.ma][m.t] || 0) : null), ngay, den: B.den[r.ma] || '' }; }
  /** Còn phải bán mỗi ngày làm: chia phần thiếu cho số ngày làm còn lại (kể cả hôm nay nếu chưa có số cuối ngày) */
  function canNgay(r, kq, K, nay, ca) {
    const con = ngayKy(K).filter(d => d >= nay && !(d in kq.ngay) && !(ca(r.nv, d) && ca(r.nv, d).c !== 'W')).length || 1;
    return { con, dt: r.dt == null ? null : Math.max(0, Math.ceil((r.dt - kq.dt) / con)), mon: r.mon.map((m, i) => { const t = Math.max(0, m.so - (kq.mon[i] || 0)) / con; return t ? m.sl ? Math.ceil(t) : Math.max(0.1, r1(t)) : 0; }) };
  }
  const canT = (r, c) => [c.dt ? c.dt + ' tr' : ''].concat(r.mon.map((m, i) => c.mon[i] ? m.n + ' ' + dvT(c.mon[i], m.sl) : '')).filter(Boolean).join(', ');
  const thieuT = r => { const l = []; if (r.dt != null) l.push('doanh thu ' + soT(r.kq.dt) + '/' + soT(r.dt) + ' tr'); if (r.mon.length) l.push('môn ' + (r.kq.ok || []).filter(Boolean).length + '/' + r.mon.length); const s = l.join(', '); return s.charAt(0).toUpperCase() + s.slice(1); };

  /* ---------- chọn người + tính mức thấp nhất ---------- */
  async function chon(env, K, cf) {
    const dau = ten1(K.ky), cu = +K.ky.slice(8) <= 7, tu = cu ? ten1(addDays_(dau, -1)) : dau, het = cu ? dau : K.ky;
    let R = await all(env, 'SELECT ma,day,d FROM ck_luy WHERE day>=? AND day<?', addDays_(het, -10) > tu ? addDays_(het, -10) : tu, het);
    if (!R.length && !cu) R = await all(env, 'SELECT ma,day,d FROM ck_luy WHERE day>=? AND day<?', addDays_(dau, -10), het);
    const V = {}; R.forEach(x => { if (!V[x.ma] || V[x.ma].day < x.day) V[x.ma] = { day: x.day, d: js(x.d, {}) }; });
    const ST = V[''], mm = await maMap(env, staffNames, kvGet), ql = ((await kvGet(env, 'tk_ql')) || []).map(x => String(x.n)); if (!ST) return { ds: [], day: '' };
    const moi = ST.day < dau, L = Object.keys(V).filter(ma => ma && mm[ma] && ql.indexOf(mm[ma]) < 0).map(ma => Object.assign({ ma, nv: mm[ma], day: V[ma].day }, V[ma].d));
    L.forEach(x => { const a = x.p != null && x.p < cf.dt, b = x.n > 0 && x.dat < x.n * cf.mon / 100; x.yeu = a && b ? 'ca' : a ? 'dt' : b ? 'td' : ''; });
    const manh = L.filter(x => !x.yeu), Y = L.filter(x => x.yeu); if (!Y.length) return { ds: [], day: ST.day };
    const a0 = addDays_(K.ky, -28), ca = await lich(env, a0, K.den), W = await wkOf(env, a0, addDays_(K.ky, -1)), loai = d => isoDow_(d) <= 4, N = ngayKy(K), nT = soNgayThang(K.ky);
    const lam = (n, d) => { const c = ca(n, d); return !c || c.c === 'W'; }, gioi = f => { const l = manh.slice().sort((x, y) => f(y) - f(x))[0]; return l && f(l) > 0 ? l.nv : ''; };
    Y.forEach(x => {
      const nl = N.filter(d => lam(x.nv, d)).length, H = Object.keys(W).filter(d => W[d][x.ma] ? lam(x.nv, d) || W[d][x.ma].dt > 0 : ca(x.nv, d) && lam(x.nv, d)), G = H.filter(d => loai(d) === loai(K.ky)), B = G.length >= 3 ? G : H;
      const tb = H.length >= 8 ? B.reduce((a, d) => a + (+(W[d][x.ma] || {}).dt || 0), 0) / B.length : (x.dt || 0) / +x.day.slice(8) * 30 / 26, nhip = (x.tg || 0) / 26 * nl;
      const min = Math.max(5, Math.ceil(Math.min(Math.max(tb * nl * (1 + cf.them / 100), nhip / 2), nhip ? nhip * (loai(K.ky) ? 1 : 1.2) : 1e9) / 5) * 5), tr = N.map(d => addDays_(d, -7));
      const mon = ST.d.mon.filter(m => moi || !(m[3] > 0 && m[2] >= m[3])).map(m => {
        const [t, sl, , tgST] = m, [dk, ban] = (x.m || {})[t] || [0, 0], tg = !tgST ? 0 : sl ? Math.max(1, Math.round(tgST / ST.d.soNV)) : tgST / ST.d.soNV;
        let v = Math.max(ban / ST.d.ngay * N.length * (1 + cf.them / 100), tg / nT * N.length / 2); if (!moi && tg > ban) v = Math.min(v, tg - ban);
        return { t, n: tenMon(t), sl, dk, min: tron(v, sl), b: buoc(v, sl), tg, gioi: gioi(y => ((y.m || {})[t] || [0, 0])[1]) };
      }).filter(m => m.tg > 0 && m.dk < 100).sort((a, b) => a.dk - b.dk || b.tg - a.tg).slice(0, 6);
      x.goi = { p: x.p, dat: x.dat, n: x.n, day: x.day, nl, tg: x.tg, dt: { min, tb: Math.round(tb), cu: tr.every(d => W[d]) ? Math.round(tr.reduce((a, d) => a + (+(W[d][x.ma] || {}).dt || 0), 0)) : null }, mon: mon.map(({ tg, ...m }) => m), gioi: gioi(y => y.dt || 0) };
      if (x.yeu !== 'dt' && !mon.length) x.yeu = x.yeu === 'ca' ? 'dt' : '';
    });
    return { ds: Y.filter(x => x.yeu).sort((a, b) => (a.p == null ? 999 : a.p) - (b.p == null ? 999 : b.p)), day: ST.day, ca };
  }
  const truocOf = async (env, nv, ky) => row(await one(env, "SELECT * FROM ck WHERE nv=? AND ky<? AND st IN ('dat','truot') ORDER BY ky DESC LIMIT 1", nv, ky));
  const lanOf = (tr, ky) => tr && tr.ky.slice(0, 7) === ky.slice(0, 7) ? tr.lan : 0;

  async function moKy(env, t, K, cf) {
    if ((await kvGet(env, 'ck_mo')) === K.ky || t.min < 450) return;
    if (t.date === K.ky && t.min < 570) {   // chờ ảnh cá nhân up sáng nay tới 09:30
      const c = await all(env, "SELECT day, COUNT(*) n FROM ck_luy WHERE day>=? AND ma!='' GROUP BY day", addDays_(K.ky, -10)), mx = Math.max(0, ...c.map(x => x.n)), h = c.find(x => x.day === addDays_(K.ky, -1));
      if (!h || h.n < mx * 0.6) return;
    }
    const C = await chon(env, K, cf); if (!C.day) return;
    await kvSet(env, 'ck_mo', K.ky); const ten = [];
    for (const x of C.ds) {
      const han = hanGui(K, d => C.ca(x.nv, d), now()), tr = await truocOf(env, x.nv, K.ky), ql = lanOf(tr, K.ky) >= 3, st = !han ? 'mien' : ql ? 'ql' : 'cho';
      const r = await run(env, 'INSERT OR IGNORE INTO ck(ky,nv,ma,den,yeu,goi,han,st,ls) VALUES(?,?,?,?,?,?,?,?,?)', K.ky, x.nv, x.ma, K.den, x.yeu, JSON.stringify(x.goi), han, st, log({}, han ? 'Mở kỳ' : 'Miễn: nghỉ hết kỳ'));
      if (!r.meta.changes || !han) continue; ten.push(short(x.nv) + (ql ? ' (chờ đặt số)' : ''));
      if (!ql) await bao(env, x.nv, 'Cam kết ' + kyT(K), 'Gửi trước ' + vn(han).slice(11, 16) + (vn(han).slice(0, 10) === t.date ? ' hôm nay' : ' ' + thu(vn(han).slice(0, 10))) + '. Quá giờ thì app chốt mức thấp nhất và tính lỗi không gửi.');
    }
    if (ten.length) await baoQL(env, 'Cam kết ' + kyT(K) + ': ' + ten.length + ' bạn', ten.join(', '));
  }

  /* ---------- chấm kỳ đã hết ---------- */
  async function cham(env, t, ep) {
    const L = (await all(env, "SELECT * FROM ck WHERE st='gui' AND den<? ORDER BY ky", t.date)).map(row), cho = []; if (!L.length) return cho;
    const BK = {};
    for (const r of L) {
      const K = { ky: r.ky, den: r.den }, B = BK[r.ky] = BK[r.ky] || await daBan(env, K), kq = kqOf(r, B), thieu = r.dt == null ? [] : ngayKy(K).filter(d => !B.W[d]), hut = r.mon.length > 0 && (B.den[r.ma] || '') < K.den;
      if (thieu.length && B.den[r.ma] === K.den && B.lk[r.ma] != null) { kq.dt = B.lk[r.ma]; thieu.length = 0; }   // thiếu ảnh Cuối ngày nhưng có đủ lũy kế thì lấy lũy kế
      if ((thieu.length || hut) && !ep) {
        if (t.date <= addDays_(K.den, 3)) { cho.push({ nv: r.nv, ky: r.ky, thieu, hut }); continue; }
        await run(env, "UPDATE ck SET st='mien', ls=? WHERE ky=? AND nv=? AND st='gui'", log(r, 'Miễn: không có đủ số để chấm'), r.ky, r.nv); continue;
      }
      const c = chamKy(r, kq), truoc = lanOf(await truocOf(env, r.nv, r.ky), r.ky), lan = c.dat ? Math.max(0, Math.min(truoc, 3) - 1) : truoc + 1; kq.ok = c.mon; kq.dtOk = c.dt; r.kq = kq;
      const u = await run(env, "UPDATE ck SET st=?, kq=?, lan=?, ls=? WHERE ky=? AND nv=? AND st='gui'", c.dat ? 'dat' : 'truot', JSON.stringify(kq), lan, log(r, (c.dat ? 'Đạt: ' : 'Chưa đạt lần ' + lan + ': ') + thieuT(r)), r.ky, r.nv);
      if (!u.meta.changes) continue;
      if (c.dat) { await bao(env, r.nv, 'Đạt cam kết ' + kyT(K), thieuT(r) + '.'); continue; }
      const muc = Math.min(3, lan), x = { id: 'C' + now().toString(36).toUpperCase() + crypto.randomUUID().slice(0, 4).toUpperCase() };
      for (const y of await all(env, "SELECT id,ls,st FROM ck_xl WHERE nv=? AND st IN ('mo','lai')", r.nv)) await run(env, 'UPDATE ck_xl SET st=?, ls=? WHERE id=? AND st=?', y.st === 'lai' ? 'xong' : 'huy', log(y, y.st === 'lai' ? 'Qua kỳ mới, không gặp lại' : 'Quản lý chưa làm, qua kỳ mới thành ' + MUC[muc].toLowerCase()), y.id, y.st);
      await run(env, 'INSERT INTO ck_xl(id,ky,nv,muc,lan,st,ngay,at,ls) VALUES(?,?,?,?,?,?,?,?,?)', x.id, r.ky, r.nv, muc, lan, 'mo', t.date, now(), log({}, 'Chưa đạt lần ' + lan + ', ' + MUC[muc].toLowerCase()));
      if (lan >= 3) await run(env, "UPDATE ck SET st='ql' WHERE nv=? AND ky>? AND st='cho'", r.nv, r.ky);
      await bao(env, r.nv, 'Chưa đạt cam kết ' + kyT(K), thieuT(r) + '. Lần ' + lan + ' trong tháng: ' + MUC[muc].toLowerCase() + '.');
    }
    return cho;
  }
  const thieuCho = cho => { const d = [...new Set(cho.flatMap(x => x.thieu))].sort(), n = cho.filter(x => x.hut).map(x => short(x.nv)); return [d.length ? 'Thiếu ảnh Cuối ngày ' + d.map(thu).join(', ') : '', n.length ? 'Thiếu ảnh cá nhân (số hết ' + thu(kyOf(cho[0].ky).den) + '): ' + n.join(', ') : ''].filter(Boolean).join('\n'); };

  /* ---------- bảng số tạm cho trang Hôm nay (kv ck_tam, 30 phút tính lại) ---------- */
  async function tinhTam(env, K, nay) {
    const L = (await all(env, "SELECT * FROM ck WHERE ky=? AND st='gui'", K.ky)).map(row), o = { ky: K.ky, at: now(), nv: {}, dat: 0, tong: L.length };
    if (L.length) { const B = await daBan(env, K), ca = await lich(env, nay, K.den); L.forEach(r => { const kq = kqOf(r, B), c = chamKy(r, kq), n = canNgay(r, kq, K, nay, ca); if (c.dat) o.dat++; o.nv[r.nv] = { kq, dat: c.dat, can: n, s: canT(r, n) }; }); }
    await kvSet(env, 'ck_tam', o); return o;
  }

  /* ---------- cron 5 phút ---------- */
  const nghiNay = async (env, d) => { const o = {}; (await all(env, "SELECT json_extract(c,'$[1]') n FROM rows WHERE sheet='Log' AND d=? AND json_extract(c,'$[2]')='nghi'", d)).forEach(x => { o[x.n] = 1; }); return o; };
  async function cron(env) {
    const moi = await chup(env); if (moi && chotLai) await chotLai(env).catch(e => console.warn('chốt lại ngày', e && e.message));
    const cf = await cfgOf(env), t = nowInfo_(); if (!cf.on || t.date < cf.tu || t.min < 420) return;
    let S = (await kvGet(env, 'ck_sent')) || {}; const s0 = JSON.stringify(S); if (S.d !== t.date) S = { d: t.date, k: [], r: {} };
    const once = async (k, fn) => { if (S.k.indexOf(k) >= 0) return; S.k.push(k); try { await fn(); } catch (e) { console.warn('ck ' + k, e && e.message); } };
    const K = kyOf(t.date), cho = await cham(env, t);
    // báo quản lý kết quả khi đã chấm hết (hoặc 12:00), thiếu ảnh thì nhắc
    const vua = (await all(env, "SELECT * FROM ck WHERE st IN ('dat','truot') AND den<? AND den>=?", t.date, addDays_(t.date, -4))).map(row), kyV = vua.map(r => r.ky).sort().pop();
    if (kyV && (await kvGet(env, 'ck_bao')) !== kyV && (!cho.some(x => x.ky === kyV) || t.min >= 720)) {
      await kvSet(env, 'ck_bao', kyV); const l = vua.filter(r => r.ky === kyV), tr = l.filter(r => r.st === 'truot').sort((a, b) => b.lan - a.lan);
      await baoQL(env, 'Cam kết ' + kyT({ ky: kyV }) + ': ' + (l.length - tr.length) + ' đạt, ' + tr.length + ' chưa', tr.map(r => short(r.nv) + ': ' + MUC[Math.min(3, r.lan)].toLowerCase() + (r.lan > 3 ? ' lần nữa (lần ' + r.lan + ' trong tháng, cần quyết thêm)' : '')).join('\n'));
    }
    if (cho.length && t.min >= 600) await once('thieu', () => baoQL(env, 'Chưa chấm được cam kết', thieuCho(cho)));
    if (K.ky >= cf.tu) await moKy(env, t, K, cf);
    // hạn gửi
    for (const r of (await all(env, "SELECT * FROM ck WHERE st IN ('cho','ql') AND ky<=?", t.date)).map(row)) {
      const kt = kyT(r), g = vn(r.han).slice(11, 16);
      if (now() < r.han) { if (r.st === 'cho' && now() > r.han - 3600e3) await once('n1:' + r.nv, () => bao(env, r.nv, 'Còn dưới 1 giờ gửi cam kết', 'Cam kết ' + kt + ', hạn ' + g + '.')); continue; }
      if (t.date > r.den) { await run(env, "UPDATE ck SET st='mien' WHERE ky=? AND nv=? AND st=?", r.ky, r.nv, r.st); continue; }
      const dt = r.yeu === 'td' ? null : r.goi.dt.min, mon = r.yeu === 'dt' ? [] : r.goi.mon.slice(0, 2).map(m => ({ t: m.t, n: m.n, sl: m.sl, so: m.min }));
      const u = await run(env, "UPDATE ck SET st='gui', dt=?, mon=?, at=?, auto=1, ls=? WHERE ky=? AND nv=? AND st=?", dt, JSON.stringify(mon), now(), log(r, 'Quá hạn ' + g + ', app chốt mức thấp nhất'), r.ky, r.nv, r.st); if (!u.meta.changes) continue;
      const cam = [dt == null ? '' : 'doanh thu ' + dt + ' tr'].concat(mon.map(m => m.n + ' ' + dvT(m.so, m.sl))).filter(Boolean).join(', ');
      await bao(env, r.nv, 'App đã chốt cam kết ' + kt, 'Phải đạt: ' + cam + '.' + (r.st === 'cho' ? ' Bạn quá hạn ' + g + ' nên bị tính lỗi không gửi.' : ''));
      if (r.st === 'cho') { await addVp(env, { staff: r.nv, type: 'tre', label: 'Trễ hạn', content: 'Không gửi Cam kết ' + kt + ' trước ' + g }); await once('tre:' + r.nv, () => baoQL(env, short(r.nv) + ' không gửi cam kết', 'App đã chốt mức thấp nhất: ' + cam + '.')); }
    }
    // trong kỳ: vào ca báo số phải bán, trước khi về nhắc chốt số, 23:00 ghi lỗi không chốt
    const G = (await all(env, "SELECT * FROM ck WHERE ky=? AND st='gui'", K.ky)).map(row);
    if (G.length) {
      if (G.some(r => !S.r[r.nv])) { const ca = await lich(env, t.date, t.date); G.forEach(r => { const c = ca(r.nv, t.date), g = c && c.ranges.length ? c.ranges : null; S.r[r.nv] = c && c.c !== 'W' ? 0 : [g ? Math.min(...g.map(x => x[0])) : 480, g ? Math.max(...g.map(x => x[1])) : 1290]; }); }
      const cu = await kvGet(env, 'ck_tam'), T = moi || !cu || cu.ky !== K.ky || cu.tong !== G.length || now() - cu.at > 30 * 6e4 || vn(cu.at).slice(0, 10) !== t.date ? await tinhTam(env, K, t.date) : cu;
      const xong = {}; (await all(env, 'SELECT nv FROM ck_ngay WHERE day=?', t.date)).forEach(x => { xong[x.nv] = 1; });
      for (const r of G) {
        const c = S.r[r.nv], x = T.nv[r.nv]; if (!c) continue;
        if (t.date > K.ky && t.min >= Math.max(c[0], 480) && t.min < c[1] - 60 && x) await once('v:' + r.nv, () => x.dat ? 0 : bao(env, r.nv, 'Hôm nay cần bán', x.s + '. Còn ' + x.can.con + ' ngày làm trong kỳ.'));
        if (!xong[r.nv] && t.min >= c[1] - 30 && t.min < c[1] + 60) await once('c:' + r.nv, () => bao(env, r.nv, 'Chốt số trước khi về', 'Ghi hôm nay bán bao nhiêu, mời bao nhiêu khách. Không ghi thì tính trễ việc.'));
      }
      if (t.min >= 1380) await once('vp', async () => {
        const ng = await nghiNay(env, t.date), lam = G.filter(r => S.r[r.nv] && !ng[r.nv] && r.at < luc(t.date, S.r[r.nv][1] - 60)), m = lam.filter(r => !xong[r.nv]);
        if (lam.length >= 3 && m.length === lam.length) return baoQL(env, 'Hôm nay chưa ai chốt số cam kết', 'App không ghi lỗi hàng loạt, kiểm tra lại giúp.');
        for (const r of m) await addVp(env, { staff: r.nv, type: 'tre', label: 'Trễ hạn', content: 'Không chốt số cam kết cuối ca' });
      });
    }
    // việc xử lý đang mở
    for (const x of (await all(env, "SELECT * FROM ck_xl WHERE st IN ('mo','lai','giao','goi')")).map(xl)) {
      const n = short(x.nv), d = x.d;
      if (x.st === 'mo' && t.min >= 1020) await once('qm', async () => { const l = (await all(env, "SELECT nv,muc FROM ck_xl WHERE st='mo'")).map(y => short(y.nv) + ': ' + (y.muc === 1 ? 'chưa gặp' : 'chưa giao ' + MUC[y.muc].toLowerCase())); await baoQL(env, 'Cam kết còn ' + l.length + ' việc của quản lý', l.join('\n')); });
      if (x.st === 'lai' && x.ngay <= t.date && t.min >= 540) await once('ql:' + x.id, () => baoQL(env, 'Hôm nay gặp lại ' + n, 'Xem tiến độ giữa kỳ rồi ghi lại trong Cam kết.'));
      if (x.st === 'giao' && x.ngay === t.date && t.min >= toMin_(d.tu) - 60 && t.min < toMin_(d.den)) await once('xg:' + x.id, () => bao(env, x.nv, MUC[x.muc] + ' lúc ' + d.tu, x.muc === 2 ? d.khu + ', tìm ' + d.so + ' khách có số điện thoại.' : (d.noi === 'khac' ? 'ST ' + d.stn : 'ST mình') + (d.theo ? ', theo ' + short(d.theo) : '') + '.', x.id));
      if (x.st === 'giao' && x.ngay < t.date && t.min >= 540) await once('xq:' + x.id, async () => { const k = x.muc === 2 ? ', mới ' + (d.kh || []).length + '/' + d.so + ' khách' : ''; await bao(env, x.nv, 'Chưa xong ' + MUC[x.muc].toLowerCase(), 'Đã qua ngày ' + dm(x.ngay) + k + '. Làm tiếp hôm nay.', x.id); await baoQL(env, n + ' chưa xong ' + MUC[x.muc].toLowerCase(), 'Hẹn ' + thu(x.ngay) + k + '.'); });
      if (x.st === 'goi' && now() > d.hanGoi - 3 * 3600e3 && now() < d.hanGoi && t.min >= 480) await once('g1:' + x.id, () => bao(env, x.nv, 'Còn khách chưa gọi lại', 'Gọi hết trước ' + vn(d.hanGoi).slice(11, 16) + '.', x.id));
      if (x.st === 'goi' && now() >= d.hanGoi && t.min >= 480) await once('g2:' + x.id, () => baoQL(env, n + ' chưa gọi lại hết khách', 'Đã quá 24 giờ từ lúc xong roadshow.'));
    }
    if (JSON.stringify(S) !== s0) await kvSet(env, 'ck_sent', S);
  }

  /* ---------- khách tìm được: ghi thẳng vào Khách hàng của Tờ rơi (tr_doc col lead) ---------- */
  async function leads(env, ids) {
    if (!ids || !ids.length) return []; const o = {};
    (await all(env, "SELECT id,d FROM tr_doc WHERE col='lead' AND d IS NOT NULL AND id IN (" + ids.map(() => '?').join(',') + ')', ...ids)).forEach(x => { o[x.id] = js(x.d, {}); });
    return ids.filter(i => o[i]).map(i => ({ id: i, ten: o[i].name || '', sdt: o[i].phone || '', mon: (o[i].needs || []).join(', '), goi: o[i].callAt || 0, kq: o[i].ckq || '' }));
  }
  const nextVer = async env => Math.max((+((await one(env, 'SELECT MAX(ver) v FROM tr_doc')) || {}).v || 0) + 1, now());
  async function nvToRoi(env, n) { const f = s => String(s || '').normalize('NFC').toLowerCase(); const x = (await all(env, "SELECT id,d FROM tr_doc WHERE col='staff' AND d IS NOT NULL")).map(r => ({ id: r.id, n: js(r.d, {}).name || '' })), e = x.find(y => f(y.n) === f(n)); return e || x.find(y => f(y.n) === f(short(n))) || null; }

  /* ---------- xem ---------- */
  const xlView = async (env, x) => Object.assign({}, x, { t: MUC[x.muc], kh: await leads(env, x.d.kh), ls: x.ls.split('\n').filter(Boolean).reverse() });
  /** Việc của NV (giao, goi) → dòng ở trang Hôm nay */
  function xlDong(x, gp) {
    const d = x.d, n = (d.kh || []).length;
    if (x.st === 'goi') return { id: x.id, k: 'goi', t: 'Gọi lại khách roadshow', s: 'Đã gọi ' + (gp || 0) + '/' + n + ' khách', ms: d.hanGoi };
    return { id: x.id, k: x.muc === 2 ? 'rs' : 'qs', t: x.muc === 2 ? 'Roadshow tìm ' + d.so + ' khách' : 'Tăng ca quan sát', s: x.muc === 2 ? d.khu + (n ? ', đã có ' + n + ' khách' : '') : (d.noi === 'khac' ? 'ST ' + d.stn : 'ST mình') + (d.theo ? ', theo ' + short(d.theo) : ''), ms: luc(x.ngay, toMin_(d.tu)), het: luc(x.ngay, toMin_(d.den)) };
  }
  /** Việc quản lý phải làm: đặt số, gặp, giao, xác nhận */
  async function viecQL(env, nay, X, R) {
    const o = R.filter(r => r.st === 'ql').map(r => ({ nv: r.nv, k: 'dat', lan: 3, t: 'đặt số ' + kyT(r), s: 'Đặt trước ' + vn(r.han).slice(11, 16), l: 'Đặt' }));
    X.forEach(x => {
      const b = { id: x.id, nv: x.nv, lan: x.muc, st: x.st };
      if (x.st === 'mo') o.push(Object.assign(b, x.muc === 1 ? { k: 'gap', t: 'gặp riêng', s: x.ngay >= nay ? 'Trong hôm nay' : 'Trễ từ ' + dm(x.ngay), l: 'Mở' } : { k: 'giao', t: MUC[x.muc].toLowerCase(), s: 'Chọn ngày giờ rồi giao', l: 'Giao' }));
      else if (x.st === 'lai' && x.ngay <= nay) o.push(Object.assign(b, { k: 'lai', t: 'gặp lại giữa kỳ', s: 'Xem tiến độ', l: 'Mở' }));
      else if (x.st === 'nop') o.push(Object.assign(b, { k: 'xem', t: 'xác nhận ' + (x.muc === 2 ? 'roadshow' : 'ca quan sát'), s: 'Đã nộp, chờ bạn xem', l: 'Xem' }));
    });
    return o.sort((a, b) => b.lan - a.lan);
  }
  async function mini(env, s) {
    const cf = await cfgOf(env), t = nowInfo_(), K = kyOf(t.date); if (!cf.on || t.date < cf.tu) return null;
    if (s.level >= 2) {
      const R = (await all(env, 'SELECT * FROM ck WHERE ky=?', K.ky)).map(row), X = (await all(env, "SELECT * FROM ck_xl WHERE st NOT IN ('xong','huy')")).map(xl), V = await viecQL(env, t.date, X, R), T = (await kvGet(env, 'ck_tam')) || {};
      const G = R.filter(r => r.st === 'gui').length, n = R.filter(r => r.st !== 'mien').length; return n || X.length ? { ql: 1, n, gui: G, t: kyT(K), dat: T.ky === K.ky ? T.dat : 0, viec: V.length, ds: V.map(v => short(v.nv) + ' ' + v.t) } : null;
    }
    const n = me(s), r = row(await one(env, 'SELECT * FROM ck WHERE ky=? AND nv=?', K.ky, n)), X = (await all(env, "SELECT * FROM ck_xl WHERE nv=? AND st IN ('giao','goi')", n)).map(xl);
    if ((!r || r.st === 'mien') && !X.length) return (await one(env, 'SELECT 1 x FROM ck WHERE nv=? LIMIT 1', n)) ? { t: kyT(K), xl: [] } : null;
    const o = { t: kyT(K), xl: [] };
    for (const x of X) o.xl.push(xlDong(x, x.st === 'goi' ? (await leads(env, x.d.kh)).filter(k => k.goi).length : 0));
    if (r && r.st !== 'mien') {
      const tr = await truocOf(env, n, K.ky), T = (await kvGet(env, 'ck_tam')) || {}, S = (await kvGet(env, 'ck_sent')) || {}, y = T.ky === K.ky ? T.nv[n] : null, c = S.d === t.date ? (S.r || {})[n] : null;
      Object.assign(o, { st: r.st, han: r.han, truot: !!tr && tr.st === 'truot' && tr.den === addDays_(K.ky, -1), dat: T.ky === K.ky ? T.dat : 0, tong: T.ky === K.ky ? T.tong : 0, minh: !!(y && y.dat), can: y ? y.s : '' });
      if (r.st === 'gui' && c !== 0) { const b = c ? c[1] : 1290, z = await one(env, 'SELECT at FROM ck_ngay WHERE nv=? AND day=?', n, t.date); if (z || r.at < luc(t.date, b - 60)) o.ngay = { han: luc(t.date, b), xong: z ? z.at : 0 }; }
    }
    return o;
  }
  async function sai(env) {
    const cf = await cfgOf(env), t = nowInfo_(); if (!cf.on || t.date < cf.tu) return [];
    const X = (await all(env, "SELECT * FROM ck_xl WHERE st IN ('mo','lai','nop')")).map(xl), R = (await all(env, "SELECT * FROM ck WHERE ky=? AND st='ql'", kyOf(t.date).ky)).map(row), V = await viecQL(env, t.date, X, R);
    return V.length ? [{ k: 'ck', t: 'Cam kết: chờ quản lý', v: V.length, sub: V.map(v => short(v.nv) + ' ' + v.t).join(', '), go: 'q_ck' }] : [];
  }
  async function bc(env) {
    const cf = await cfgOf(env), t = nowInfo_(); if (!cf.on || t.date < cf.tu) return '';
    const K = kyOf(t.date), T = await kvGet(env, 'ck_tam'); if (!T || T.ky !== K.ky || !T.tong) return '';
    const v = await sai(env), con = Object.keys(T.nv).filter(n => !T.nv[n].dat).map(short); return 'Cam kết ' + kyT(K) + ': ' + T.dat + '/' + T.tong + ' đã đạt' + (con.length ? ' · còn ' + con.join(', ') : '') + (v.length ? ' · chờ quản lý ' + v[0].v + ' việc' : '');
  }
  /** Đang từ lần 2 trở lên trong tháng này → không tự đăng ký OFF T6, T7, CN (lich.js) */
  async function khoa(env, n) {
    const cf = await cfgOf(env), t = nowInfo_(); if (!cf.on || t.date < cf.tu) return false;
    const r = await one(env, "SELECT ky,lan FROM ck WHERE nv=? AND st IN ('dat','truot') ORDER BY ky DESC LIMIT 1", n); return !!r && r.lan >= 2 && r.ky.slice(0, 7) === t.date.slice(0, 7);
  }

  /** Câu nên hỏi khi gặp: lý do NV tự nói, môn thấp nhất so với bạn bán tốt, ngày bán thấp, số khách tự báo mời */
  async function hoi(env, r) {
    const o = [], K = { ky: r.ky, den: r.den }, B = await daBan(env, K), mm = await maMap(env, staffNames, kvGet), sau = await one(env, 'SELECT ly FROM ck WHERE nv=? AND ky>? ORDER BY ky LIMIT 1', r.nv, r.ky), ten = short(r.nv);
    if (sau && sau.ly) o.push(ten + ' nói: ' + sau.ly + '. Vướng ở đâu?');
    const M = r.mon.map((m, i) => ({ m, v: (r.kq.mon || [])[i] })).filter(x => x.v != null && x.v < x.m.so).sort((a, b) => a.v / a.m.so - b.v / b.m.so)[0];
    if (M) { const g = Object.keys(B.mon).filter(ma => mm[ma] && ma !== r.ma).map(ma => ({ n: mm[ma], v: B.mon[ma][M.m.t] || 0 })).sort((a, b) => b.v - a.v)[0]; o.push(M.m.n + ' mới ' + soT(M.v) + '/' + dvT(M.m.so, M.m.sl) + '.' + (g && g.v > M.v ? ' ' + short(g.n) + ' bán ' + dvT(g.v, M.m.sl) + ' trong cùng kỳ, làm cách nào?' : ' Vướng ở câu mời nào?')); }
    const ca = await lich(env, r.ky, r.den), ds = Object.keys(r.kq.ngay || {}).filter(d => !(ca(r.nv, d) && ca(r.nv, d).c !== 'W')), tb = ds.reduce((a, d) => a + r.kq.ngay[d], 0) / (ds.length || 1), th = ds.sort((a, b) => r.kq.ngay[a] - r.kq.ngay[b])[0];
    if (ds.length > 1 && r.kq.ngay[th] < tb * 0.6) o.push(thu(th) + ' chỉ bán ' + soT(r.kq.ngay[th]) + ' tr. Hôm đó có chuyện gì?');
    const c = await all(env, 'SELECT day,moi FROM ck_ngay WHERE nv=? AND day>=? AND day<=?', r.nv, r.ky, r.den); if (c.length) o.push('Tự báo mời ' + c.reduce((a, x) => a + x.moi, 0) + ' khách trong ' + c.length + ' ngày. Kể 1 khách mời mà chưa mua.');
    return o;
  }
  async function hoSo(env, n) {
    const L = (await all(env, 'SELECT * FROM ck WHERE nv=? ORDER BY ky DESC LIMIT 9', n)).map(row), X = []; for (const x of (await all(env, "SELECT * FROM ck_xl WHERE nv=? AND st!='huy' ORDER BY at DESC LIMIT 9", n)).map(xl)) X.push(await xlView(env, x)); return { rows: L, xl: X };
  }
  const gon = r => ({ ky: r.ky, den: r.den, nv: r.nv, yeu: r.yeu, st: r.st, dt: r.dt, mon: r.mon, viec: r.viec, ly: r.ly, kq: r.kq, lan: r.lan, auto: r.auto, han: r.han, at: r.at, goi: r.goi });
  async function dangKy(env, K, nay, R) { if (!R.some(r => r.st === 'gui')) return { T: {}, dat: 0, tong: 0 }; const T = await tinhTam(env, K, nay); return { T: T.nv, dat: T.dat, tong: T.tong }; }

  async function ctx(env, req) {
    const s = await session(env, req), cf = await cfgOf(env), t = nowInfo_();
    return { s, me: me(s), ql: s.level >= 2, cf, t, nay: t.date, K: kyOf(t.date), chay: !!cf.on && t.date >= cf.tu };
  }
  async function xOf(env, P, id) { const x = xl(await one(env, 'SELECT * FROM ck_xl WHERE id=?', String(id || ''))); if (!x || !P.ql && x.nv !== P.me) fail(404, 'Không tìm thấy việc này.'); return x; }
  async function ghiX(env, x, st, ngay, s) { const r = await run(env, 'UPDATE ck_xl SET st=?, ngay=?, d=?, ls=? WHERE id=? AND st=?', st, ngay, JSON.stringify(x.d), log(x, s), x.id, x.st); if (!r.meta.changes) fail(409, 'Việc này vừa được cập nhật, mở lại giúp.'); }
  const anhOk = async (env, P, l, min) => { const ids = [].concat(l || []).map(String).filter((v, i, a) => /^[\w-]{10,80}$/.test(v) && a.indexOf(v) === i).slice(0, 8); if (ids.length < min) fail(400, 'Cần ít nhất ' + min + ' ảnh.'); if ((await one(env, 'SELECT COUNT(*) n FROM ck_anh WHERE by_=? AND id IN (' + ids.map(() => '?').join(',') + ')', P.me, ...ids)).n !== ids.length) fail(400, 'Ảnh chưa tải lên xong, thử lại.'); return ids; };
  function chotSo(r, b, toi) {   // kiểm số NV / quản lý nhập
    const o = { dt: null, mon: [] };
    if (r.yeu !== 'td') { o.dt = Math.round(+b.dt || 0); if (!(o.dt > 0)) fail(400, 'Chưa nhập doanh thu.'); if (toi && o.dt < r.goi.dt.min) fail(400, 'Doanh thu thấp nhất là ' + r.goi.dt.min + ' tr.'); if (o.dt > 5000) fail(400, 'Doanh thu lớn quá, kiểm tra lại.'); }
    if (r.yeu !== 'dt') {
      [].concat(b.mon || []).forEach(m => { const g = r.goi.mon.find(x => x.t === m.t); if (!g || o.mon.some(x => x.t === g.t)) return; const v = g.sl ? Math.round(+m.so || 0) : r1(+m.so || 0); if (!(v > 0) || toi && v < g.min) fail(400, g.n + ' thấp nhất là ' + dvT(g.min, g.sl) + '.'); if (v > 9999) fail(400, g.n + ': số lớn quá.'); o.mon.push({ t: g.t, n: g.n, sl: g.sl, so: v }); });
      const can = Math.min(2, r.goi.mon.length); if (o.mon.length < can || toi && o.mon.length > can) fail(400, 'Chọn đúng ' + can + ' môn.');
    }
    return o;
  }

  return {
    _cron: cron, _mini: mini, _sai: sai, _bc: bc, _khoa: khoa,

    'GET /api/ck': async (env, req) => {
      const P = await ctx(env, req), o = { nay: P.nay, me: P.me, ql: P.ql, chay: P.chay, on: !!P.cf.on, tu: P.cf.tu, K: P.K, t: kyT(P.K), khach: P.cf.khach };
      if (P.ql) {
        const R = (await all(env, 'SELECT * FROM ck WHERE ky=?', P.K.ky)).map(row), V = (await all(env, "SELECT * FROM ck WHERE ky=(SELECT MAX(ky) FROM ck WHERE ky<? AND st!='mien')", P.K.ky)).map(row), X = (await all(env, "SELECT * FROM ck_xl WHERE st NOT IN ('xong','huy') ORDER BY at")).map(xl), D = await dangKy(env, P.K, P.nay, R);
        Object.assign(o, { cfg: P.cf, ds: R.map(r => Object.assign(gon(r), { tam: D.T[r.nv] || null })), truoc: V.map(gon), viec: await viecQL(env, P.nay, X, R), dang: [] });
        for (const x of X.filter(y => y.st === 'giao' || y.st === 'goi' || y.st === 'lai' && y.ngay > P.nay)) o.dang.push(Object.assign(x.st === 'lai' ? { id: x.id, k: 'lai', t: 'Gặp lại giữa kỳ', ms: luc(x.ngay, 540) } : xlDong(x, x.st === 'goi' ? (await leads(env, x.d.kh)).filter(k => k.goi).length : 0), { nv: x.nv, tre: x.st === 'giao' && x.ngay < P.nay || x.st === 'goi' && now() > x.d.hanGoi }));
        const ch = V.filter(r => r.st === 'gui'); if (ch.length && P.t.min >= 420) { const B = await daBan(env, ch[0]), thieu = ngayKy(ch[0]).filter(d => !B.W[d]); o.cho = thieuCho(ch.map(r => ({ nv: r.nv, ky: r.ky, thieu: r.dt == null ? [] : thieu, hut: r.mon.length > 0 && (B.den[r.ma] || '') < r.den }))) || 'App đang chấm, vài phút nữa có.'; }
        if (!P.chay || !R.length) { const C = await chon(env, P.chay ? P.K : { ky: addDays_(P.nay, 0), den: P.K.den }, P.cf); o.du = { day: C.day, ds: C.ds.map(x => ({ nv: x.nv, yeu: x.yeu, p: x.p, dat: x.dat, n: x.n, dt: x.goi.dt.min })) }; }
        return o;
      }
      const r = row(await one(env, 'SELECT * FROM ck WHERE ky=? AND nv=?', P.K.ky, P.me)), H5 = await hoSo(env, P.me);
      const D = r && r.st === 'gui' ? await dangKy(env, P.K, P.nay, [r]) : { T: {}, dat: 0, tong: 0 }, cu = H5.rows.filter(x => x.ky < P.K.ky && x.st !== 'mien'), tr = cu.find(x => x.st !== 'gui');
      return Object.assign(o, { r: r && gon(r), tam: r ? D.T[r.nv] || null : null, dat: D.dat, tong: D.tong, truoc: cu[0] && cu[0].den === addDays_(P.K.ky, -1) ? gon(cu[0]) : null, cu: cu.slice(0, 6).map(gon), lan: lanOf(tr, P.nay), xl: H5.xl.filter(x => x.st !== 'xong').map(x => Object.assign(x, { dong: x.st === 'giao' || x.st === 'goi' ? xlDong(x, x.kh.filter(k => k.goi).length) : null })), gap: H5.xl.filter(x => x.muc === 1 && x.d.gap).slice(0, 1).map(x => x.d), khoa: await khoa(env, P.me),
        ngay: await one(env, 'SELECT day,dt,moi,ly,at FROM ck_ngay WHERE nv=? AND day=?', P.me, P.nay), can: MON_CAN, goi: GOI });
    },
    /** Hồ sơ cam kết của 1 bạn + câu nên hỏi (quản lý) */
    'GET /api/ck/nv': async (env, req, url) => {
      const P = await ctx(env, req); if (!P.ql) fail(403, 'Chỉ quản lý xem được.');
      const n = String(url.searchParams.get('n') || ''), h = await hoSo(env, n), r = h.rows.find(x => x.st === 'truot'), c = await all(env, 'SELECT day,dt,moi,ly FROM ck_ngay WHERE nv=? ORDER BY day DESC LIMIT 7', n);
      return { nay: P.nay, nv: n, rows: h.rows.map(gon), xl: h.xl, ngay: c, hoi: r ? await hoi(env, r) : [], tam: ((await kvGet(env, 'ck_tam')) || {}).nv || {}, khu: [...new Set((await all(env, "SELECT DISTINCT json_extract(d,'$.khu') k FROM ck_xl WHERE muc=2")).map(x => x.k).filter(Boolean).concat(KHU))].slice(0, 8), khach: P.cf.khach,
        lich: await lich(env, P.nay, addDays_(P.nay, 7)).then(ca => [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const d = addDays_(P.nay, i), x = ca(n, d); return { d, c: x ? x.c : '', r: x ? x.ranges : [] }; })) };
    },
    'POST /api/ck/gui': async (env, req) => {
      const P = await ctx(env, req), b = await body(req), r = row(await one(env, 'SELECT * FROM ck WHERE ky=? AND nv=?', P.K.ky, P.me));
      if (!r) fail(400, 'Kỳ này bạn không phải cam kết.'); if (r.st !== 'cho') fail(400, r.st === 'gui' ? 'Cam kết kỳ này đã chốt.' : r.st === 'ql' ? 'Kỳ này quản lý đặt số cho bạn.' : 'Kỳ này bạn được miễn.');
      const o = chotSo(r, b, true), viec = [].concat(b.viec || []).map(x => clean(x, 90)).filter(Boolean).slice(0, 4), ly = clean(b.ly, 200), tr = await truocOf(env, P.me, P.K.ky);
      if (!viec.length) fail(400, 'Chọn ít nhất 1 việc sẽ làm mỗi ngày.'); if (tr && tr.st === 'truot' && tr.den === addDays_(P.K.ky, -1) && ly.length < 3) fail(400, 'Ghi vì sao kỳ vừa rồi chưa đạt.');
      const u = await run(env, "UPDATE ck SET st='gui', dt=?, mon=?, viec=?, ly=?, at=?, ls=? WHERE ky=? AND nv=? AND st='cho'", o.dt, JSON.stringify(o.mon), JSON.stringify(viec), ly, now(), log(r, P.me + ' gửi cam kết, đồng ý 3 mức xử lý khi chưa đạt'), r.ky, r.nv);
      if (!u.meta.changes) fail(409, 'Cam kết vừa được chốt, mở lại giúp.'); await tinhTam(env, P.K, P.nay); return { ok: true };
    },
    'POST /api/ck/ngay': async (env, req) => {
      const P = await ctx(env, req), b = await body(req), r = row(await one(env, "SELECT * FROM ck WHERE ky=? AND nv=? AND st='gui'", P.K.ky, P.me)); if (!r) fail(400, 'Kỳ này bạn không phải chốt số.');
      const dt = r1(+b.dt || 0), moi = Math.round(+b.moi || 0), ly = clean(b.ly, 200); if (b.dt === '' || b.dt == null || dt < 0 || dt > 5000) fail(400, 'Nhập doanh thu hôm nay (triệu).'); if (b.moi === '' || b.moi == null || moi < 0 || moi > 500) fail(400, 'Nhập số khách đã mời.');
      const T = (await kvGet(env, 'ck_tam')) || {}, c = T.ky === P.K.ky && T.nv[P.me] ? T.nv[P.me].can.dt : 0; if (c && dt < c && ly.length < 3) fail(400, 'Hôm nay cần ' + c + ' tr, ghi vì sao thiếu.');
      await run(env, 'INSERT INTO ck_ngay(nv,day,dt,moi,ly,at) VALUES(?,?,?,?,?,?) ON CONFLICT(nv,day) DO UPDATE SET dt=excluded.dt, moi=excluded.moi, ly=excluded.ly', P.me, P.nay, dt, moi, ly, now()); return { ok: true };
    },
    /** Quản lý đặt số (lần 3 trở lên) */
    'POST /api/ck/dat': async (env, req) => {
      const P = await ctx(env, req), b = await body(req); if (!P.ql) fail(403, 'Chỉ quản lý đặt số.');
      const r = row(await one(env, 'SELECT * FROM ck WHERE ky=? AND nv=?', P.K.ky, String(b.nv || ''))); if (!r || r.st !== 'ql' && r.st !== 'cho') fail(400, 'Kỳ này không cần đặt số nữa.');
      const o = chotSo(r, b, false); const u = await run(env, "UPDATE ck SET st='gui', dt=?, mon=?, at=?, auto=2, ls=? WHERE ky=? AND nv=? AND st=?", o.dt, JSON.stringify(o.mon), now(), log(r, byOf(P.s) + ' đặt số'), r.ky, r.nv, r.st); if (!u.meta.changes) fail(409, 'Vừa có người đặt rồi.');
      await bao(env, r.nv, 'Quản lý đã đặt số ' + kyT(P.K), 'Phải đạt: ' + [o.dt == null ? '' : 'doanh thu ' + o.dt + ' tr'].concat(o.mon.map(m => m.n + ' ' + dvT(m.so, m.sl))).filter(Boolean).join(', ') + '.'); await tinhTam(env, P.K, P.nay); return { ok: true };
    },
    'POST /api/ck/mien': async (env, req) => {
      const P = await ctx(env, req), b = await body(req), ly = clean(b.ly, 200); if (!P.ql) fail(403, 'Chỉ quản lý miễn được.'); if (ly.length < 3) fail(400, 'Ghi lý do miễn.');
      const r = row(await one(env, 'SELECT * FROM ck WHERE ky=? AND nv=?', P.K.ky, String(b.nv || ''))); if (!r || ['cho', 'ql', 'gui'].indexOf(r.st) < 0) fail(400, 'Bạn này không còn cam kết để miễn.');
      await run(env, "UPDATE ck SET st='mien', ls=? WHERE ky=? AND nv=?", log(r, byOf(P.s) + ' miễn: ' + ly), r.ky, r.nv); await bao(env, r.nv, 'Được miễn cam kết ' + kyT(P.K), ly); await tinhTam(env, P.K, P.nay); return { ok: true };
    },
    /** Ảnh đọc sai số, có lý do chính đáng: quản lý tính lại kỳ vừa chấm là đạt, bỏ việc xử lý của kỳ đó */
    'POST /api/ck/sua': async (env, req) => {
      const P = await ctx(env, req), b = await body(req), ly = clean(b.ly, 200), n = String(b.nv || ''); if (!P.ql || P.me && P.me === n) fail(403, 'Chỉ quản lý sửa được.'); if (ly.length < 3) fail(400, 'Ghi lý do.');
      const r = row(await one(env, "SELECT * FROM ck WHERE nv=? AND st IN ('dat','truot') ORDER BY ky DESC LIMIT 1", n)); if (!r || r.ky !== String(b.ky) || r.st !== 'truot') fail(400, 'Chỉ sửa được kỳ chấm gần nhất đang ghi chưa đạt.');
      const lan = Math.max(0, Math.min(lanOf(await truocOf(env, n, r.ky), r.ky), 3) - 1); await run(env, "UPDATE ck SET st='dat', lan=?, kq=?, ls=? WHERE ky=? AND nv=? AND st='truot'", lan, JSON.stringify(Object.assign(r.kq, { sua: ly })), log(r, byOf(P.s) + ' tính lại là đạt: ' + ly), r.ky, n);
      for (const x of await all(env, "SELECT * FROM ck_xl WHERE ky=? AND nv=? AND st NOT IN ('xong','huy')", r.ky, n)) await run(env, "UPDATE ck_xl SET st='huy', ls=? WHERE id=?", log(x, 'Bỏ vì kỳ này tính lại là đạt'), x.id);
      if (lan < 3) await run(env, "UPDATE ck SET st='cho' WHERE nv=? AND ky>? AND st='ql' AND han>?", n, r.ky, now());
      await bao(env, n, 'Kỳ ' + kyT(r) + ' được tính là đạt', ly); return { ok: true };
    },
    'POST /api/ck/nhac': async (env, req) => {
      const P = await ctx(env, req); if (!P.ql) fail(403, 'Chỉ quản lý nhắc được.');
      const L = await all(env, "SELECT nv,han FROM ck WHERE ky=? AND st='cho'", P.K.ky); for (const r of L) await bao(env, r.nv, 'Gửi cam kết ' + kyT(P.K), 'Hạn ' + vn(r.han).slice(11, 16) + ' ' + thu(vn(r.han).slice(0, 10)) + '.'); return { n: L.length };
    },
    /** Chấm bằng số đang có khi thiếu ảnh */
    'POST /api/ck/cham': async (env, req) => { const P = await ctx(env, req); if (!P.ql) fail(403, 'Chỉ quản lý chấm được.'); await chup(env); await cham(env, P.t, true); return { ok: true }; },
    'GET /api/ck/xl': async (env, req, url) => { const P = await ctx(env, req); return Object.assign(await xlView(env, await xOf(env, P, url.searchParams.get('id'))), { nay: P.nay, ql: P.ql, can: MON_CAN, kqG: GOI }); },
    /** Quản lý: gap, gapl, giao, ok, lamlai, huy · NV: kh, khx, xong, goi, nop */
    'POST /api/ck/xl': async (env, req) => {
      const P = await ctx(env, req), b = await body(req), x = await xOf(env, P, b.id), a = String(b.a || ''), d = x.d, n = x.nv, QL = ['gap', 'gapl', 'giao', 'ok', 'lamlai', 'huy'].indexOf(a) >= 0, la = P.me && x.nv === P.me;
      if (QL ? !P.ql || la : !la) fail(403, QL ? 'Chỉ quản lý làm được việc này.' : 'Chỉ ' + n + ' làm được việc này.');
      const can = (st, m) => { if ([].concat(st).indexOf(x.st) < 0 || m && x.muc !== m) fail(400, 'Việc này đã qua bước khác, mở lại giúp.'); };
      const toiGio = () => { if (now() < luc(x.ngay, toMin_(d.tu))) fail(400, 'Chưa tới giờ: ' + d.tu + ' ' + thu(x.ngay) + '. Đi sớm hơn thì nhờ quản lý đổi lịch.'); };
      if (a === 'gap') {
        can('mo', 1); const nd = clean(b.nd, 500), chonL = clean(b.chon, 60); if (nd.length < 5) fail(400, 'Ghi đã thống nhất gì với ' + short(n) + '.');
        d.gap = { chon: chonL, nd, at: now(), by: byOf(P.s) }; const ca = await lich(env, P.nay, P.K.den); let l = addDays_(P.nay, isoDow_(P.K.ky) === 1 ? 2 : 1); if (l > P.K.den) l = P.K.den; while (l <= P.K.den && ca(n, l) && ca(n, l).c !== 'W') l = addDays_(l, 1);
        if (l > P.nay && l <= P.K.den) await ghiX(env, x, 'lai', l, byOf(P.s) + ' đã gặp, hẹn gặp lại ' + thu(l)); else await ghiX(env, x, 'xong', P.nay, byOf(P.s) + ' đã gặp');
        await bao(env, n, 'Đã thống nhất với quản lý', nd + (l > P.nay && l <= P.K.den ? '\nGặp lại ' + thu(l) + ' xem tiến độ.' : ''));
      } else if (a === 'gapl') { can('lai'); const nd = clean(b.nd, 500); if (nd.length < 3) fail(400, 'Ghi ngắn kết quả lần gặp lại.'); d.gap2 = { nd, at: now(), by: byOf(P.s) }; await ghiX(env, x, 'xong', P.nay, byOf(P.s) + ' gặp lại giữa kỳ'); }
      else if (a === 'giao') {
        can(['mo', 'giao']); if (x.muc === 1) fail(400, 'Mức 1 là gặp quản lý.'); const g = /^([01]\d|2[0-3]):[0-5]\d$/;
        if (!isDay(b.ngay) || b.ngay < P.nay || b.ngay > addDays_(P.nay, 14)) fail(400, 'Chọn ngày trong 14 ngày tới.'); if (!g.test(b.tu) || !g.test(b.den) || b.den <= b.tu) fail(400, 'Giờ chưa đúng.'); const ph = toMin_(b.den) - toMin_(b.tu); if (ph < 30 || ph > 240) fail(400, 'Mỗi lần từ 30 phút tới 4 giờ.');
        Object.assign(d, { tu: b.tu, den: b.den });
        if (x.muc === 2) { d.khu = clean(b.khu, 60); d.so = Math.round(+b.so || 0); if (!d.khu) fail(400, 'Chọn khu đi.'); if (d.so < 1 || d.so > 50) fail(400, 'Số khách từ 1 tới 50.'); }
        else { d.noi = b.noi === 'khac' ? 'khac' : 'minh'; d.stn = d.noi === 'khac' ? clean(b.stn, 60).replace(/^(st|siêu thị)\s+/i, '') : ''; d.theo = clean(b.theo, 60); d.kieu = b.kieu === 'doi' ? 'doi' : 'tang'; if (d.noi === 'khac' && !d.stn) fail(400, 'Ghi tên siêu thị khác.'); if (d.noi === 'minh' && !d.theo) fail(400, 'Chọn bạn để quan sát.'); }
        await ghiX(env, x, 'giao', b.ngay, byOf(P.s) + ' giao ' + thu(b.ngay) + ' ' + b.tu + ' đến ' + b.den);
        await bao(env, n, MUC[x.muc] + ' ' + thu(b.ngay), b.tu + ' đến ' + b.den + ', ' + (x.muc === 2 ? d.khu + ', tìm ' + d.so + ' khách có số điện thoại.' : (d.noi === 'khac' ? 'ST ' + d.stn : 'ST mình') + (d.theo ? ', theo ' + short(d.theo) : '') + (d.kieu === 'doi' ? ', đổi 1 ca trong lịch.' : '.')), x.id);
      } else if (a === 'ok') { can('nop'); d.nx = { nd: clean(b.nd, 300), at: now(), by: byOf(P.s) }; await ghiX(env, x, 'xong', x.ngay, byOf(P.s) + ' xác nhận đạt'); await bao(env, n, MUC[x.muc] + ': đã xong', d.nx.nd || 'Quản lý đã xác nhận.', x.id); }
      else if (a === 'lamlai') { can('nop'); const ly = clean(b.nd, 300); if (ly.length < 3) fail(400, 'Ghi chỗ chưa đạt.'); d.nx = { nd: ly, at: now(), by: byOf(P.s), lai: 1 }; await ghiX(env, x, 'mo', P.nay, byOf(P.s) + ' yêu cầu làm lại: ' + ly); await bao(env, n, MUC[x.muc] + ': làm lại', ly, x.id); }
      else if (a === 'huy') { const ly = clean(b.nd, 200); if (ly.length < 3) fail(400, 'Ghi lý do bỏ.'); if (x.st === 'xong' || x.st === 'huy') fail(400, 'Việc này đã đóng.'); await ghiX(env, x, 'huy', x.ngay, byOf(P.s) + ' bỏ: ' + ly); await bao(env, n, MUC[x.muc] + ': quản lý đã bỏ', ly); }
      else if (a === 'kh') {
        can('giao', 2); let p = String(b.sdt || '').replace(/\D/g, '').replace(/^84(?=\d{9}$)/, '0'); if (!/^0[35789]\d{8}$/.test(p)) fail(400, 'Số điện thoại chưa đúng (10 số).'); const ten = clean(b.ten, 80), mon = MON_CAN.filter(m => [].concat(b.mon || []).indexOf(m) >= 0);
        if (!ten) fail(400, 'Nhập tên khách.'); if (!mon.length) fail(400, 'Chọn món khách cần.'); if (await one(env, "SELECT 1 x FROM tr_doc WHERE col='lead' AND d IS NOT NULL AND json_extract(d,'$.phone')=? LIMIT 1", p)) fail(400, 'Số ' + p + ' đã có trong danh sách khách.');
        const z = await nvToRoi(env, n), id = 'ck' + now().toString(36) + Math.random().toString(36).slice(2, 6);
        await run(env, "INSERT INTO tr_doc(col,id,ver,d) VALUES('lead',?,?,?)", id, await nextVer(env), JSON.stringify({ phone: p, name: ten, needs: mon, note: clean(b.ghi, 300), at: now(), staffId: z ? z.id : '', staff: z ? z.n : n, cid: '', cname: 'Cam kết', rid: '', rname: d.khu, w: '', lat: null, lon: null, acc: null, dist: null, visit: false, st: 'moi', src: 'ck' }));
        d.kh = (d.kh || []).concat(id); await ghiX(env, x, 'giao', x.ngay, 'Thêm khách ' + ten);
      } else if (a === 'khx') { can('giao', 2); const i = String(b.i || ''); if ((d.kh || []).indexOf(i) < 0) fail(404, 'Không có khách này.'); d.kh = d.kh.filter(k => k !== i); await ghiX(env, x, 'giao', x.ngay, 'Bỏ 1 khách'); await run(env, "DELETE FROM tr_doc WHERE col='lead' AND id=? AND json_extract(d,'$.src')='ck'", i); }
      else if (a === 'xong') { can('giao', 2); toiGio(); if ((d.kh || []).length < d.so) fail(400, 'Mới có ' + (d.kh || []).length + '/' + d.so + ' khách. Tìm đủ rồi báo xong.'); d.anh = await anhOk(env, P, b.anh, 3); d.hanGoi = now() + 24 * 3600e3; await ghiX(env, x, 'goi', x.ngay, n + ' xong roadshow, ' + d.kh.length + ' khách'); await baoQL(env, short(n) + ' xong roadshow: ' + d.kh.length + ' khách', d.khu + '. Đang gọi lại từng khách trong 24 giờ.'); }
      else if (a === 'goi') {
        can('goi', 2); const i = String(b.i || ''), kq = GOI.indexOf(b.kq) >= 0 ? b.kq : ''; if ((d.kh || []).indexOf(i) < 0) fail(404, 'Không có khách này.'); if (!kq) fail(400, 'Chọn kết quả cuộc gọi.');
        const o = js(((await one(env, "SELECT d FROM tr_doc WHERE col='lead' AND id=?", i)) || {}).d, null); if (o) { o.callAt = now(); if (!o.st || o.st === 'moi') o.st = 'goi'; o.ckq = kq; o.smemo = o.smemo || kq; o.updAt = now(); await run(env, "UPDATE tr_doc SET d=?, ver=? WHERE col='lead' AND id=?", JSON.stringify(o), await nextVer(env), i); }
        const K = await leads(env, d.kh); if (K.every(k => k.goi)) { const q = K.filter(k => k.kq === 'Quan tâm' || k.kq === 'Hẹn ghé').length; await ghiX(env, x, 'nop', x.ngay, n + ' gọi lại hết ' + K.length + ' khách'); await baoQL(env, short(n) + ' gọi lại hết ' + K.length + ' khách', q + ' khách quan tâm hoặc hẹn ghé. Mở app để xác nhận.'); }
      } else if (a === 'nop') {
        can('giao', 3); toiGio(); const c = [].concat(b.cau || []).map(v => clean(v, 200)).filter(v => v.length > 2).slice(0, 5), kh = clean(b.khach, 600), tv = clean(b.tv, 600); if (c.length < 3) fail(400, 'Ghi đủ 3 câu mời khách học được.'); if (kh.length < 10) fail(400, 'Kể 1 khách đã theo từ đầu tới cuối.'); if (tv.length < 10) fail(400, 'Ghi 2 khách tự tư vấn, kết quả ra sao.');
        d.ghi = { cau: c, khach: kh, tv, at: now() }; d.anh = await anhOk(env, P, b.anh, 1); await ghiX(env, x, 'nop', x.ngay, n + ' nộp ghi chép'); await baoQL(env, short(n) + ' nộp ghi chép ca quan sát', c.join('\n'));
      } else fail(400, 'Không có thao tác này.');
      return Object.assign(await xlView(env, await xOf(env, P, x.id)), { nay: P.nay, ql: P.ql, can: MON_CAN, kqG: GOI });
    },
    'POST /api/ck/up': async (env, req) => {
      const P = await ctx(env, req), b = await body(req), m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(String(b.img || '')); if (!m) fail(400, 'File không phải ảnh hợp lệ.'); if (!P.me) fail(400, 'Tài khoản ADMIN chỉ xem.');
      const bin = atob(m[2]); if (bin.length > 8 * 1024 * 1024) fail(400, 'Ảnh quá lớn.'); const bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const G = new Ctx(env), k = P.nay.slice(0, 7); let f = await kvGet(env, 'ck_fd');
      if (!f || f.k !== k) { f = { k, id: await google.findOrCreateFolder(G, await google.findOrCreateFolder(G, await google.rootFolder(G), 'Cam kết'), k) }; await kvSet(env, 'ck_fd', f); }
      const id = await google.upload(G, f.id, 'camket_' + P.t.stamp + '_' + crypto.randomUUID().slice(0, 6) + '.' + m[1].split('/')[1].replace('jpeg', 'jpg'), m[1], bytes, false); await run(env, 'INSERT INTO ck_anh(id,by_,at) VALUES(?,?,?)', id, P.me, now()); return { id };
    },
    'GET /api/ck/anh': async (env, req, url) => {
      const P = await ctx(env, req), x = await xOf(env, P, url.searchParams.get('gd')), id = url.searchParams.get('id'); if ((x.d.anh || []).indexOf(id) < 0) fail(404, 'Không có ảnh này.');
      const r = await google.gfetch(new Ctx(env), 'https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(id) + '?alt=media'); return new Response(r.body, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'private, max-age=86400', 'x-content-type-options': 'nosniff' } });
    },
    'POST /api/ck/cfg': async (env, req) => {
      const P = await ctx(env, req), b = await body(req), c = P.cf, n = (k, a, z, t) => { if (b[k] == null) return; const v = Math.round(+b[k]); if (!(v >= a && v <= z)) fail(400, t + ' từ ' + a + ' tới ' + z + '.'); c[k] = v; }; if (!P.ql) fail(403, 'Chỉ quản lý sửa được.');
      n('dt', 30, 100, 'Mức doanh thu'); n('mon', 10, 80, 'Mức thi đua'); n('them', 0, 100, 'Phần tăng thêm'); n('khach', 1, 50, 'Số khách'); if (b.on != null) c.on = b.on ? 1 : 0; await kvSet(env, 'ck_cfg', c); return { cfg: c };
    }
  };
}
