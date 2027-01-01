// Event (21/12, app 4.16.0): doanh số theo đợt Event (từ ngày → đến ngày), ADMIN cài target, mục tiêu, tỷ trọng cuối tuần (T6–T7–CN).
// Số mỗi ngày lấy từ bản "Cuối ngày" của Dashboard (dash_doc meta/baoCaoNgay.cuoiNgay: tongDT + nv[{ma,ten,dt}], đơn vị triệu),
// cộng dồn vào kv ev_days (bản Cuối ngày bị ghi đè mỗi ngày nên phải chép ra). Target NV = target Event chia theo tỷ lệ target THÁNG của từng NV (targetDT ở Target NV; trống = targetMoiNV) (4.25.0).
// kv: ev_cfg {id,name,from,to,tg,mt,wk,see} · ev_days {id, d:{'YYYY-MM-DD':{st,nv:{ma:{dt,ten}},gio,tay}}} · ev_old [tóm tắt Event cũ]
// Realtime hôm nay (4.18.0): rt = bản Realtime (sau 20:00: Cuối ngày) của Dashboard, so với số Event cần hôm nay; không ghi vào ev_days.
// Thi đua hôm nay (4.22.0): rt.ct = môn thi đua của SIÊU THỊ trong ảnh Realtime (ảnh không có thi đua ngày theo NV); target Event = target ngày × cfg.td % (mặc định 120, mọi môn, mọi ngày).
// Cron 21:45 mỗi ngày: chưa có số Cuối ngày hôm nay → nhắc ADMIN + Trưởng ca đổ số (loại `doso`).
import { nowInfo_, addDays_ } from './gas/core.js';
import { maMap } from './dash.js';

const now = () => Date.now();
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const r1 = v => Math.round(v * 10) / 10;
const dow = d => { const p = d.split('-').map(Number); return new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay(); };
const isWe = d => { const w = dow(d); return w === 5 || w === 6 || w === 0; };
const cls = p => p == null ? '' : p >= 100 ? 'g' : p >= 80 ? 'y' : 'r';
const dmy2iso = s => { const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(s || '')); return m ? m[3] + '-' + m[2] + '-' + m[1] : ''; };
const pcS = (v, n) => { const q = v / n * 100; return q < 100 ? Math.min(99, Math.round(q)) : Math.round(q); };   // chưa đủ thì không ghi 100%
const num = v => v == null || v === '' || !isFinite(+v) ? null : +v;

const TD_DEF = 120;
// giống chuanTen trong dash.html
const chuan = s => String(s || '').replace(/^\s*T(1[0-2]|0?[1-9])\s*[-–:]\s*/i, '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/tin dung/g, 'td').replace(/\bva\b/g, ' ').replace(/[^a-z0-9]+/g, '');

export function eventRoutes(H) {
  const { session, body, kvGet, kvSet, notify, staffNames, fail } = H;
  const cfgOf = async env => (await kvGet(env, 'ev_cfg')) || null;
  async function daysOf(env, c) {
    const D = (await kvGet(env, 'ev_days')) || {};
    return c && D.id === c.id ? D : { id: c ? c.id : '', d: {} };
  }
  const docOf = async (env, p) => { const r = await env.DB.prepare('SELECT d FROM dash_doc WHERE path=? AND del=0').bind(p).first().catch(() => null); try { return r ? JSON.parse(r.d) : null; } catch (e) { return null; } };

  /** Chép bản Cuối ngày của Dashboard vào sổ Event (trừ ngày ADMIN đã sửa tay). */
  async function capture(env) {
    const c = await cfgOf(env); if (!c) return false;
    const B = await docOf(env, 'meta/baoCaoNgay'), C = B && B.cuoiNgay;
    const d = C && dmy2iso(C.ngay);
    if (!d || d < c.from || d > c.to || C.tongDT == null) return false;
    const D = await daysOf(env, c), old = D.d[d];
    if (old && (old.tay || old.chot)) return false;   // sửa tay hoặc đã chốt theo lũy kế: giữ
    const nv = {};
    (C.nv || []).forEach(x => { if (x && x.ma != null && num(x.dt) != null) nv[String(x.ma)] = { dt: +x.dt, ten: String(x.ten || '') }; });
    const rec = { st: +C.tongDT, nv, gio: C.gio || '' };
    if (old && JSON.stringify(old) === JSON.stringify(rec)) return false;
    D.d[d] = rec; await kvSet(env, 'ev_days', D);
    return true;
  }

  /** Sáng hôm sau: số ngày đó đã chốt theo lũy kế (tuan.js › chotLai) */
  async function chot(env, d, rec) {
    const c = await cfgOf(env); if (!c || d < c.from || d > c.to || rec.st == null) return;
    const D = await daysOf(env, c), old = D.d[d]; if (old && old.tay) return;
    const nv = {}; Object.keys(rec.nv || {}).forEach(m => { nv[m] = { dt: rec.nv[m].dt, ten: rec.nv[m].ten || '' }; });
    D.d[d] = { st: rec.st, nv, gio: (old && old.gio) || '', chot: 1 }; await kvSet(env, 'ev_days', D);
  }

  /** Tính toàn bộ số Event. ma = mã NV của người xem (đánh dấu "bạn"). */
  async function compute(env, c, D, ma) {
    const t = nowInfo_(), wk = (c.wk || 100) / 100, w = d => isWe(d) ? wk : 1;
    const dates = []; for (let d = c.from; d <= c.to && dates.length < 120; d = addDays_(d, 1)) dates.push(d);
    const W = dates.reduce((a, d) => a + w(d), 0) || 1;
    const has = dates.filter(d => D.d[d]);
    const last = has.length ? has[has.length - 1] : '';
    const doneW = last ? dates.filter(d => d <= last).reduce((a, d) => a + w(d), 0) : 0, remW = W - doneW;
    const rem = dates.filter(d => d > (last || '0'));
    const done = r1(has.reduce((a, d) => a + (D.d[d].st || 0), 0));
    const dk = doneW ? r1(done / doneW * W) : null;
    const need = goal => { if (!goal) return null; const u = remW > 0 ? Math.max(0, goal - done) / remW : 0; return { wd: r1(u), we: r1(u * wk), thieu: r1(Math.max(0, goal - done)) }; };
    const days = dates.map(d => { const x = D.d[d], nd = r1(c.tg * w(d) / W), p = x && nd ? Math.round(x.st / nd * 100) : null;
      return { d, we: isWe(d), st: x ? r1(x.st) : null, need: nd, p, c: cls(p), tay: !!(x && x.tay), today: d === t.date }; });
    // NV: cộng dồn theo mã; target chia theo tỷ lệ target tháng của NV đang hiện trên Dashboard (chưa cài target tháng nào thì chia đều; NV đã ẩn không có target)
    const sum = {};
    has.forEach(d => Object.keys(D.d[d].nv || {}).forEach(k => { const x = D.d[d].nv[k]; (sum[k] = sum[k] || { dt: 0, ten: x.ten, n: 0 }); sum[k].dt += x.dt || 0; sum[k].n++; if (x.ten) sum[k].ten = x.ten; }));
    const vis = (await env.DB.prepare("SELECT path,d FROM dash_doc WHERE del=0 AND path LIKE 'nhanVien/%'").all()).results || [];
    const L = (await docOf(env, 'meta/luyKeST')) || {}, tt = {};
    vis.forEach(r => { try { const v = JSON.parse(r.d); if (v && v.hien !== false) tt[r.path.slice(9)] = num(v.targetDT) != null ? num(v.targetDT) : num(L.targetMoiNV); } catch (e) {} });
    const hien = Object.keys(tt); if (!hien.length) Object.keys(sum).forEach(k => { tt[k] = null; });
    const co = Object.values(tt).filter(v => v != null), tb = co.length ? co.reduce((a, v) => a + v, 0) / co.length : 0;   // thiếu target tháng: tính bằng mức trung bình
    const ti = k => tb > 0 ? (tt[k] != null ? tt[k] : tb) : 1, tongTi = Object.keys(tt).reduce((a, k) => a + ti(k), 0) || 1;
    const phan = k => k in tt ? ti(k) / tongTi : null;
    const mm = await maMap(env, staffNames, kvGet).catch(() => ({}));
    const short = n => String(n || '').replace(/\s*\(.*\)$/, '');
    const keys = new Set(Object.keys(sum).concat(hien));
    const nv = [...keys].map(k => { const x = sum[k] || { dt: 0, ten: '' }; const dt = r1(x.dt), dkN = doneW ? r1(dt / doneW * W) : null, ph = phan(k), tgNV = ph == null ? null : r1(c.tg * ph), p = tgNV ? Math.round(dt / tgNV * 100) : null, pd = dkN != null && tgNV ? Math.round(dkN / tgNV * 100) : null;
      return { ma: k, ten: mm[k] ? short(mm[k]) : (x.ten || k), ph, tg: tgNV, dt, p, dk: dkN, pd, c: cls(pd), me: k === ma }; })
      .filter(x => hien.length ? hien.indexOf(x.ma) >= 0 : x.dt > 0)   // chỉ nhân viên, không có quản lý, trưởng ca
      .sort((a, b) => b.dt - a.dt);
    const trung = {}; nv.forEach(x => { trung[x.ten] = (trung[x.ten] || 0) + 1; });
    nv.forEach((x, i) => { x.rank = i + 1; if (trung[x.ten] > 1) x.ten += ' (' + String(x.ma).slice(-3) + ')'; });
    const pDk = dk != null ? Math.round(dk / c.tg * 100) : null;
    const tToday = dates.indexOf(t.date) >= 0 ? t.date : '';
    const mine = nv.find(x => x.me);
    return {
      cfg: c, dates: dates.length, conNgay: rem.length, last, done, dk, pDk, c: cls(pDk), p: Math.round(done / c.tg * 100), pMt: c.mt ? Math.round(done / c.mt * 100) : null,
      pdkMt: dk != null && c.mt ? Math.round(dk / c.mt * 100) : null, tienDo: Math.round(doneW / W * 100),
      tg: need(c.tg), mt: need(c.mt), days, nv,
      today: tToday ? { d: tToday, we: isWe(tToday), can: tToday > last ? r1(Math.max(0, c.tg - done) / (remW || 1) * w(tToday)) : null,
        canNV: mine && mine.tg != null && tToday > last ? r1(Math.max(0, mine.tg - mine.dt) / (remW || 1) * w(tToday)) : null } : null,
      sap: !tToday && t.date < c.from ? c.from : '', het: t.date > c.to
    };
  }

  /** Môn thi đua của siêu thị hôm nay so với target Event. "Về số" cùng cách tính với veSo/lkThem trong dash.html. */
  async function thiDua(env, c, B, R) {
    if (!Array.isArray(R.ct) || !R.ct.length) return [];
    const T = (await docOf(env, 'meta/thiDuaLuyKe')) || {}, L = (await docOf(env, 'meta/luyKeST')) || {}, den = dmy2iso(R.ngay), tong = (L.quyThoiGian || {}).tong || 30, hs = (c.td || TD_DEF) / 100;
    const st = {};
    const m = /^(\d{1,2})\/(\d{1,2})/.exec(String(L.denHetNgay || '')), cungThang = m && +m[2] === +den.slice(5, 7);
    if (cungThang) (T.rows || []).forEach(r => { st[chuan(r[0])] = { ten: r[0], loai: r[1], lk: num(r[3]), tg: num(r[4]) }; });   // lũy kế tháng cũ: môn và target đã đổi, không ghép
    const tu = cungThang ? den.slice(0, 8) + m[1].padStart(2, '0') : '', so = {};   // so[ngày][môn] = số bán các ngày sau lũy kế
    if (tu) {
      const rs = (await env.DB.prepare('SELECT k,v FROM kv WHERE k>? AND k<=?').bind('wk:' + tu, 'wk:' + den).all()).results || [];
      rs.forEach(r => { try { const x = JSON.parse(r.v).ct || {}, o = so[r.k.slice(3)] = {}; Object.keys(x).forEach(k => { o[chuan(k)] = +x[k].th || 0; }); } catch (e) {} });
      [B.cuoiNgay, R].forEach(D => { const d = D && dmy2iso(D.ngay); if (!d || d <= tu || d > den) return; const o = so[d] = so[d] || {}; (D.ct || []).forEach(x => { o[chuan(x.ten)] = +x.thucHien || 0; }); });
    }
    return R.ct.filter(x => x && x.ten).map(x => {
      const k = chuan(x.ten), s = st[k], th = num(x.thucHien) || 0, tn = num(x.targetNgay) > 0 ? num(x.targetNgay) : s && s.tg > 0 ? s.tg / tong : null;   // ảnh làm tròn target về 0: lấy target tháng ÷ số ngày
      const tg = tn ? tn * hs : null, p = tg ? pcS(th, tg) : null;
      const vs = !!(tu && s && s.tg > 0 && s.lk != null && s.lk + Object.keys(so).reduce((a, d) => a + (so[d][k] || 0), 0) >= s.tg);
      return { ten: s ? s.ten : x.ten, sl: String(x.loai || (s && s.loai) || '').toUpperCase() === 'SL', th: r1(th), tg: tg == null ? null : tg < 1 ? Math.round(tg * 100) / 100 : r1(tg), p, vs, c: vs ? 'g' : cls(p) };
    }).sort((a, b) => (b.p == null ? -1 : b.p) - (a.p == null ? -1 : a.p) || a.ten.localeCompare(b.ten, 'vi'));
  }

  /** Số Event hôm nay theo bản Realtime mới nhất của Dashboard. null = hôm nay ngoài Event / chưa có ảnh hôm nay. */
  async function realtime(env, c, D, x) {
    const t = nowInfo_(); if (t.date < c.from || t.date > c.to) return null;
    const B = (await docOf(env, 'meta/baoCaoNgay')) || {}, ok = R => R && dmy2iso(R.ngay) === t.date && R.tongDT != null;
    const cuoi = ok(B.cuoiNgay), R = cuoi ? B.cuoiNgay : ok(B.realtime) ? B.realtime : null;
    const wk = (c.wk || 100) / 100, w = d => isWe(d) ? wk : 1;
    let truoc = 0, W = 0;   // đã đạt trước hôm nay · trọng số từ hôm nay tới hết Event
    for (let d = c.from; d <= c.to; d = addDays_(d, 1)) { if (d < t.date) truoc += (D.d[d] && D.d[d].st) || 0; else W += w(d); }
    const canOf = g => g ? r1(Math.max(0, g - truoc) / W * w(t.date)) : null;
    const can = canOf(c.tg), out = { can, canMt: canOf(c.mt), we: isWe(t.date), cuoi };
    if (!R) return Object.assign(out, { none: true });
    const MO = 450, DONG = 1320, g = /^(\d{1,2}):(\d{2})/.exec(R.gio || '');   // giờ bán 7h30–22h (giống ảnh Realtime)
    const qua = cuoi ? DONG - MO : g ? Math.min(DONG - MO, Math.max(0, +g[1] * 60 + +g[2] - MO)) : null, con = qua == null ? null : DONG - MO - qua;
    const pc = (v, n) => n ? pcS(v, n) : v > 0 || n === 0 ? 100 : null;
    const st = r1(+R.tongDT), dk = qua ? r1(st / qua * (DONG - MO)) : null, thieu = r1(Math.max(0, can - st));
    const info = {}; x.nv.forEach(v => { info[v.ma] = v; });
    const nv = (R.nv || []).filter(v => v && info[String(v.ma)] && num(v.dt) != null).map(v => {
      const i = info[String(v.ma)], dt = r1(+v.dt), tg = i.ph == null ? null : r1(can * i.ph);
      const p = tg == null ? null : pc(dt, tg); return { ma: i.ma, ten: i.ten, me: i.me, dt, tg, p, c: cls(p) };
    }).sort((a, b) => b.dt - a.dt);
    const pDk = dk == null ? null : pc(dk, can), tong = r1(truoc + st);
    return Object.assign(out, { gio: R.gio || '', st, p: pc(st, can), dk, pDk, c: cls(pDk), thieu, con, gioCan: con > 0 && thieu > 0 ? r1(thieu / (con / 60)) : null,
      tong, pTong: Math.round(tong / c.tg * 100), nv, td: c.td || TD_DEF, ct: await thiDua(env, c, B, R) });
  }

  async function myMa(env, s) {
    if (s.level >= 2 && s.role === 'admin') return '';
    const m = await maMap(env, staffNames, kvGet).catch(() => ({}));
    return Object.keys(m).find(k => m[k] === s.name) || '';
  }
  const canSee = (s, c) => s.level >= 2 || (c && c.see);

  async function archive(env, c) {
    const D = await daysOf(env, c);
    if (!Object.keys(D.d).length) return;
    const x = await compute(env, c, D, '');
    const old = (await kvGet(env, 'ev_old')) || [];
    const row = { id: c.id, name: c.name, from: c.from, to: c.to, tg: c.tg, mt: c.mt, done: x.done, p: x.p, pMt: x.pMt, nDays: Object.keys(D.d).length,
      top: x.nv.slice(0, 5).map(v => ({ ten: v.ten, dt: v.dt, p: v.p })), at: now() };
    await kvSet(env, 'ev_old', [row].concat(old.filter(o => o.id !== c.id)).slice(0, 20));
  }

  /** Dòng nhắc nhỏ cho trang Hôm nay (b4 home). null = không có Event đang chạy / NV không được xem. */
  async function mini(env, s) {
    const c = await cfgOf(env); if (!c || !canSee(s, c)) return null;
    const t = nowInfo_(); if (t.date > c.to) return null;
    const x = await compute(env, c, await daysOf(env, c), await myMa(env, s));
    return { name: c.name, conNgay: x.today ? x.dates - x.days.findIndex(d => d.d === t.date) : x.conNgay, sap: x.sap, can: x.today && x.today.can, canNV: x.today && x.today.canNV, pDk: x.pDk, c: x.c };
  }

  async function cron(env) {
    const t = nowInfo_();
    try { await capture(env); } catch (e) { console.warn('ev cap', e && e.message); }
    if (t.min < 21 * 60 + 45 || t.min >= 22 * 60 + 30) return;
    if ((await kvGet(env, 'ev_nhac')) === t.date) return;
    await kvSet(env, 'ev_nhac', t.date);
    const B = await docOf(env, 'meta/baoCaoNgay'), C = B && B.cuoiNgay;
    if (C && dmy2iso(C.ngay) === t.date && C.tongDT != null) return;   // đã có số cuối ngày
    const c = await cfgOf(env), inEv = c && t.date >= c.from && t.date <= c.to;
    const tc = ((await env.DB.prepare('SELECT name FROM acct WHERE role>=2').all()).results || []).map(x => x.name);
    await notify(env, { kind: 'doso', title: 'Đổ số cuối ngày', body: 'Chụp ảnh Realtime cuối ngày trên ĐMXwork rồi tải lên Số liệu.' + (inEv ? ' Event ' + c.name + ' cần số hôm nay.' : ''), url: '/#db', admin: true, staff: tc, force: true });
  }

  return {
    _cron: cron, _mini: mini, _chot: chot,
    'GET /api/ev': async (env, req) => {
      const s = await session(env, req), c = await cfgOf(env);
      const old = s.level >= 2 || (c && c.see) ? ((await kvGet(env, 'ev_old')) || []) : [];
      if (!c || !canSee(s, c)) return { admin: s.level >= 2, none: true, old };
      await capture(env).catch(() => {});
      const D = await daysOf(env, c), x = await compute(env, c, D, await myMa(env, s));
      x.rt = await realtime(env, c, D, x).catch(e => { console.warn('ev rt', e && e.message); return null; });
      return Object.assign(x, { admin: s.level >= 2, old });
    },
    /** Cài đặt Event (ADMIN). {name, from, to, tg, mt, wk, td, see} · {end:true} = kết thúc + lưu vào Event cũ */
    'POST /api/ev/cfg': async (env, req) => {
      await session(env, req, 2);
      const b = await body(req), cur = await cfgOf(env);
      if (b.end) { if (cur) { await archive(env, cur); await env.DB.prepare("DELETE FROM kv WHERE k IN ('ev_cfg','ev_days')").run(); } return { ok: true }; }
      const name = String(b.name || '').trim().slice(0, 60), from = String(b.from || ''), to = String(b.to || '');
      const tg = num(b.tg), mt = num(b.mt), wk = num(b.wk) == null ? 100 : num(b.wk), td = num(b.td) == null ? TD_DEF : num(b.td);
      if (!name) fail(400, 'Nhập tên Event.');
      if (!ISO.test(from) || !ISO.test(to) || to < from) fail(400, 'Ngày bắt đầu / kết thúc chưa đúng.');
      if (addDays_(from, 90) < to) fail(400, 'Event dài tối đa 90 ngày.');
      if (!tg || tg <= 0) fail(400, 'Nhập target (triệu).');
      if (mt != null && mt < 0) fail(400, 'Mục tiêu không hợp lệ.');
      if (wk < 50 || wk > 400) fail(400, 'Cuối tuần nhập từ 50 đến 400 (%).');
      if (td < 50 || td > 500) fail(400, 'Target thi đua nhập từ 50 đến 500 (%).');
      const same = cur && cur.from === from && cur.name === name;
      if (cur && !same) await archive(env, cur);
      const c = { id: same ? cur.id : String(now()), name, from, to, tg, mt: mt || null, wk, td, see: !!b.see };
      await kvSet(env, 'ev_cfg', c);
      if (!same) await kvSet(env, 'ev_days', { id: c.id, d: {} });
      await capture(env).catch(() => {});
      return { ok: true, cfg: c };
    },
    /** Sửa số 1 ngày bằng tay (ADMIN): {d, st} · {d, st:null} = bỏ sửa tay (lấy lại từ Cuối ngày) */
    'POST /api/ev/day': async (env, req) => {
      await session(env, req, 2);
      const b = await body(req), c = await cfgOf(env);
      if (!c) fail(400, 'Chưa có Event.');
      const d = String(b.d || ''); if (!ISO.test(d) || d < c.from || d > c.to) fail(400, 'Ngày không thuộc Event.');
      const D = await daysOf(env, c), st = num(b.st);
      if (st == null) delete D.d[d];
      else D.d[d] = Object.assign({}, D.d[d] || { nv: {} }, { st, tay: true });
      await kvSet(env, 'ev_days', D);
      if (st == null) await capture(env).catch(() => {});
      return { ok: true };
    }
  };
}
