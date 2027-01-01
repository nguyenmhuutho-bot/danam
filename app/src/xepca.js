// Xếp ca nháp cho siêu thị (4.56.0): app tự chia ca tuần sau theo luật, quản lý sửa tay rồi duyệt, sau đó nhập lên trang phân ca MWG như cũ.
// Chỉ xếp BP All In One theo quân số; Tiếp Đón xoay 123/456; Quản lý + Trưởng ca xoay 123/456, T7 + CN 1 người 123-5 (nghỉ ca 4) và 1 người 2456 (đổi nhau).
// Lưu kv `xc:<thứ 2>` {at, by, n, ok, ng, g:{mã: [7 chuỗi ca]}, tay:{mã: [i]}}; chuỗi ca = "123", '' = OFF. Cài đặt kv `xc_cfg`. Chỉ cấp 2 xem.
import { nowInfo_, addDays_ } from './gas/core.js';
import { appNameOf, mondayOf, nvLock, CA } from './lich.js';
import { maMap } from './dash.js';

const S = '123', T = '456', F = '123456';
const DEF = { q: [6, 8], cungMin: [3, 4], off: 1, moc: 100, cung: [] };   // q, cungMin = [T2–T5, T6–CN] · off = số bạn OFF tối đa/ngày · moc = % doanh thu dự kiến được tự do OFF
const key = s => String(s || '').normalize('NFC').toLowerCase().trim();
const cuoi = i => i >= 4 ? 1 : 0;
export const gioCa = c => [...String(c || '')].reduce((a, x) => a + CA[x - 1].h, 0);
const dup = c => gioCa(c) >= 12, THU = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];   // đúp = 123456, 12345, 2345; ca gãy không tính
const gay = c => !!c && +c[c.length - 1] - +c[0] + 1 !== c.length;   // gãy = ca bị đứt quãng (2456, 1235)
const co = (c, x) => c.indexOf(x) >= 0, ls = c => !c ? '' : co(c, '1') && co(c, '2') && co(c, '3') && co(c, '4') && co(c, '5') && co(c, '6') ? 'F' : !/[56]/.test(c) ? 'S' : !/[1]/.test(c) && co(c, '6') ? 'T' : 'F';
function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/**
 * Xếp BP All In One. P = [{u, cung, nam (1 nam · 0 nữ · null chưa rõ), off:[7 bool], fix:[7 chuỗi ca hoặc null], truoc:'S'|'T'|'F'|'', truoc2, du (giờ làm nhiều hơn mức chung 4 tuần qua)}]
 * Mỗi ngày số bạn full = 2 × quân số − số bạn đi làm, còn lại chia đôi 123 / 456; rồi đổi chỗ 2 bạn trong ngày để ra bảng công bằng nhất. Trả {mã: [7 chuỗi ca]}.
 */
export function xepAI(P, cf, seed, vong) {
  const n = P.length, R = rng(seed || 1), g = P.map(() => Array(7).fill('')), tu = P.map(() => Array(7).fill(false)), day = [];
  let tF = 0, tFc = 0; const lam = P.map(() => 0), lamC = P.map(() => 0);
  for (let i = 0; i < 7; i++) {
    const q = cf.q[cuoi(i)], fr = []; let am = q, pm = q;
    const cv = [0, 0, 0, 0, 0, 0];
    P.forEach((p, k) => { if (p.fix[i] != null) { g[k][i] = p.fix[i]; for (const c of p.fix[i]) cv[c - 1]++; } else if (!p.off[i]) fr.push(k); });
    am = Math.max(0, q - Math.min(cv[0], cv[1], cv[2])); pm = Math.max(0, q - Math.min(cv[3], cv[4], cv[5]));
    let f = Math.min(fr.length, Math.max(0, am + pm - fr.length)), s, t;
    if (am + pm < fr.length) { const du = fr.length - am - pm; s = am + (du >> 1); t = fr.length - s; }
    else { s = Math.min(fr.length - f, Math.max(0, am - f)); t = fr.length - f - s; }
    for (let k = fr.length - 1; k > 0; k--) { const j = Math.floor(R() * (k + 1)); [fr[k], fr[j]] = [fr[j], fr[k]]; }
    fr.forEach((k, x) => { g[k][i] = x < f ? F : x < f + s ? S : T; tu[k][i] = true; }); day.push(fr);
    P.forEach((p, k) => { if (!g[k][i]) return; lam[k]++; if (cuoi(i)) lamC[k]++; if (g[k][i] === F) { tF++; if (cuoi(i)) tFc++; } });
  }
  const sum = a => a.reduce((x, y) => x + y, 0) || 1, sc = sum(lamC);
  // 4.135.0: chia đều số ca đúp + tổng giờ NGAY trong tuần (bạn OFF được bù tối đa 1 ngày); 4 tuần trước (du) chỉ đủ nặng để chọn ai ít hơn 1 ca đúp
  const ngayLam = lam.map(x => Math.max(6, x)), tbF = tF / n, tbU = (sum(ngayLam) + tF) / n, be = P.map(p => Math.max(-0.1, Math.min(0.1, (p.du || 0) / 150)));
  const mucC = P.map((p, k) => tFc * lamC[k] / sc);
  const nguoi = k => {
    let c = 0, nF = 0, nFc = 0, nS = 0, nT = 0, a = P[k].truoc2 || '', b = P[k].truoc || '';
    for (let i = 0; i < 7; i++) {
      const x = ls(g[k][i]);
      if (x === 'F') { nF++; if (cuoi(i)) nFc++; if (!i && P[k].gay) c += 60; else if (b === 'F') c += 400; }   // gãy hôm CN: tránh đúp T2, thiếu người thì vẫn được
      else if (x === 'S') { nS++; if (b === 'S') c += 5; else if (b === 'F' && a === 'S') c += 1; }
      else if (x === 'T') { nT++; if (b === 'T') c += 5; else if (b === 'F' && a === 'T') c += 1; }
      a = b; b = x;
    }
    return c + 12 * (nF - tbF + be[k]) ** 2 + 12 * (ngayLam[k] + nF - tbU + be[k]) ** 2 + 3 * (nFc - mucC[k]) ** 2 + 0.6 * (nS - nT) ** 2;
  };
  const ngay = i => {
    let c1 = 0, c2 = 0, m1 = 0, m2 = 0, nam = 0, nu = 0; const gt = [0, 0];   // gt: nữ, nam buổi 123 nhiều hơn buổi 456 mấy bạn
    for (let k = 0; k < n; k++) { const x = g[k][i]; if (!x) continue; const p = P[k];
      if (co(x, '2')) p.cung ? c1++ : m1++; if (co(x, '5')) p.cung ? c2++ : m2++;
      if (p.nam != null) gt[p.nam] += (co(x, '2') ? 1 : 0) - (co(x, '5') ? 1 : 0);
      if (co(x, '6')) { if (p.nam === 1) nam++; else if (p.nam === 0) nu++; } }
    const min = cf.cungMin[cuoi(i)];
    return 100 * (Math.max(0, min - c1) + Math.max(0, min - c2)) + 15 * (Math.max(0, 2 - m1) + Math.max(0, 2 - m2)) + 80 * ((nam ? 0 : 1) + (nu ? 0 : 1)) + 50 * gt.reduce((a, d) => a + Math.max(0, Math.abs(d) - 1) ** 2, 0);
  };
  const cN = P.map((p, k) => nguoi(k)), cD = [0, 1, 2, 3, 4, 5, 6].map(ngay);
  let tong = sum(cN) - 0 + cD.reduce((a, b) => a + b, 0), hay = tong, best = g.map(r => r.slice());
  const V = vong || 9000;
  for (let v = 0; v < V; v++) {
    const i = Math.floor(R() * 7), fr = day[i]; if (fr.length < 2) continue;
    const a = fr[Math.floor(R() * fr.length)], b = fr[Math.floor(R() * fr.length)]; if (g[a][i] === g[b][i]) continue;
    const x = g[a][i]; g[a][i] = g[b][i]; g[b][i] = x;
    const na = nguoi(a), nb = nguoi(b), nd = ngay(i), d = na + nb + nd - cN[a] - cN[b] - cD[i], nhiet = 14 * (1 - v / V) ** 2 + 0.05;
    if (d <= 0 || R() < Math.exp(-d / nhiet)) { cN[a] = na; cN[b] = nb; cD[i] = nd; tong += d; if (tong < hay - 1e-9) { hay = tong; best = g.map(r => r.slice()); } }
    else { g[b][i] = g[a][i]; g[a][i] = x; }
  }
  const o = {}; P.forEach((p, k) => { o[p.u] = best[k]; }); return o;
}

/** Tiếp Đón + quản lý: xoay ngược nhau. tr = ca hôm CN tuần trước ('S'|'T'|'F'|''); ql = 1: T7, CN dùng 1235 + 2456 */
export function xepXoay(L, ql, tr7) {
  const o = {};
  L.forEach((p, k) => {
    const dau = L[0].truoc === 'T' ? 0 : L[0].truoc === 'S' ? 1 : 0, r = [];   // người đầu: hôm trước tối thì nay sáng
    for (let i = 0; i < 7; i++) {
      const sang = (dau + i + k) % 2 === 0;
      if (ql && i >= 5) { const t7 = ((tr7 || 0) + k) % 2 === 0; r.push((i === 5 ? t7 : !t7) ? '1235' : '2456'); } else r.push(sang ? S : T);
    }
    o[p.u] = r.map((c, i) => p.fix[i] != null ? p.fix[i] : p.off[i] ? '' : c);
  });
  return o;
}

export function xcRoutes(H) {
  const { session, body, kvGet, kvSet, staffNames, fail, notify } = H, clip = (s, n) => String(s == null ? '' : s).trim().slice(0, n);
  const all = async (env, q, ...a) => (await env.DB.prepare(q).bind(...a).all()).results || [];
  const cfg = async env => Object.assign({}, DEF, (await kvGet(env, 'xc_cfg')) || {});
  const nhom = d => { d = key(d); return d.indexOf('all in one') >= 0 ? 'ai' : d.indexOf('tiếp đón') >= 0 ? 'td' : /trưởng ca|quản lý siêu thị/.test(d) ? 'ql' : ''; };
  const days = w => [0, 1, 2, 3, 4, 5, 6].map(i => addDays_(w, i));
  const tuan = w => { const c = mondayOf(nowInfo_().date); w = String(w || '') || addDays_(c, 7); if (!/^\d{4}-\d{2}-\d{2}$/.test(w) || mondayOf(w) !== w) fail(400, 'Tuần không hợp lệ.'); if (w < c || w > addDays_(c, 28)) fail(400, 'Chỉ xếp được tuần này và 4 tuần tới.'); return w; };
  const cho2 = async (env, req) => session(env, req, 2);

  /** % doanh thu dự kiến / target của từng NV {tên: %}. 7 ngày đầu tháng số chưa ổn: lấy số cuối tháng trước (ck_luy) */
  async function phanTram(env) {
    const L = (await kvDash(env, 'meta/luyKeST')) || {}, m = await maMap(env, staffNames, kvGet), o = {}, t = nowInfo_().date;
    (await all(env, "SELECT path,d FROM dash_doc WHERE del=0 AND path>='nhanVien/' AND path<'nhanVien0'")).forEach(r => {
      let v = {}; try { v = JSON.parse(r.d) || {}; } catch { return; }
      const tg = +(v.targetDT != null ? v.targetDT : L.targetMoiNV), nv = m[r.path.slice(9)];
      if (nv && v.hien !== false && tg > 0 && v.dtDuKien != null) o[nv] = Math.floor(v.dtDuKien / tg * 100);
    });
    if (+t.slice(8) <= 7) {
      const dau = t.slice(0, 8) + '01';
      (await all(env, "SELECT ma,d FROM ck_luy WHERE ma<>'' AND day>=? AND day<? ORDER BY day", addDays_(dau, -10), dau).catch(() => [])).forEach(r => { try { const p = JSON.parse(r.d).p; if (m[r.ma] && p != null) o[m[r.ma]] = p; } catch { /* bỏ dòng hỏng */ } });
    }
    return o;
  }
  async function kvDash(env, p) { const r = await env.DB.prepare('SELECT d FROM dash_doc WHERE path=? AND del=0').bind(p).first(); try { return r ? JSON.parse(r.d) : null; } catch { return null; } }

  /** Người + dữ liệu để xếp tuần w */
  async function duLieu(env, w) {
    const cf = await cfg(env), D = days(w), names = await staffNames(env), maNv = await kvGet(env, 'ma_nv'), daNghi = new Set(((await kvGet(env, 'nv_nghi')) || []).map(x => x.ma)), cca = ((await kvGet(env, 'cca_cfg')) || {}).nguoi || {};
    const R = await all(env, 'SELECT day,user,name,dept,cas FROM llv_mwg WHERE day>=? AND day<=? ORDER BY day', addDays_(w, -28), D[6]);
    const cu = R.filter(r => r.day < w), last = R.length ? R[R.length - 1].day : '', moc = addDays_(w, -1), ppl = new Map(), H4 = {}, M = {};
    R.forEach(r => { const c = String(r.cas || '').replace(/\D/g, ''); (M[r.user] = M[r.user] || {})[r.day] = c; if (r.day === last && nhom(r.dept) && !daNghi.has(String(r.user))) ppl.set(r.user, { u: String(r.user), g: nhom(r.dept), ten: appNameOf(names, r.user, r.name, maNv) || r.name, app: !!appNameOf(names, r.user, r.name, maNv) }); });
    const P = [...ppl.values()], ai = new Set(P.filter(p => p.g === 'ai').map(p => p.u));
    cu.forEach(r => { if (ai.has(String(r.user)) && r.cas) (H4[r.day] = H4[r.day] || []).push([String(r.user), gioCa(String(r.cas).replace(/\D/g, ''))]); });
    const du = {}; Object.values(H4).forEach(L => { const tb = L.reduce((a, x) => a + x[1], 0) / L.length; L.forEach(([u, h]) => { du[u] = (du[u] || 0) + h - tb; }); });
    const busy = await all(env, 'SELECT name,day,st FROM llv_busy WHERE week=? AND day IS NOT NULL', w);
    P.forEach(p => {
      p.cung = p.g === 'ai' && cf.cung.indexOf(p.ten) >= 0; p.nam = (cca.kho || []).indexOf(p.ten) >= 0 ? 1 : (cca.tn || []).indexOf(p.ten) >= 0 ? 0 : null;
      p.off = D.map(d => p.app && busy.some(b => b.name === p.ten && b.day === d && b.st)); p.xin = D.map(d => p.app && busy.some(b => b.name === p.ten && b.day === d && !b.st)); p.du = du[p.u] || 0;
      const m = M[p.u] || {}; p.cuoiTr = m[moc] || ''; p.truoc = ls(p.cuoiTr); p.truoc2 = ls(m[addDays_(moc, -1)] || ''); p.gay = gay(p.cuoiTr); p.mwg = D.map(d => m[d] == null ? null : m[d]);
    });
    const tt = { ai: 0, td: 1, ql: 2 }; P.sort((a, b) => tt[a.g] - tt[b.g] || (b.cung - a.cung) || a.u.localeCompare(b.u));
    return { cf, D, P };
  }

  /** Những chỗ chưa đúng luật của 1 bảng */
  function kiem(X, g) {
    const { cf, D, P } = X, AI = P.filter(p => p.g === 'ai' && g[p.u]), coGT = AI.some(p => p.nam === 1) && AI.some(p => p.nam === 0), loi = [];
    const ng = D.map((d, i) => {
      const k = cuoi(i), cv = [1, 2, 3, 4, 5, 6].map(c => AI.filter(p => co(g[p.u][i], String(c))).length), cu = [1, 2, 3, 4, 5, 6].map(c => AI.filter(p => p.cung && co(g[p.u][i], String(c))).length);
      const q = cf.q[k], it = Math.min(...cv), nh = Math.max(...cv), o = { am: Math.min(cv[0], cv[1], cv[2]), pm: Math.min(cv[3], cv[4], cv[5]), cs: Math.min(cu[0], cu[1], cu[2]), ct: Math.min(cu[3], cu[4], cu[5]), q, m: cf.cungMin[k] }, L = [];
      const ca = f => cv.map((x, j) => f(x) ? j + 1 : 0).filter(Boolean).join(', ');
      if (it < q) L.push('Ca ' + ca(x => x < q) + ' thiếu người (ít nhất ' + it + '/' + q + ')'); if (nh > q) L.push('Ca ' + ca(x => x > q) + ' dư người (' + nh + '/' + q + ')');
      if (cf.cung.length && (o.cs < o.m || o.ct < o.m)) L.push((o.cs < o.m && o.ct < o.m ? 'Cả 2 buổi' : o.cs < o.m ? 'Buổi 123' : 'Buổi 456') + ' chỉ có ' + Math.min(o.cs, o.ct) + ' bạn cứng (cần ' + o.m + ')');
      if (coGT) { const c6 = AI.filter(p => co(g[p.u][i], '6')); if (!c6.some(p => p.nam === 1)) L.push('Ca 6 không có bạn nam làm bảng Kho'); if (!c6.some(p => p.nam === 0)) L.push('Ca 6 không có bạn nữ làm bảng Thu ngân');
        [['nữ', 0], ['nam', 1]].forEach(([t, v]) => { const a = AI.filter(p => p.nam === v && co(g[p.u][i], '2')).length, b = AI.filter(p => p.nam === v && co(g[p.u][i], '5')).length; if (Math.abs(a - b) > 1) L.push('Chia ' + t + ' chưa đều: buổi 123 có ' + a + ', buổi 456 có ' + b); }); }
      P.forEach(p => { if (g[p.u] && p.off[i] && g[p.u][i]) L.push(p.ten + ' đăng ký OFF nhưng đang có ca'); });
      L.forEach(t => loi.push({ i, t })); return o;
    });
    AI.forEach(p => g[p.u].forEach((c, i) => { if (dup(c) && dup(i ? g[p.u][i - 1] : p.cuoiTr)) loi.push({ i, t: p.ten + ' đúp 2 ngày liền (' + (i ? THU[i - 1] : 'CN tuần trước') + ', ' + THU[i] + ')' }); }));
    return { ng, loi: loi.sort((a, b) => a.i - b.i) };
  }

  async function xep(env, w, by, giu) {
    const X = await duLieu(env, w), cu = (await kvGet(env, 'xc:' + w)) || {}; if (cu.ok) fail(400, 'Lịch tuần này đã duyệt. Bấm Mở lại để sửa trước.');
    if (!X.P.some(p => p.g === 'ai')) fail(400, 'Chưa có danh sách nhân viên. Gửi lịch MWG lên app trước đã.');
    const tay = giu && cu.tay || {}; X.P.forEach(p => { p.fix = X.D.map((d, i) => (tay[p.u] || []).indexOf(i) >= 0 && cu.g && cu.g[p.u] ? cu.g[p.u][i] : null); });
    const n = (cu.n || 0) + 1, N = g => X.P.filter(p => p.g === g), ql = N('ql'), td = N('td');
    const khac = Object.assign({}, td.length ? xepXoay(td) : {}, ql.length ? xepXoay(ql, 1, ql[0].cuoiTr === '2456' ? 1 : 0) : {});
    let g, it = 1e9; for (let v = 0; v < 3 && it; v++) { const t = Object.assign(xepAI(N('ai'), X.cf, +w.replace(/-/g, '') + n * 7919 + v * 104729), khac), so = N('ai').map(p => t[p.u]).filter(r => r.filter(c => !c).length < 2).map(r => r.filter(dup).length), l = kiem(X, t).loi.length * 2 + (Math.max(...so) - Math.min(...so) > 1 ? 1 : 0); if (l < it) { it = l; g = t; } }   // còn chỗ sai luật, hoặc số ca đúp lệch nhau từ 2, thì xếp lại, tối đa 3 lần (giới hạn CPU)
    const o = { at: Date.now(), by, n, g, tay }; await kvSet(env, 'xc:' + w, o); return { X, o };
  }

  async function view(env, w) {
    const X = await duLieu(env, w), o = await kvGet(env, 'xc:' + w), cf = X.cf;
    const r = { week: w, days: X.D, today: nowInfo_().date, lock: nvLock(w), now: Date.now(), cf, dau: mondayOf(nowInfo_().date),
      ppl: X.P.map(p => ({ u: p.u, ten: p.ten, g: p.g, cung: p.cung, off: p.off, xin: p.xin })), mwg: X.P.some(p => p.mwg.some(x => x != null)) };
    if (!o) return r;
    const g = {}; X.P.forEach(p => { g[p.u] = o.g[p.u] || Array(7).fill(''); });
    r.g = g; r.tay = o.tay || {}; r.ok = o.ok || 0; r.by = o.ok ? o.okBy : o.by; r.at = o.at; Object.assign(r, kiem(X, g));
    r.gio = {}; X.P.forEach(p => { r.gio[p.u] = [g[p.u].reduce((a, c) => a + gioCa(c), 0), g[p.u].filter(c => c === F).length]; });
    if (o.ok) r.mc = await mc(env, w);
    r.lech = r.mwg ? X.P.reduce((a, p) => a + p.mwg.filter((x, i) => x != null && x !== g[p.u][i]).length, 0) : 0;
    return r;
  }
  const byOf = s => s.name || 'ADMIN';

  /* ---------- 4.63.0: "Cập nhật lên MWG": lệnh cho script Tampermonkey (src/mwgtu.js). kv xc_lenh {id, w, by, st cho|chay|xong|loi|huy, b, at, up, tab, loi, ghi, lui, days} · xc_tram {at, v} · xc_cu:<tuần> bảng trước khi sửa ---------- */
  const TAT = 3 * 60e3;   // quá 3 phút không hỏi = máy tính chưa mở trang phân ca (tab nền hỏi khoảng 1 phút/lần)
  const khoa = async (env, req) => { const k = req.headers.get('X-Lich-Key') || ''; if (!k || k !== (await kvGet(env, 'lich_key'))) fail(403, 'Mã không đúng. Cài lại nút từ app › Menu › Cài đặt › Lịch làm việc.'); };
  const ban = l => !!l && (l.st === 'cho' || l.st === 'chay');
  async function mc(env, w) {
    const l = await kvGet(env, 'xc_lenh'), t = await kvGet(env, 'xc_tram'), cu = await kvGet(env, 'xc_cu:' + w), nay = nowInfo_().date;
    return { mo: !!t && Date.now() - t.at < TAT, v: t ? t.v : '', con: days(w).some(d => d > nay), khac: ban(l) && l.w !== w ? l.w : '', cu: cu ? cu.at : 0, lenh: l && l.w === w ? { id: l.id, st: l.st, b: l.b, by: l.by, at: l.at, up: l.up, loi: l.loi, ghi: l.ghi, lui: !!l.lui } : null };
  }
  async function namNu(env) { const o = {}; (await duLieu(env, mondayOf(nowInfo_().date))).P.forEach(p => { if (p.g === 'ai' && p.nam != null) o[p.u] = p.nam; }); return o; }
  /** Đổi trạng thái chỉ khi lệnh chưa bị ai đổi (2 tab cùng nhận thì chỉ 1 tab được) */
  const doiLenh = async (env, cu, moi) => ((await env.DB.prepare("UPDATE kv SET v=? WHERE k='xc_lenh' AND v=?").bind(JSON.stringify(moi), JSON.stringify(cu)).run()).meta || {}).changes > 0;
  const baoKq = (env, l) => notify(env, { kind: 'lich', title: l.st === 'xong' ? (l.lui ? 'Đã trả lại lịch cũ trên MWG' : 'Đã xếp ca xong trên MWG') : 'Chưa xếp xong ca trên MWG', body: 'Tuần ' + ngan(l.w) + '. ' + (l.st === 'xong' ? 'Ca, Kho, Thu ngân đã lưu và lịch đã về app.' + (l.ghi ? ' ' + l.ghi : '') : l.loi), admin: true, staff: [], url: '/#xepca', replace: true });
  const ngan = w => w.slice(8) + '/' + w.slice(5, 7);

  return {
    'GET /api/xc': async (env, req, url) => { await cho2(env, req); return view(env, tuan(url.searchParams.get('week'))); },
    'POST /api/xc/xep': async (env, req) => { const s = await cho2(env, req), b = await body(req), w = tuan(b.week); await xep(env, w, byOf(s), !!b.giu); return view(env, w); },
    /** Sửa tay: ds = [{u, i, c}] (đổi ca 2 bạn = 2 ô) */
    'POST /api/xc/o': async (env, req) => {
      await cho2(env, req); const b = await body(req), w = tuan(b.week), o = await kvGet(env, 'xc:' + w); if (!o) fail(400, 'Chưa xếp ca tuần này.'); if (o.ok) fail(400, 'Lịch đã duyệt. Bấm Mở lại để sửa.');
      const L = (Array.isArray(b.ds) ? b.ds : []).slice(0, 4), P = (await duLieu(env, w)).P;
      L.forEach(x => { const u = String(x.u), i = +x.i, c = String(x.c == null ? '' : x.c); if (!P.some(p => p.u === u) || !(i >= 0 && i < 7) || i % 1 || !/^1?2?3?4?5?6?$/.test(c)) fail(400, 'Ca không hợp lệ.');
        o.g[u] = o.g[u] || Array(7).fill(''); o.g[u][i] = c; o.tay = o.tay || {}; o.tay[u] = [...new Set((o.tay[u] || []).concat(i))]; });
      await kvSet(env, 'xc:' + w, o); return view(env, w);
    },
    'POST /api/xc/duyet': async (env, req) => {
      const s = await cho2(env, req), b = await body(req), w = tuan(b.week), o = await kvGet(env, 'xc:' + w); if (!o) fail(400, 'Chưa xếp ca tuần này.');
      o.ok = b.on ? Date.now() : 0; o.okBy = byOf(s); const l = await kvGet(env, 'xc_lenh'); if (!b.on && l && l.w === w && l.st === 'chay') fail(400, 'Máy tính đang xếp tuần này lên MWG. Bấm Dừng trước.'); if (!b.on && l && l.w === w && l.st === 'cho') await doiLenh(env, l, Object.assign({}, l, { st: 'huy', up: Date.now() }));
      await kvSet(env, 'xc:' + w, o); return view(env, w);
    },
    /** Bấm "Cập nhật lên MWG" (lui = trả bảng trước khi sửa) */
    'POST /api/xc/day': async (env, req) => {
      const s = await cho2(env, req), b = await body(req), w = tuan(b.week), o = await kvGet(env, 'xc:' + w), l = await kvGet(env, 'xc_lenh'), nay = nowInfo_().date, D = days(w), ds = {};
      if (ban(l)) fail(400, 'Đang có lệnh tuần ' + ngan(l.w) + ' chưa xong. Chờ xong hoặc bấm Dừng.');
      if (b.lui) { const c = await kvGet(env, 'xc_cu:' + w); if (!c) fail(400, 'Không còn bảng cũ để trả lại.'); D.filter(d => d > nay).forEach(d => { ds[d] = {}; c.P.forEach(p => { if (p.ca[d]) ds[d][p.user] = p.ca[d].join(''); }); if (!Object.keys(ds[d]).length) delete ds[d]; }); }
      else { if (!o || !o.ok) fail(400, 'Duyệt lịch tuần này trước đã.'); D.forEach((d, i) => { if (d > nay) ds[d] = Object.fromEntries(Object.keys(o.g).map(u => [u, o.g[u][i] || ''])); }); }
      if (!Object.keys(ds).length) fail(400, 'Tuần này không còn ngày nào sau hôm nay để xếp.');
      await kvSet(env, 'xc_lenh', { id: crypto.randomUUID().slice(0, 12), w, by: byOf(s), st: 'cho', b: 0, at: Date.now(), up: Date.now(), lui: b.lui ? 1 : 0, days: ds }); return mc(env, w);
    },
    'POST /api/xc/dung': async (env, req) => { await cho2(env, req); const b = await body(req), l = await kvGet(env, 'xc_lenh'); if (ban(l)) await doiLenh(env, l, Object.assign({}, l, { st: 'huy', up: Date.now() })); return mc(env, tuan(b.week)); },
    'GET /api/xc/mc': async (env, req, url) => { await cho2(env, req); return mc(env, tuan(url.searchParams.get('week'))); },
    /** Script hỏi có lệnh không. Tab nào nhận trước thì tab đó làm; trang tải lại giữa chừng thì tab đó nhận lại */
    'GET /api/xc/cho': async (env, req, url) => {
      await khoa(env, req); const tab = clip(url.searchParams.get('t'), 20), v = clip(url.searchParams.get('v'), 8), t = await kvGet(env, 'xc_tram'), l = await kvGet(env, 'xc_lenh');
      if (!t || t.v !== v || Date.now() - t.at > 60e3) await kvSet(env, 'xc_tram', { at: Date.now(), v });
      if (!l || !tab || !(l.st === 'cho' || (l.st === 'chay' && l.tab === tab))) return {};
      const nay = nowInfo_().date, ds = Object.fromEntries(Object.entries(l.days).filter(([d]) => d > nay)); if (!Object.keys(ds).length) return {};
      if (!await doiLenh(env, l, Object.assign({}, l, { st: 'chay', tab, up: Date.now() }))) return {};
      return { lenh: { id: l.id, w: l.w, days: ds, nam: await namNu(env) } };
    },
    'POST /api/xc/bao': async (env, req) => {
      await khoa(env, req); const b = await body(req);
      for (let n = 0; n < 4; n++) {
        const l = await kvGet(env, 'xc_lenh'); if (!l || l.id !== b.id || l.tab !== b.tab || l.st !== 'chay') return { dung: 1 };
        const m = Object.assign({}, l, { up: Date.now(), b: Math.max(0, Math.min(4, +b.b || 0)) });
        if (b.st === 'xong' || b.st === 'loi') { m.st = b.st; m.ghi = clip(b.ghi, 300); m.loi = b.st === 'loi' ? clip(b.loi, 400) || 'Lỗi không rõ.' : ''; m.dbg = clip(b.dbg, 800); }
        if (!await doiLenh(env, l, m)) continue;
        // giữ bảng gốc: lần trước hỏng giữa chừng thì không ghi đè bằng bảng đang dở
        if (Array.isArray(b.cu) && !l.lui && !l.cu) { const c = await kvGet(env, 'xc_cu:' + l.w); if (!c || c.xong) await kvSet(env, 'xc_cu:' + l.w, { at: Date.now(), P: b.cu.slice(0, 80).map(p => ({ user: String(p.user).replace(/\D/g, ''), ca: Object.fromEntries(Object.entries(p.ca || {}).filter(([d, c]) => /^\d{4}-\d{2}-\d{2}$/.test(d) && Array.isArray(c)).map(([d, c]) => [d, c.map(Number).filter(x => x >= 1 && x <= 6)])) })) }); }
        if (m.st === 'xong') { const c = await kvGet(env, 'xc_cu:' + l.w); if (c) await kvSet(env, 'xc_cu:' + l.w, Object.assign(c, { xong: 1 })); }
        if (m.st !== 'chay') await baoKq(env, m);
        return { ok: 1 };
      }
      return { ok: 1 };
    },
    'POST /api/xc/cf': async (env, req) => {
      await cho2(env, req); const b = await body(req), cf = await cfg(env), so = (v, a, z, cu) => { v = Math.round(+v); return v >= a && v <= z ? v : cu; };
      ['q', 'cungMin'].forEach(k => { if (Array.isArray(b[k])) cf[k] = [0, 1].map(i => so(b[k][i], k === 'q' ? 1 : 0, 30, cf[k][i])); });
      if (b.off != null) cf.off = so(b.off, 0, 10, cf.off); if (b.moc != null) cf.moc = so(b.moc, 0, 300, cf.moc); if (Array.isArray(b.cung)) cf.cung = b.cung.map(String).slice(0, 40);
      await kvSet(env, 'xc_cfg', cf); return view(env, tuan(b.week));
    },
    /** Nút "Điền lịch từ app 58250" trên trang phân ca MWG (mã X-Lich-Key): ?d=ngày,ngày… → ca của từng mã NV, chỉ tuần đã duyệt */
    'GET /api/xc/mwg': async (env, req, url) => {
      await khoa(env, req);
      const t = nowInfo_().date, D = [...new Set((url.searchParams.get('d') || '').split(','))].filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= t).sort().slice(0, 31), W = {}, o = { days: {}, chua: [], today: t, nam: await namNu(env) };   // tổ Kho = nam, Thu ngân = nữ (Cài đặt Cuối ca)
      for (const d of D) {
        const w = mondayOf(d), x = w in W ? W[w] : W[w] = await kvGet(env, 'xc:' + w);
        if (!x || !x.ok) { if (o.chua.indexOf(w) < 0) o.chua.push(w); continue; }
        const i = days(w).indexOf(d); o.days[d] = Object.fromEntries(Object.keys(x.g).map(u => [u, x.g[u][i] || '']));
      }
      return o;
    },
    _pt: phanTram, _cfg: cfg,
    /** Cron 5 phút: lệnh chờ quá 24 giờ hoặc máy tính ngừng giữa chừng quá 6 phút thì đóng và báo */
    _cron: async env => {
      const l = await kvGet(env, 'xc_lenh'); if (!ban(l)) return; const im = Date.now() - l.up;
      if (l.st === 'cho' ? im < 24 * 3600e3 : im < 6 * 60e3) return;
      const m = Object.assign({}, l, { st: 'loi', up: Date.now(), loi: l.st === 'cho' ? 'Đã chờ 24 giờ mà không có máy tính nào mở trang phân ca.' : 'Máy tính ngừng giữa chừng ở bước ' + (l.b || 1) + '. Mở lại trang phân ca rồi bấm Cập nhật lên MWG lần nữa, máy làm tiếp phần còn lại.' });
      if (await doiLenh(env, l, m)) await baoKq(env, m);
    },
    /** Khoá đăng ký OFF xong (08:00 thứ 6): tự xếp nháp, trả câu tóm tắt cho tin báo */
    _tuXep: async (env, w) => {
      const cu = await kvGet(env, 'xc:' + w); if (cu && cu.ok) return 'Lịch tuần này bạn đã duyệt.';
      const { X, o } = await xep(env, w, 'Tự xếp', true), L = kiem(X, o.g).loi;
      return 'Đã xếp ca nháp' + (L.length ? ', còn ' + L.length + ' chỗ cần xem' : ', đủ người mọi ca') + '. Bấm để xem và duyệt.';
    }
  };
}
