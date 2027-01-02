// So sánh tuần (21/12, app 4.17.0): mỗi tháng chia tuần 7 ngày từ ngày 1 (1–7, 8–14, 15–21, 22–28, 29–cuối tháng).
// Sổ số ngày kv `wk:<YYYY-MM-DD>` = bản Cuối ngày của Dashboard (meta/baoCaoNgay.cuoiNgay) chép mỗi ngày:
//   { st, nganh:{ten:{dt,sl}}, nv:{ma:{dt,sl,ten}}, ct:{ten:{th,tg,loai}}, tdnv:{ma:{n,dat,dk}}, chot, goc }
// Sáng hôm sau có ảnh lũy kế thì chốt lại theo chênh lệch lũy kế 2 ngày (chotLai): trừ đơn nhập trả sau giờ chụp, bù môn ảnh Cuối ngày bị sót.
//   chot = lúc chốt, goc = {st, nganh, nv, ct} của bản Cuối ngày trước khi chốt.
// tdnv = ảnh chụp thi đua lũy kế từng NV (thiDuaNV, % dự kiến) lúc cron chạy trong ngày đó (NV chỉ có số lũy kế).
// So sánh theo TRUNG BÌNH MỖI NGÀY có số (tuần cuối tháng ngắn, tuần đang chạy chưa đủ ngày). Mọi người xem được cả team.
import { nowInfo_, addDays_, isoDow_ } from './gas/core.js';
import { rosterRange } from './roster.js';
import { tgThang } from './line/pt.js';
import { maMap, maHien, ck, khopMon, ptd, monTD } from './dash.js';

const r1 = v => v == null ? null : Math.round(v * 10) / 10;
const num = v => v == null || v === '' || !isFinite(+v) ? null : +v;
const dmy2iso = s => { const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(s || '')); return m ? m[3] + '-' + m[2] + '-' + m[1] : ''; };
const pad = n => String(n).padStart(2, '0');
const lastDay = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
const chg = (a, b) => a == null || b == null || !a ? null : Math.round((b - a) / Math.abs(a) * 100);
const short = n => String(n || '').replace(/\s*\(.*\)$/, '');

/** Tuần thứ w (1..5) của tháng ym 'YYYY-MM' → {from, to, w, ym} */
function weekOf(ym, w) {
  const [y, m] = ym.split('-').map(Number), L = lastDay(y, m), a = (w - 1) * 7 + 1;
  return { ym, w, from: ym + '-' + pad(a), to: ym + '-' + pad(Math.min(L, a + 6)) };
}
const nWeeks = ym => { const [y, m] = ym.split('-').map(Number); return Math.ceil(lastDay(y, m) / 7); };
function weekAt(d) { const ym = d.slice(0, 7); return weekOf(ym, Math.ceil(+d.slice(8) / 7)); }
function prevWeek(W) {
  if (W.w > 1) return weekOf(W.ym, W.w - 1);
  const [y, m] = W.ym.split('-').map(Number), ym = m === 1 ? (y - 1) + '-12' : y + '-' + pad(m - 1);
  return weekOf(ym, nWeeks(ym));
}
function nextWeek(W) {
  if (W.w < nWeeks(W.ym)) return weekOf(W.ym, W.w + 1);
  const [y, m] = W.ym.split('-').map(Number), ym = m === 12 ? (y + 1) + '-01' : y + '-' + pad(m + 1);
  return weekOf(ym, 1);
}

/** Tuần đủ số để so: có từ 3 ngày, hoặc tuần cuối tháng chỉ 2 ngày mà có đủ cả 2. Tuần mới 1–2 ngày (nhất là dính lễ) thì chưa nói lên gì. */
const duSo = (n, len) => n >= 3 || (n === 2 && len === 2);
const dai = W => Math.round((Date.parse(W.to) - Date.parse(W.from)) / 864e5) + 1;

export function tuanRoutes(H) {
  const { session, kvGet, kvSet, staffNames, evChot } = H;
  const docOf = async (env, p) => { const r = await env.DB.prepare('SELECT d FROM dash_doc WHERE path=? AND del=0').bind(p).first().catch(() => null); try { return r ? JSON.parse(r.d) : null; } catch (e) { return null; } };

  /** Chép bản Cuối ngày + thi đua lũy kế NV vào sổ ngày (cron 5 phút + mỗi lần xem). */
  async function capture(env) {
    const t = nowInfo_();
    const B = await docOf(env, 'meta/baoCaoNgay'), C = B && B.cuoiNgay, d = C && dmy2iso(C.ngay);
    if (d && C.tongDT != null) {
      const k = 'wk:' + d, cur = (await kvGet(env, k)) || {};
      const rec = Object.assign({}, cur, { st: +C.tongDT, nganh: {}, nv: {}, ct: {} });
      (C.nganh || []).forEach(x => { if (x && x.ten) rec.nganh[x.ten] = { dt: num(x.dt), sl: num(x.sl) }; });
      (C.nv || []).forEach(x => { if (x && x.ma != null && num(x.dt) != null) rec.nv[String(x.ma)] = { dt: +x.dt, sl: num(x.sl), ten: String(x.ten || '') }; });
      (C.ct || []).forEach(x => { if (x && x.ten) rec.ct[String(x.ten).replace(/^\s*T(1[0-2]|0?[1-9])\s*[-–:]\s*/i, '')] = { th: num(x.thucHien), tg: num(x.targetNgay), loai: x.loai || 'DT' }; });
      const a = JSON.stringify(cur), b = JSON.stringify(rec);
      if (a !== b && !cur.chot) await kvSet(env, k, rec);   // đã chốt theo lũy kế thì không chép đè
    }
    // thi đua lũy kế NV: chụp 1 lần mỗi giờ vào ngày hôm nay (số dự kiến = %HT × tổng ngày / ngày đã qua)
    const kk = 'wk:' + t.date, cur = (await kvGet(env, kk)) || {};
    if (cur.tdAt && Date.now() - cur.tdAt < 36e5) return;
    const L = (await docOf(env, 'meta/luyKeST')) || {}, q = L.quyThoiGian || {}, he = q.ngay ? (q.tong || 30) / q.ngay : 1;
    const rs = (await env.DB.prepare("SELECT path,d FROM dash_doc WHERE del=0 AND (path LIKE 'thiDuaNV/%' OR path LIKE 'nhanVien/%' OR path='meta/thiDuaLuyKe')").all()).results || [], G = {};
    rs.forEach(r => { if (!r.path.startsWith('thiDuaNV/')) try { G[r.path] = JSON.parse(r.d); } catch (e) {} });
    const sr = (G['meta/thiDuaLuyKe'] || {}).rows || [], khop = khopMon(sr.map(x => String(x[0] || '')).filter(Boolean)), n = +L.soNV || Object.keys(G).filter(p => p.startsWith('nhanVien/') && G[p].hien !== false).length || 1;
    const td = {};
    rs.filter(r => r.path.startsWith('thiDuaNV/')).forEach(r => { try { const p = ptd(L, G['nhanVien/' + r.path.slice(9)]), T = JSON.parse(r.d); if (!T || !Array.isArray(T.rows) || !T.rows.length) return; const dk = T.rows.filter(x => num(x[1]) != null).map(x => { const t = khop(String(x[0] || '')), h = t && sr.find(y => String(y[0]) === t); return num(x[1]) * he * (h ? monTD(h, n, p).he : 1); });
      if (dk.length) td[r.path.slice(9)] = { n: dk.length, dat: dk.filter(v => v >= 100).length, dk: r1(dk.reduce((s, v) => s + v, 0) / dk.length) }; } catch (e) {} });
    if (Object.keys(td).length) await kvSet(env, kk, Object.assign({}, cur, { tdnv: td, tdAt: Date.now() }));
  }

  /** Chốt lại số 1 ngày = lũy kế đến hết ngày đó − lũy kế đến hết hôm trước (sổ ck_luy, camket.js chép mỗi khi có ảnh lũy kế mới).
   *  Chỉ chốt khi có đủ 2 ngày liền nhau (ngày 1 thì chính là lũy kế) và số không lệch vô lý so với bản Cuối ngày. */
  async function chotLai(env) {
    const cap = (await kvGet(env, 'ck_cap')) || {}, d = cap.day; if (!d) return false;
    const da = (await kvGet(env, 'wk_chot')) || {}; if (da.a === cap.a) return false;
    await kvSet(env, 'wk_chot', { a: cap.a, d });
    const truoc = addDays_(d, -1), dau = d.slice(8) === '01', L = { [d]: {}, [truoc]: {} };
    ((await env.DB.prepare('SELECT ma,day,d FROM ck_luy WHERE day IN (?,?)').bind(d, truoc).all()).results || []).forEach(r => { try { L[r.day][r.ma] = JSON.parse(r.d); } catch (e) {} });
    const A = L[d], B = dau ? {} : L[truoc], a = A[''], b = dau ? { dt: 0, mon: [], ng: [] } : B['']; if (!a || !b || a.dt == null || b.dt == null) return false;
    const k = 'wk:' + d, cur = (await kvGet(env, k)) || {}, goc = cur.goc || { st: cur.st == null ? null : cur.st, nganh: cur.nganh || {}, nv: cur.nv || {}, ct: cur.ct || {} };
    const st = r1(a.dt - b.dt); if (goc.st != null && (st < goc.st * 0.5 - 50 || st > goc.st * 1.4 + 50)) return false;   // lũy kế đọc sai thì để nguyên bản Cuối ngày
    const r2 = v => Math.round(v * 100) / 100, tim = (O, t) => Object.keys(O).find(x => ck(x) === ck(t)), rec = Object.assign({}, cur, { st, goc, chot: Date.now(), nganh: Object.assign({}, goc.nganh), nv: Object.assign({}, goc.nv), ct: Object.assign({}, goc.ct) });
    (a.mon || []).forEach(m => { const p = (b.mon || []).find(x => ck(x[0]) === ck(m[0])); if (m[2] == null || (!p && !dau) || (p && p[2] == null)) return; const t = tim(rec.ct, m[0]), c = t ? rec.ct[t] : null, th = r2(m[2] - (p ? p[2] : 0));
      if (t) delete rec.ct[t]; rec.ct[m[0]] = { th, tg: c && c.tg != null ? c.tg : m[3] == null ? null : m[1] ? Math.round(m[3] / (a.tong || 30)) : r2(m[3] / (a.tong || 30)), loai: m[1] ? 'SL' : 'DT' }; });
    if (Array.isArray(a.ng) && a.ng.length && (dau || (Array.isArray(b.ng) && b.ng.length))) a.ng.forEach(m => { const p = (b.ng || []).find(x => ck(x[0]) === ck(m[0])); if (m[2] == null || (!p && !dau)) return; const t = tim(rec.nganh, m[0]); if (t) delete rec.nganh[t]; rec.nganh[m[0]] = { dt: r1(m[2] - (p ? p[2] || 0 : 0)), sl: m[1] == null ? null : m[1] - (p ? p[1] || 0 : 0) }; });
    const nv = {}; Object.keys(A).filter(m => m).forEach(m => { const x = A[m], y = dau ? { dt: 0, sl: 0 } : B[m]; if (x.dt == null || !y || y.dt == null) return; const c = goc.nv[m] || {}; nv[m] = { dt: r1(x.dt - y.dt), sl: x.sl != null && y.sl != null ? x.sl - y.sl : c.sl == null ? null : c.sl, ten: c.ten || x.ten || '' }; });
    const NV = Object.assign({}, goc.nv, nv), tong = Object.keys(NV).reduce((s, m) => s + (NV[m].dt || 0), 0); if (Object.keys(nv).length && Math.abs(tong - st) <= Math.max(6, Math.abs(st) * 0.04)) rec.nv = NV;   // các bạn cộng lại phải ra số siêu thị
    await kvSet(env, k, rec); if (evChot) await evChot(env, d, rec);
    return true;
  }

  async function days(env, W) {
    const rs = (await env.DB.prepare('SELECT k,v FROM kv WHERE k>=? AND k<=?').bind('wk:' + W.from, 'wk:' + W.to).all()).results || [];
    const out = {}; rs.forEach(r => { try { out[r.k.slice(3)] = JSON.parse(r.v); } catch (e) {} });
    return out;
  }
  /** Gộp 1 tuần: tổng + số ngày có số + trung bình/ngày. tenM: mỗi môn 1 tên (ảnh đọc dấu mỗi ngày một kiểu: Hút Ẩm / Hút Ấm / Hút Âm) */
  function sum(W, D, tenM, off) {
    const ds = Object.keys(D).filter(d => D[d].st != null).sort();
    const n = ds.length, S = { n, dates: ds, st: 0, nganh: {}, nv: {}, ct: {}, tdnv: null };
    ds.forEach(d => {
      const x = D[d]; S.st += x.st;
      Object.keys(x.nganh || {}).forEach(k => { const o = S.nganh[k] = S.nganh[k] || { dt: 0, sl: 0 }; o.dt += x.nganh[k].dt || 0; o.sl += x.nganh[k].sl || 0; });
      Object.keys(x.nv || {}).forEach(k => { if (off(k, d)) return; const o = S.nv[k] = S.nv[k] || { dt: 0, sl: 0, n: 0, ten: '' }; o.dt += x.nv[k].dt || 0; o.sl += x.nv[k].sl || 0; if (x.nv[k].ten) o.ten = x.nv[k].ten; });
      Object.keys(x.ct || {}).forEach(k => { const t = tenM(k), o = S.ct[t] = S.ct[t] || { th: 0, tg: 0, loai: x.ct[k].loai }; o.th += x.ct[k].th || 0; o.tg += x.ct[k].tg || 0; });
    });
    // trung bình của 1 bạn chia theo ngày bạn đó ĐI LÀM (không OFF), ngày đi làm mà không có trên ảnh = bán 0
    Object.keys(S.nv).forEach(k => { S.nv[k].n = ds.filter(d => !off(k, d)).length; });
    const tdd = Object.keys(D).filter(d => D[d].tdnv).sort(); if (tdd.length) S.tdnv = D[tdd[tdd.length - 1]].tdnv;
    return S;
  }
  const avg = (v, n) => n ? r1(v / n) : null;
  const pctHT = o => o && o.tg ? Math.round(o.th / o.tg * 1000) / 10 : null;
  const dem = ct => { const a = Object.values(ct).map(pctHT).filter(v => v != null); return a.length ? { dat: a.filter(v => v >= 100).length, gan: a.filter(v => v >= 80 && v < 100).length, bd: a.filter(v => v < 80).length, n: a.length } : null; };

  async function view(env, s, W) {
    await capture(env).catch(e => console.warn('tuan cap', e && e.message));
    const P = prevWeek(W), P2 = prevWeek(P), P3 = prevWeek(P2), all = await days(env, { from: P3.from, to: W.to }), cat = w => Object.fromEntries(Object.entries(all).filter(([d]) => d >= w.from && d <= w.to)), DA = cat(P), DB = cat(W), ten = {}, tenM = k => ten[ck(k)] = ten[ck(k)] || k;
    (((await docOf(env, 'meta/thiDuaLuyKe')) || {}).rows || []).forEach(r => { if (r && r[0]) tenM(String(r[0])); });
    const mm = await maMap(env, staffNames, kvGet).catch(() => ({})), Ro = await rosterRange(env, P3.from, W.to).catch(() => ({})), off = (m, d) => { const l = (Ro[d] || {})[mm[m]]; return !!l && l.c !== 'W'; };
    const A = sum(P, DA, tenM, off), B = sum(W, DB, tenM, off), B4 = [sum(P3, cat(P3), tenM, off), sum(P2, cat(P2), tenM, off), A, B];
    const t4 = [P3, P2, P, W].map((w, i) => ({ w: w.w, from: w.from, to: w.to, n: B4[i].n, len: dai(w), du: duSo(B4[i].n, dai(w)), b: avg(B4[i].st, B4[i].n) }));
    // mỗi tuần so với tuần ĐỦ SỐ gần nhất trước nó; tuần chưa đủ thì chỉ có số, không có %
    const o4 = ma => { let tr = null; return B4.map((S, i) => { const x = S.nv[ma], v = x ? avg(x.dt, x.n) : null, n = x ? x.n : 0, du = t4[i].du && n >= 2, p = du ? chg(tr, v) : null; if (du) tr = v; return { v, p, n, du }; }); };   // bạn đi làm có 1 ngày trong tuần cũng chưa đủ để so
    const meMa = s.role === 'admin' ? '' : (Object.keys(mm).find(k => mm[k] === s.name) || '');
    const nganh = [...new Set(Object.keys(B.nganh).concat(Object.keys(A.nganh)))].map(k => {
      const a = avg((A.nganh[k] || {}).dt, A.n), b = avg((B.nganh[k] || {}).dt, B.n);
      return { t: k, a, b, p: chg(a, b) };
    }).sort((x, y) => (y.b || 0) - (x.b || 0));
    const td = [...new Set(Object.keys(B.ct).concat(Object.keys(A.ct)))].map(k => { const a = pctHT(A.ct[k]), b = pctHT(B.ct[k]); return { t: k, a, b, d: a != null && b != null ? r1(b - a) : null }; })
      .sort((x, y) => (x.b == null ? 1e9 : x.b) - (y.b == null ? 1e9 : y.b));
    const hien = await maHien(env), nv = [...new Set(B4.flatMap(S => Object.keys(S.nv)))].filter(k => !hien || hien.has(k)).map(k => {
      const a = A.nv[k], b = B.nv[k];
      const dA = a ? avg(a.dt, a.n) : null, dB = b ? avg(b.dt, b.n) : null, sA = a ? avg(a.sl, a.n) : null, sB = b ? avg(b.sl, b.n) : null;
      const ta = A.tdnv && A.tdnv[k], tb = B.tdnv && B.tdnv[k];
      return { ma: k, ten: mm[k] ? short(mm[k]) : ((B4.map(S => S.nv[k]).find(Boolean) || {}).ten || k), t4: o4(k), a: dA, b: dB, p: chg(dA, dB), sa: sA, sb: sB, sp: chg(sA, sB),
        ta: ta ? { dat: ta.dat, n: ta.n, dk: ta.dk } : null, tb: tb ? { dat: tb.dat, n: tb.n, dk: tb.dk } : null, me: k === meMa };
    }).sort((x, y) => (y.p == null ? -1e9 : y.p) - (x.p == null ? -1e9 : x.p) || (y.b || 0) - (x.b || 0));
    const t = nowInfo_(), nx = nextWeek(W);
    return {
      w: { ...W, n: B.n, len: dai(W) }, p: { ...P, n: A.n, len: dai(P) }, t4,
      canNext: nx.from <= t.date, st: { a: avg(A.st, A.n), b: avg(B.st, B.n), ta: r1(A.st), tb: r1(B.st), p: chg(avg(A.st, A.n), avg(B.st, B.n)) },
      dem: { a: dem(A.ct), b: dem(B.ct) }, nganh, td, nv, level: s.level
    };
  }

  /** 7 ngày liền: từng bạn đạt hay không đạt mức mỗi ngày = target tháng ÷ số ngày của tháng (mức gốc, KHÔNG dồn phần thiếu như ảnh Realtime: dồn thì bạn đã thiếu sẽ đỏ mãi).
   *  q: {tu} = ngày đầu, hoặc {den} = ngày cuối, trống = 7 ngày gần nhất có số. Ngày OFF không tính. Quản lý, trưởng ca xem cả nhóm; nhân viên chỉ thấy dòng của mình. */
  async function theoNgay(env, s, q) {
    const nay = nowInfo_().date, moc = async c => { const r = await env.DB.prepare("SELECT k FROM kv WHERE k>='wk:' AND k<=? AND json_extract(v,'$.st') IS NOT NULL ORDER BY k " + c + ' LIMIT 1').bind('wk:' + nay).first(); return r ? r.k.slice(3) : ''; };
    const cuoi = await moc('DESC') || nay, dau = await moc('ASC') || nay;
    let tu = q.tu || addDays_(q.den && q.den < cuoi ? q.den : cuoi, -6); if (tu > cuoi) tu = cuoi; if (addDays_(tu, 6) < dau) tu = dau;
    const den = addDays_(tu, 6), D = await days(env, { from: tu, to: den }), ng = [0, 1, 2, 3, 4, 5, 6].map(i => addDays_(tu, i));
    const L = (await docOf(env, 'meta/luyKeST')) || {}, mm = await maMap(env, staffNames, kvGet).catch(() => ({})), hien = await maHien(env), R = await rosterRange(env, tu, den).catch(() => ({}));
    const V = {}; ((await env.DB.prepare("SELECT path,d FROM dash_doc WHERE del=0 AND path>='nhanVien/' AND path<'nhanVien0'").all()).results || []).forEach(r => { try { V[r.path.slice(9)] = JSON.parse(r.d); } catch (e) {} });
    // target tháng của từng bạn: số ghi trong sổ lũy kế của đúng tháng đó; tháng này chưa có ảnh lũy kế thì lấy target đang đặt
    const T = {}; ((await env.DB.prepare("SELECT ma,day,json_extract(d,'$.tg') tg FROM ck_luy WHERE day>=? AND day<=? AND ma<>'' ORDER BY day").bind(tu.slice(0, 7) + '-01', den.slice(0, 7) + '-31').all()).results || []).forEach(r => { if (+r.tg > 0) T[r.ma + r.day.slice(0, 7)] = +r.tg; });
    const muc = (m, d) => { const ym = d.slice(0, 7), t = T[m + ym] || (ym === nay.slice(0, 7) ? +tgThang(L, d).cua(m, V[m]) || 0 : 0); return t ? t / lastDay(+ym.slice(0, 4), +ym.slice(5)) : null; };
    const meMa = s.role === 'admin' ? '' : Object.keys(mm).find(k => mm[k] === s.name) || '', het = s.level >= 2;
    const ma = [...new Set(hien ? [...hien] : Object.values(D).flatMap(x => Object.keys(x.nv || {})))].filter(m => het || m === meMa);
    const nv = ma.map(m => {
      let dat = 0, lam = 0, ban = 0, tg = 0;
      const o = ng.map(d => {
        const x = D[d]; if (!x || x.st == null) return { k: 'chua' };
        const r = (x.nv || {})[m], v = r ? r1(r.dt) || 0 : 0, l = (R[d] || {})[mm[m]], g = muc(m, d); if (l && l.c !== 'W') return v > 0 ? { k: 'off', v } : { k: 'off' };
        if (g == null) return { k: '', v }; lam++; ban += v; tg += g; if (v >= g) dat++;
        return { k: v >= g ? 'x' : v >= g * 0.8 ? 'v' : 'd', v };
      });
      return { ten: mm[m] ? short(mm[m]) : (V[m] || {}).ten || m, me: m === meMa, o, dat, lam, ban: r1(ban), tg: r1(tg), p: tg ? Math.floor(ban / tg * 100 + 1e-9) : null };
    }).filter(x => x.lam || x.o.some(y => y.v != null)).sort((a, b) => (a.lam ? a.dat / a.lam : 9) - (b.lam ? b.dat / b.lam : 9) || (a.p == null ? 1e9 : a.p) - (b.p == null ? 1e9 : b.p));
    return { tu, den, dau, cuoi, het, ng: ng.map(d => ({ d, t: isoDow_(d), co: !!(D[d] && D[d].st != null) })), nv };
  }

  return {
    _cron: env => capture(env), _chotLai: chotLai,
    /** GET /api/tuan?d=YYYY-MM-DD (ngày bất kỳ trong tuần muốn xem; mặc định hôm nay) */
    'GET /api/tuan': async (env, req, url) => {
      const s = await session(env, req);
      let d = String(url.searchParams.get('d') || ''); if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) d = nowInfo_().date;
      return view(env, s, weekAt(d));
    },
    'GET /api/tuan/ngay': async (env, req, url) => {
      const s = await session(env, req), ok = k => { const d = String(url.searchParams.get(k) || ''); return /^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(Date.parse(d)) ? d : ''; };
      return theoNgay(env, s, { tu: ok('tu'), den: ok('den') });
    },
    /** Số thi đua từng ngày trong tháng (Dashboard cộng vào lũy kế để biết môn đã về số): {d:{'YYYY-MM-DD':{môn: thực hiện}}} */
    'GET /api/tuan/ct': async (env, req) => {
      const ses = await session(env, req), ym = nowInfo_().date.slice(0, 7), D = await days(env, { from: addDays_(ym + '-01', -1).slice(0, 7) + '-01', to: ym + '-31' }), d = {}, s = {};
      // s = doanh thu từng ngày (cả tháng trước: sáng ngày 1 còn xem Cuối ngày hôm qua) để dồn target ngày, chỉ ADMIN nhận
      if (ses.level >= 2) Object.keys(D).forEach(k => { const x = D[k]; if (x.st != null) s[k] = { st: x.st, nv: Object.fromEntries(Object.keys(x.nv || {}).map(m => [m, +x.nv[m].dt || 0])) }; });
      Object.keys(D).forEach(k => { const c = D[k].ct; if (!c || k.slice(0, 7) !== ym) return; d[k] = {}; Object.keys(c).forEach(t => { d[k][t] = c[t].th || 0; }); });
      return { d, s };
    }
  };
}
