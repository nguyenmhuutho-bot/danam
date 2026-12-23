// Quỹ ST (23/12, app 4.30.0): thu, chi, tạm ứng của siêu thị; thủ quỹ xác nhận từng lần tiền vào / ra. Khác "Kiểm quỹ" (tiền NV giữ, cvql.js).
// Bảng D1 (migration 0017): qst_gd (khoản + trạng thái), qst_so (sổ quỹ, chỉ thêm dòng), qst_chot (chốt tháng). Cài đặt: kv qst_cfg.
// Người: tên tài khoản app, ADMIN = 'ADMIN'. QL = cấp 2. Thủ quỹ = cfg.tq (chưa chọn thì QL làm thay).
import { Ctx, nowInfo_ } from './gas/core.js';
import * as google from './google.js';

const DEF = {
  tq: '', nguong: 500000, thue: 10, hanNgay: 21, ungNgay: 2, stk: '',
  mt: ['Thưởng thi đua', 'Khoán công việc', 'Nộp quỹ tháng', 'Thu khác'],
  mc: ['Văn phòng phẩm', 'Book xe lấy hàng', 'Chi bán hàng', 'Đồ cúng', 'Trang trí', 'Event, in ấn', 'Mua hàng phục vụ công việc', 'Chi khác']
};
const OPEN = "('cho','duyet','chi','ung','hd','no','nop')";
const NEED = { cho: 'Duyệt chi', duyet: 'Chi tiền', chi: 'Xác nhận đã nhận tiền', ung: 'Nộp hoá đơn tạm ứng', hd: 'Quyết toán tạm ứng', no: 'Nộp quỹ', nop: 'Xác nhận đã thu' };
const DAY = 864e5, HT = { tm: 'tiền mặt', ck: 'chuyển khoản' };
const now = () => Date.now();
const clean = (s, n) => String(s == null ? '' : s).normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, n || 120);
const vn = ms => new Date(ms + 7 * 3600e3).toISOString();
const gioY = ms => vn(ms).slice(11, 16) + ' ' + vn(ms).slice(8, 10) + '/' + vn(ms).slice(5, 7) + '/' + vn(ms).slice(0, 4);
const short = n => String(n || '').replace(/\s*\(.*\)$/, '');
export const tienT = v => { v = Math.round(+v || 0); return (v < 0 ? '−' : '') + String(Math.abs(v)).replace(/\B(?=(\d{3})+$)/g, '.') + 'đ'; };
const isDay = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '') && !isNaN(Date.parse(d + 'T00:00:00Z')) && new Date(d + 'T00:00:00Z').toISOString().slice(0, 10) === d;
const isKy = m => /^20\d{2}-(0[1-9]|1[0-2])$/.test(m || '');
const kyT = k => k ? 'T' + (+k.slice(5)) + '/' + k.slice(0, 4) : '';
export const addKy = (k, n) => { const x = +k.slice(0, 4) * 12 + +k.slice(5) - 1 + n; return Math.floor(x / 12) + '-' + String(x % 12 + 1).padStart(2, '0'); };
/** "Nộp trước ngày 21": hôm nay còn trước ngày đó thì tháng này, không thì tháng sau → 'YYYY-MM-21' */
export const hanMac = (today, ngay) => { const k = today.slice(0, 7), d = String(ngay).padStart(2, '0'); return +today.slice(8) < +ngay ? k + '-' + d : addKy(k, 1) + '-' + d; };
/** han lưu = hết ngày liền trước "trước ngày X" */
const hanMs = d => Date.parse(d + 'T00:00:00+07:00') - 1000;
const truoc = han => { const d = vn(han + 1000); return d.slice(8, 10) + '/' + d.slice(5, 7); };
const ids = (a, n) => [].concat(a || []).map(String).filter((x, i, l) => /^[\w-]{10,80}$/.test(x) && l.indexOf(x) === i).slice(0, n || 8);
const js = s => { try { const a = JSON.parse(s || '[]'); return Array.isArray(a) ? a : []; } catch { return []; } };

/** Chia đều người nhận thưởng: ai nhận ít tiền nhất trong 12 tháng đứng trước; bằng nhau thì ít lần hơn, rồi lâu chưa nhận hơn.
 *  rows = [{nv, ky, goc}] (đã bỏ khoản huỷ) → [{n, lan, tong, cuoi}] */
export function chiaThuong(names, rows, ky) {
  const from = addKy(ky, -11), o = {};
  names.forEach(n => o[n] = { n, lan: 0, tong: 0, cuoi: '', k: {} });
  rows.forEach(r => { const x = o[r.nv]; if (!x) return; if (r.ky > x.cuoi) x.cuoi = r.ky; if (r.ky < from) return; x.tong += r.goc; if (!x.k[r.ky]) { x.k[r.ky] = 1; x.lan++; } });
  return Object.values(o).map(({ k, ...x }) => x).sort((a, b) => a.tong - b.tong || a.lan - b.lan || (a.cuoi < b.cuoi ? -1 : a.cuoi > b.cuoi ? 1 : a.n.localeCompare(b.n, 'vi')));
}

export function qstRoutes(H) {
  const { session, body, kvGet, kvSet, notify, staffNames, fail, ADMIN_SHOW } = H;
  const all = async (env, sql, ...a) => (await env.DB.prepare(sql).bind(...a).all()).results || [];
  const one = (env, sql, ...a) => env.DB.prepare(sql).bind(...a).first();
  const who = s => s.role === 'admin' ? 'ADMIN' : s.name;
  const ten = n => n === 'ADMIN' ? ADMIN_SHOW : n;
  const cfgOf = async env => Object.assign({}, DEF, (await kvGet(env, 'qst_cfg')) || {});
  const duOf = async env => ((await one(env, 'SELECT SUM(tien) s FROM qst_so')) || {}).s || 0;
  const vnd = (v, lb) => { v = Math.round(Number(v)); if (!(v >= 1 && v <= 1e9)) fail(400, (lb || 'Số tiền') + ' chưa đúng.'); return v; };
  const newId = p => p + now().toString(36).toUpperCase() + crypto.randomUUID().slice(0, 4).toUpperCase();
  /** Ảnh gửi kèm phải là ảnh chính người này đã tải lên qua app */
  async function anhOk(env, P, a) {
    const l = ids(a); if (!l.length) return l;
    const c = await one(env, 'SELECT COUNT(*) n FROM qst_anh WHERE by_=? AND id IN (' + l.map(() => '?').join(',') + ')', P.me, ...l);
    if (c.n !== l.length) fail(400, 'Ảnh chưa tải xong, chọn lại ảnh.'); return l;
  }
  const logL = (g, s, me) => (g.ls ? g.ls + '\n' : '') + gioY(now()) + ' ' + ten(me) + ' ' + s;

  async function qls(env) {
    const l = (await all(env, 'SELECT name FROM acct WHERE role>=2')).map(x => x.name).concat(((await kvGet(env, 'tk_ql')) || []).map(x => String(x.n)));
    return ['ADMIN'].concat(l.filter((x, i, a) => a.indexOf(x) === i));
  }
  /** Mọi người chọn được: [{n, ten, pg, ql}] */
  async function people(env) {
    const pg = (await kvGet(env, 'pg_cfg')) || {}, q = await qls(env);
    return ['ADMIN'].concat(await staffNames(env)).map(n => ({ n, ten: ten(n), pg: !!pg[n], ql: q.indexOf(n) >= 0 }));
  }
  /** Người trong danh sách xoay vòng nhận thưởng: NV siêu thị, không PG; bỏ cfg.bo (chưa cài thì bỏ quản lý) */
  const nhanOf = (ps, cfg) => ps.filter(p => !p.pg && (Array.isArray(cfg.bo) ? cfg.bo.indexOf(p.n) < 0 : !p.ql)).map(p => p.n);
  async function ctx(env, req, need) {
    const s = await session(env, req), cfg = await cfgOf(env), me = who(s), P = { s, cfg, me, ql: s.level >= 2, tq: cfg.tq && me === cfg.tq };
    P.xem = P.ql || P.tq;   // xem hết mọi khoản
    if (need === 'xem' && !P.xem) fail(403, 'Chỉ thủ quỹ và quản lý dùng được mục này.');
    if (need === 'ql' && !P.ql) fail(403, 'Chỉ quản lý dùng được mục này.');
    return P;
  }

  /* ---------- quyền trên từng khoản ---------- */
  /** Người cầm tiền xác nhận: thủ quỹ; khoản của chính thủ quỹ thì quản lý khác xác nhận; chưa chọn thủ quỹ thì quản lý */
  const canCash = (P, g) => {
    const tq = P.cfg.tq;
    if (tq && tq !== 'ADMIN' && g.nv === tq) return P.ql && P.me !== tq;
    return tq ? P.me === tq : P.ql && (P.me !== g.nv || P.me === 'ADMIN');
  };
  const canDuyet = (P, g) => P.ql && (P.me !== g.nv || P.me === 'ADMIN');
  /** Việc người này làm được trên khoản g; [việc cần làm trước, …]. need = đang chờ chính người này */
  function acts(P, g) {
    const own = P.me === g.nv, cash = canCash(P, g), mk = own || P.me === g.by_, a = [];
    let need = false;
    const N = (...x) => { need = true; a.push(...x); };
    if (g.st === 'cho') { if (canDuyet(P, g)) N('duyet', 'tuchoi'); if (mk || P.xem) a.push('huy'); }
    else if (g.st === 'duyet') { if (cash) N('chi'); if (mk || P.xem) a.push('huy'); }
    else if (g.st === 'chi') { if (own) N('nhan', 'chuanhan'); if (own && g.kieu === 'ung') a.push('hd'); if (cash) a.push('hoantac'); }
    else if (g.st === 'ung') { if (own) N('hd'); if (cash) a.push('hoantac'); }
    else if (g.st === 'hd') { if (cash) N('qt', 'trahd'); }
    else if (g.st === 'no') { if (own) N('nop'); if (cash) a.push('thunhan'); if (P.xem) a.push('sua', 'nhac', 'huy'); }
    else if (g.st === 'nop') { if (cash) N('thunhan', 'chuathu'); if (P.xem) a.push('huy'); }
    else if (g.st === 'xong') { if (P.ql) a.push('huyx'); }
    return { a, need };
  }
  function view(P, g, full) {
    const x = acts(P, g);
    return Object.assign({ id: g.id, loai: g.loai, kieu: g.kieu, muc: g.muc, nd: g.nd, nv: g.nv, ten: ten(g.nv), ky: g.ky, goc: g.goc, thue: g.thue, tien: g.tien, thuc: g.thuc, st: g.st, han: g.han, ht: g.ht, tao: g.tao, sua: g.sua, can: x.a, need: x.need, viec: x.need ? NEED[g.st] : '', tre: treOf(P.cfg, g) },
      full ? { anh: js(g.anh), bill: js(g.bill), by: ten(g.by_), ls: g.ls.split('\n').filter(Boolean) } : { nanh: js(g.anh).length });
  }
  const treOf = (cfg, g) => g.st === 'no' ? g.han > 0 && now() > g.han : g.st === 'ung' ? now() > g.sua + cfg.ungNgay * DAY : false;
  const opens = env => all(env, 'SELECT * FROM qst_gd WHERE st IN ' + OPEN + ' ORDER BY tao DESC');

  /* ---------- thông báo ---------- */
  /** Gửi cho từng nhóm tên (bỏ người vừa bấm) */
  async function bao(env, names, title, bodyT, id, me) {
    const l = [].concat(names).filter((x, i, a) => x && x !== me && a.indexOf(x) === i); if (!l.length) return;
    const st = l.filter(x => x !== 'ADMIN');
    try { await notify(env, { kind: 'qst', title, body: bodyT, url: '/#qst' + (id ? '=' + id : ''), admin: l.indexOf('ADMIN') >= 0, staff: st, force: true }); } catch (e) { console.warn('qst notify', e && e.message); }
  }
  /** Ai phải xác nhận tiền của khoản này */
  const cashWho = async (env, cfg, g) => cfg.tq && !(g.nv === cfg.tq && cfg.tq !== 'ADMIN') ? [cfg.tq] : (await qls(env)).filter(n => n !== g.nv || n === 'ADMIN');
  const tomT = g => g.muc + (g.nd ? ': ' + g.nd : '');

  /* ---------- ghi sổ ---------- */
  /** Đổi trạng thái + ghi sổ trong 1 lần (D1 batch = giao dịch). Người khác vừa bấm trước → báo tải lại, không ghi trùng. */
  async function move(env, P, g, st, set, so, lg) {
    const D = env.DB, at = Math.max(now(), g.sua + 1), q = [], S = Object.assign({ st, sua: at, ls: logL(g, lg, P.me) }, set || {}), c = Object.keys(S);
    if (so) q.push(D.prepare('INSERT INTO qst_so(gd,ngay,t,muc,nd,nv,tien,ht,at,by_) SELECT id,?,loai,muc,?,nv,?,?,?,? FROM qst_gd WHERE id=? AND st=? AND sua=?')
      .bind(vn(at).slice(0, 10), so.nd, so.tien, so.ht || '', at, P.me, g.id, g.st, g.sua));
    q.push(D.prepare('UPDATE qst_gd SET ' + c.map(k => k + '=?').join(',') + ' WHERE id=? AND st=? AND sua=?').bind(...c.map(k => S[k]), g.id, g.st, g.sua));
    const r = await D.batch(q);
    if (!r[r.length - 1].meta.changes) fail(409, 'Khoản này vừa được người khác xử lý, tải lại nhé.');
  }
  const soOf = async (env, id) => ((await one(env, 'SELECT SUM(tien) s FROM qst_so WHERE gd=?', id)) || {}).s || 0;
  const ins = (env, g) => env.DB.prepare('INSERT INTO qst_gd(id,loai,kieu,muc,nd,nv,ky,goc,thue,tien,st,han,ht,anh,bill,tao,by_,sua,ls) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
    .bind(g.id, g.loai, g.kieu, g.muc, g.nd || '', g.nv || '', g.ky || '', g.goc || 0, g.thue || 0, g.tien, g.st, g.han || 0, g.ht || '', JSON.stringify(g.anh || []), '[]', g.tao, g.by_, g.tao, g.ls);
  async function gdOf(env, id) { const g = await one(env, 'SELECT * FROM qst_gd WHERE id=?', String(id || '')); if (!g) fail(404, 'Không thấy khoản này.'); return g; }

  /* ---------- số nhỏ cho trang Hôm nay ---------- */
  async function need(env, s) {
    const cfg = await cfgOf(env), P = { s, cfg, me: who(s), ql: s.level >= 2 }; P.tq = cfg.tq && P.me === cfg.tq; P.xem = P.ql || P.tq;
    return (await opens(env)).map(g => view(P, g)).filter(x => x.need);
  }
  async function mini(env, s) {
    const l = await need(env, s); if (!l.length) return null;
    const ung = l.some(x => x.st === 'ung') ? (await cfgOf(env)).ungNgay * DAY : 0, cfgUng = () => ung, c = {}; l.forEach(x => c[x.viec] = (c[x.viec] || 0) + 1);
    return { n: l.length, tre: l.filter(x => x.tre).length, sub: Object.keys(c).map(k => k + (c[k] > 1 ? ' (' + c[k] + ')' : '')).join(' · '), g: l.length === 1 ? { id: l[0].id, viec: l[0].viec, tien: l[0].tien, muc: l[0].muc, han: l[0].han } : null, ds: s.level >= 2 ? undefined : l.slice(0, 6).map(x => ({ id: x.id, viec: x.viec, tien: x.tien, muc: x.muc, st: x.st, han: x.st === 'no' ? x.han : x.st === 'ung' ? x.sua + cfgUng(x) : 0, tre: x.tre })) };
  }
  /** Trễ nộp quỹ / trễ nộp hoá đơn → "Việc sai" của trang Hôm nay */
  async function qua(env) { const cfg = await cfgOf(env); return (await opens(env)).filter(g => treOf(cfg, g)).map(g => ({ nv: ten(g.nv), st: g.st, tien: g.tien })); }

  /* ---------- cron: 09:00 mỗi ngày gom 1 tin / người ---------- */
  async function cron(env) {
    const t = nowInfo_(); if (t.min < 540 || t.min >= 1290 || (await kvGet(env, 'qst_ngay')) === t.date) return;
    await kvSet(env, 'qst_ngay', t.date);
    const cfg = await cfgOf(env), L = await opens(env), M = {}, Q = await qls(env), add = (n, x) => (M[n] = M[n] || []).push(x);
    for (const g of L) {
      const cu = now() - g.sua > 12 * 3600e3, con = Math.ceil((g.han - now()) / DAY);
      if (g.st === 'no' && g.nv && (treOf(cfg, g) || con <= 3)) add(g.nv, { t: (treOf(cfg, g) ? 'Trễ nộp quỹ ' : 'Sắp tới hạn nộp quỹ ') + tienT(g.tien), b: tomT(g) + ', nộp trước ' + truoc(g.han), id: g.id });
      else if (g.st === 'ung' && treOf(cfg, g)) add(g.nv, { t: 'Chưa nộp hoá đơn tạm ứng ' + tienT(g.tien), b: tomT(g), id: g.id });
      else if (g.st === 'chi' && cu) add(g.nv, { t: 'Xác nhận đã nhận ' + tienT(g.tien), b: tomT(g), id: g.id });
      else if (g.st === 'cho' && cu) Q.filter(n => n !== g.nv || n === 'ADMIN').forEach(n => add(n, { t: 'Chờ duyệt chi ' + tienT(g.tien), b: short(ten(g.nv)) + ' · ' + tomT(g), id: g.id }));
      else if ((g.st === 'duyet' || g.st === 'hd' || g.st === 'nop') && cu) (await cashWho(env, cfg, g)).forEach(n => add(n, { t: NEED[g.st] + ' ' + tienT(g.tien), b: short(ten(g.nv)) + ' · ' + tomT(g), id: g.id }));
      if (g.st === 'no' && g.han && now() > g.han && now() - g.han < DAY) Q.concat(cfg.tq || []).filter((x, i, a) => a.indexOf(x) === i && x !== g.nv).forEach(n => add(n, { t: short(ten(g.nv)) + ' trễ nộp quỹ ' + tienT(g.tien), b: tomT(g), id: g.id }));
    }
    if (+t.date.slice(8) <= 5) { const k = await chuaChot(env, t.date.slice(0, 7)); if (k) (cfg.tq ? [cfg.tq] : Q).forEach(n => add(n, { t: 'Chốt quỹ ST tháng ' + (+k.slice(5)), b: 'Đếm tiền thật rồi nhập vào app để so với sổ', id: '' })); }
    for (const n of Object.keys(M)) { const l = M[n]; await bao(env, n, l.length === 1 ? l[0].t : 'Quỹ ST: ' + l.length + ' việc chờ bạn', l.length === 1 ? l[0].b : l.slice(0, 5).map(x => x.t).join('\n'), l.length === 1 ? l[0].id : ''); }
  }
  /** Tháng cũ nhất đã qua, có tiền ra vào mà chưa chốt (tháng trước lần chốt gần nhất thì bỏ qua) */
  async function chuaChot(env, ky) {
    const last = ((await one(env, 'SELECT MAX(thang) m FROM qst_chot')) || {}).m || '';
    return ((await one(env, 'SELECT MIN(substr(ngay,1,7)) m FROM qst_so WHERE ngay>=? AND ngay<?', last ? addKy(last, 1) + '-01' : '', ky + '-01')) || {}).m || '';
  }

  async function report(env, m) {
    const a = m + '-01', b = addKy(m, 1) + '-01', p = addKy(m, -1);
    const R = await all(env, 'SELECT substr(ngay,1,7) k, t, muc, SUM(tien) s FROM qst_so WHERE ngay>=? AND ngay<? GROUP BY 1,2,3', p + '-01', b);
    const dau = ((await one(env, 'SELECT SUM(tien) s FROM qst_so WHERE ngay<?', a)) || {}).s || 0;
    const mk = k => { const l = R.filter(r => r.k === k), g = (t, d) => l.filter(r => r.t === t && r.s).map(r => ({ muc: r.muc, tien: d * r.s })).sort((x, y) => y.tien - x.tien), sum = x => x.reduce((c, r) => c + r.tien, 0), T = g('thu', 1), C = g('chi', -1), DC = g('dc', 1); return { m: k, thu: sum(T), chi: sum(C), dc: sum(DC), T, C, DC }; };
    const x = mk(m), y = mk(p);
    return Object.assign(x, { dau, cuoi: dau + x.thu - x.chi + x.dc, tr: { thu: y.thu, chi: y.chi, C: y.C, T: y.T }, chot: await one(env, 'SELECT * FROM qst_chot WHERE thang=?', m) });
  }

  return {
    _cron: cron, _mini: mini, _need: need, _qua: qua,

    'GET /api/qst': async (env, req, url) => {
      const P = await ctx(env, req), t = nowInfo_(), ky = t.date.slice(0, 7), m = isKy(url.searchParams.get('m')) ? url.searchParams.get('m') : ky, c = P.cfg;
      const L = (await opens(env)).filter(g => P.xem || g.nv === P.me || g.by_ === P.me);
      const out = {
        now: now(), today: t.date, ky, me: P.me, ten: ten(P.me), ql: P.ql, xem: !!P.xem, tq: c.tq, tqTen: c.tq ? ten(c.tq) : '', laTq: !!P.tq,
        cfg: { mt: c.mt, mc: c.mc, nguong: c.nguong, thue: c.thue, hanNgay: c.hanNgay, ungNgay: c.ungNgay, stk: c.stk },
        du: await duOf(env), bc: await report(env, m), mo: L.map(g => view(P, g)), han: hanMac(t.date, c.hanNgay),
        cua: (await all(env, "SELECT * FROM qst_gd WHERE nv=? AND st IN ('xong','tc','huy') ORDER BY tao DESC LIMIT 15", P.me)).map(g => view(P, g))
      };
      if (P.xem) {
        out.so = (await all(env, 'SELECT id,gd,ngay,t,muc,nd,nv,tien,ht,by_ FROM qst_so WHERE ngay>=? AND ngay<? ORDER BY id DESC LIMIT 400', m + '-01', addKy(m, 1) + '-01')).map(x => Object.assign(x, { ten: ten(x.nv), by_: ten(x.by_) }));
        out.moi = !(await one(env, 'SELECT id FROM qst_so LIMIT 1')); out.chua = await chuaChot(env, ky); out.nguoi = await people(env); out.bo = out.nguoi.filter(p => !p.pg).map(p => p.n).filter(n => nhanOf(out.nguoi, c).indexOf(n) < 0);
      }
      return out;
    },
    'GET /api/qst/gd': async (env, req, url) => {
      const P = await ctx(env, req), g = await gdOf(env, url.searchParams.get('id'));
      if (!P.xem && g.nv !== P.me && g.by_ !== P.me) fail(403, 'Khoản này không phải của bạn.');
      return Object.assign(view(P, g, true), { du: P.xem ? await duOf(env) : null, stk: P.cfg.stk, tqTen: P.cfg.tq ? ten(P.cfg.tq) : 'quản lý' });
    },
    /** Gợi ý người nhận thưởng để chia đều + lịch sử từng lần nhận */
    'GET /api/qst/goiy': async (env, req) => {
      const P = await ctx(env, req, 'xem'), ky = nowInfo_().date.slice(0, 7), ps = await people(env);
      const R = await all(env, "SELECT id,nv,ky,muc,goc,st FROM qst_gd WHERE kieu='thuong' AND st NOT IN ('huy','tc') AND ky>=? ORDER BY ky DESC, tao DESC", addKy(ky, -23));
      const vong = nhanOf(ps, P.cfg), khac = ps.filter(p => !p.pg && vong.indexOf(p.n) < 0).map(p => p.n), f = l => chiaThuong(l, R, ky).map(x => Object.assign(x, { ten: ten(x.n) }));
      return { vong: f(vong), khac: f(khac), ls: R.map(r => Object.assign(r, { ten: ten(r.nv) })), tu: addKy(ky, -11) };
    },
    /** Ảnh hoá đơn / bill: thư mục Drive "Quỹ ST / 2026-12" (không nằm trong thư mục ngày, không chia sẻ công khai) → {id} */
    'POST /api/qst/up': async (env, req) => {
      const s = await session(env, req), b = await body(req), m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(String(b.img || '')); if (!m) fail(400, 'File không phải ảnh hợp lệ.');
      const bin = atob(m[2]); if (bin.length > 8 * 1024 * 1024) fail(400, 'Ảnh quá lớn.');
      const bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const G = new Ctx(env), t = nowInfo_(), k = t.date.slice(0, 7); let f = await kvGet(env, 'qst_fd');
      if (!f || f.k !== k) { f = { k, id: await google.findOrCreateFolder(G, await google.findOrCreateFolder(G, await google.rootFolder(G), 'Quỹ ST'), k) }; await kvSet(env, 'qst_fd', f); }
      const id = await google.upload(G, f.id, 'quy_' + t.stamp + '_' + crypto.randomUUID().slice(0, 6) + '.' + m[1].split('/')[1].replace('jpeg', 'jpg'), m[1], bytes, false);
      await env.DB.prepare('INSERT INTO qst_anh(id,by_,at) VALUES(?,?,?)').bind(id, who(s), now()).run();
      return { id };
    },
    /** Xem ảnh (hoá đơn, bill không chia sẻ công khai trên Drive): ?gd=<khoản>&id=<ảnh> */
    'GET /api/qst/anh': async (env, req, url) => {
      const P = await ctx(env, req), g = await gdOf(env, url.searchParams.get('gd')), id = url.searchParams.get('id');
      if (!P.xem && g.nv !== P.me && g.by_ !== P.me || js(g.anh).concat(js(g.bill)).indexOf(id) < 0) fail(403, 'Bạn không xem được ảnh này.');
      const r = await google.gfetch(new Ctx(env), 'https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(id) + '?alt=media');
      return new Response(r.body, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'private, max-age=86400', 'x-content-type-options': 'nosniff' } });
    },

    /** NV nhập khoản chi: {kieu:'hoan'|'ung', muc, nd, tien, anh:[id], nv?} (nv khác mình: chỉ thủ quỹ / QL nhập giúp) */
    'POST /api/qst/chi': async (env, req) => {
      const P = await ctx(env, req), b = await body(req), kieu = b.kieu === 'ung' ? 'ung' : 'hoan', muc = clean(b.muc, 60), nd = clean(b.nd, 200), tien = vnd(b.tien), anh = await anhOk(env, P, b.anh);
      if (P.cfg.mc.indexOf(muc) < 0) fail(400, 'Chưa chọn mục chi.');
      if (nd.length < 3) fail(400, 'Ghi rõ chi cho việc gì.');
      if (kieu === 'hoan' && !anh.length) fail(400, 'Phải có ảnh hoá đơn hoặc ảnh món đã mua.');
      const nv = b.nv && P.xem ? String(b.nv) : P.me;
      if (nv !== P.me && !(await people(env)).some(p => p.n === nv)) fail(400, 'Không có người này.');
      const cuaTq = P.cfg.tq && P.cfg.tq !== 'ADMIN' && nv === P.cfg.tq, phai = tien >= P.cfg.nguong || cuaTq, tu = phai && !cuaTq && canDuyet(P, { nv });
      const g = { id: newId('C'), loai: 'chi', kieu, muc, nd, nv, tien, anh, st: phai && !tu ? 'cho' : 'duyet', tao: now(), by_: P.me, sua: 0, ls: '' };
      g.ls = logL(g, (kieu === 'ung' ? 'xin tạm ứng ' : 'nhập khoản chi ') + tienT(tien) + (nv !== P.me ? ' cho ' + ten(nv) : '') + (tu ? ' (quản lý nhập, không cần duyệt)' : ''), P.me);
      await ins(env, g).run();
      const t2 = short(ten(nv)) + ' · ' + tomT(g);
      if (g.st === 'cho') await bao(env, (await qls(env)).filter(n => n !== nv), 'Duyệt ' + (kieu === 'ung' ? 'tạm ứng ' : 'chi ') + tienT(tien), t2, g.id, P.me);
      else await bao(env, await cashWho(env, P.cfg, g), (kieu === 'ung' ? 'Tạm ứng ' : 'Chi quỹ ') + tienT(tien), t2, g.id, P.me);
      return { id: g.id, st: g.st };
    },
    /** Khoản thu. thuong: rows [{nv, goc, thue}] công ty chuyển về NV, trừ thuế rồi NV nộp quỹ · gop: names + tien mỗi người · thang: tiền vào quỹ luôn */
    'POST /api/qst/thu': async (env, req) => {
      const P = await ctx(env, req, 'xem'), b = await body(req), muc = clean(b.muc, 60), nd = clean(b.nd, 200), at = now(), t = nowInfo_();
      if (P.cfg.mt.indexOf(muc) < 0) fail(400, 'Chưa chọn mục thu.');
      if (b.kieu === 'thang') {
        const tien = vnd(b.tien), ht = b.ht === 'ck' ? 'ck' : 'tm', g = { id: newId('T'), loai: 'thu', kieu: 'thang', muc, nd, nv: '', tien, ht, anh: await anhOk(env, P, b.anh), tao: at, by_: P.me, sua: 0, ls: '', st: 'nop' };
        if (!nd) fail(400, 'Ghi rõ khoản thu từ đâu.');
        g.ls = logL(g, 'nhập khoản thu ' + tienT(tien), P.me); g.sua = at;
        await ins(env, g).run();
        if (canCash(P, g)) { await move(env, P, g, 'xong', {}, { nd: nd, tien, ht }, 'xác nhận đã thu (' + HT[ht] + ')'); return { n: 1, st: 'xong' }; }
        await bao(env, await cashWho(env, P.cfg, g), 'Xác nhận thu ' + tienT(tien), tomT(g), g.id, P.me);
        return { n: 1, st: 'nop' };
      }
      const thuong = b.kieu === 'thuong', ky = isKy(b.ky) ? b.ky : t.date.slice(0, 7), han = b.han ? (isDay(b.han) ? hanMs(b.han) : fail(400, 'Hạn nộp chưa đúng.')) : hanMs(hanMac(t.date, P.cfg.hanNgay));
      if (han < at) fail(400, 'Hạn nộp đã qua, chọn lại.');
      const ps = await people(env), rows = (thuong ? [].concat(b.rows || []) : [].concat(b.names || []).map(nv => ({ nv, goc: b.tien, thue: 0 }))).slice(0, 60), L = [];
      if (!rows.length) fail(400, thuong ? 'Chưa chọn nhân viên nhận thưởng.' : 'Chưa chọn người nộp.');
      rows.forEach((r, i) => {
        const nv = String(r.nv || ''), goc = vnd(r.goc, 'Số tiền của ' + (nv ? ten(nv) : 'người thứ ' + (i + 1))), pt = Number(r.thue || 0);
        if (!ps.some(p => p.n === nv)) fail(400, 'Chưa chọn nhân viên ở dòng ' + (i + 1) + '.');
        if (L.some(x => x.nv === nv)) fail(400, ten(nv) + ' bị chọn 2 lần.');
        if (!(pt >= 0 && pt <= 50)) fail(400, 'Phần trăm thuế chưa đúng.');
        const thue = Math.round(goc * pt / 100), g = { id: newId('T'), loai: 'thu', kieu: thuong ? 'thuong' : 'gop', muc, nd, nv, ky, goc, thue, tien: goc - thue, st: 'no', han, tao: at, by_: P.me, sua: at, ls: '' };
        g.ls = logL(g, thuong ? 'gán nhận thưởng ' + tienT(goc) + (thue ? ', trừ thuế ' + pt + '% (' + tienT(thue) + ')' : '') + ', phải nộp quỹ ' + tienT(g.tien) : 'yêu cầu nộp ' + tienT(g.tien), P.me);
        L.push(g);
      });
      await env.DB.batch(L.map(g => ins(env, g)));
      const tq = P.cfg.tq ? ten(P.cfg.tq) : 'quản lý';
      for (const g of L) await bao(env, g.nv, 'Nộp quỹ ST ' + tienT(g.tien) + ' trước ' + truoc(han), (thuong ? muc + ' ' + kyT(ky) + ' công ty chuyển về tài khoản bạn ' + tienT(g.goc) + (g.thue ? ', trừ thuế còn ' + tienT(g.tien) : '') + '. ' : tomT(g) + '. ') + 'Nộp cho ' + (g.nv === P.cfg.tq ? 'quản lý' : 'thủ quỹ ' + tq) + ' rồi bấm Đã nộp trong app.', g.id, P.me);
      return { n: L.length, st: 'no' };
    },

    /** 1 thao tác trên 1 khoản: {id, a, ly?, ht?, anh?, thuc?, goc?, thue?, han?} */
    'POST /api/qst/act': async (env, req) => {
      const P = await ctx(env, req), b = await body(req), g = await gdOf(env, b.id), a = String(b.a || ''), c = P.cfg, ly = clean(b.ly, 200), ht = b.ht === 'ck' ? 'ck' : 'tm', bill = await anhOk(env, P, b.anh);
      if (acts(P, g).a.indexOf(a) < 0) fail(409, 'Khoản này đã đổi trạng thái hoặc bạn không có quyền, tải lại nhé.');
      const T = tienT(g.tien), t2 = tomT(g), nguoi = short(ten(g.nv)), B = js(g.bill).concat(bill), needLy = () => { if (ly.length < 3) fail(400, 'Ghi lý do.'); };
      const needBill = () => { if (ht === 'ck' && !bill.length) fail(400, 'Chuyển khoản thì phải có ảnh bill.'); };
      const caiTq = c.tq && c.tq !== 'ADMIN' && g.nv === c.tq;
      if (a === 'duyet') {
        if (caiTq) {   // khoản của chính thủ quỹ: quản lý duyệt = xác nhận thủ quỹ được lấy tiền
          await move(env, P, g, g.kieu === 'ung' ? 'ung' : 'xong', { ht: 'tm' }, { nd: g.nd, tien: -g.tien, ht: 'tm' }, 'duyệt, thủ quỹ được lấy ' + T);
          await bao(env, g.nv, 'Đã duyệt, bạn lấy ' + T + ' từ quỹ', t2, g.id, P.me);
        } else {
          await move(env, P, g, 'duyet', {}, null, 'duyệt chi ' + T);
          await bao(env, await cashWho(env, c, g), 'Đã duyệt, chi cho ' + nguoi + ' ' + T, t2, g.id, P.me);
          await bao(env, g.nv, 'Đã duyệt chi ' + T, t2 + '. Gặp thủ quỹ để nhận tiền.', g.id, P.me);
        }
      } else if (a === 'tuchoi') {
        needLy(); await move(env, P, g, 'tc', {}, null, 'từ chối: ' + ly);
        await bao(env, [g.nv, g.by_], 'Không duyệt chi ' + T, t2 + '. Lý do: ' + ly, g.id, P.me);
      } else if (a === 'chi') {
        needBill(); await move(env, P, g, 'chi', { ht, bill: JSON.stringify(B) }, { nd: (g.kieu === 'ung' ? 'Tạm ứng: ' : '') + g.nd, tien: -g.tien, ht }, 'đã chi ' + T + ' (' + HT[ht] + ')');
        await bao(env, g.nv, 'Thủ quỹ đã chi cho bạn ' + T, t2 + '. Nhận đủ thì bấm Đã nhận trong app.', g.id, P.me);
      } else if (a === 'nhan') {
        await move(env, P, g, g.kieu === 'ung' ? 'ung' : 'xong', {}, null, 'xác nhận đã nhận ' + T);
      } else if (a === 'chuanhan') {
        const m2 = Math.max(now(), g.sua + 1);
        await env.DB.prepare('UPDATE qst_gd SET sua=?,ls=? WHERE id=? AND sua=?').bind(m2, logL(g, 'báo CHƯA nhận được tiền' + (ly ? ': ' + ly : ''), P.me), g.id, g.sua).run();
        await bao(env, (await qls(env)).concat(await cashWho(env, c, g)), nguoi + ' chưa nhận được ' + T, t2 + (ly ? '. ' + ly : '') + '. Thủ quỹ kiểm tra lại.', g.id, P.me);
      } else if (a === 'hoantac') {
        await move(env, P, g, 'duyet', {}, { nd: 'Hoàn tác chi: ' + g.nd, tien: -(await soOf(env, g.id)), ht: g.ht }, 'hoàn tác lần chi ' + T + (ly ? ': ' + ly : ''));
        await bao(env, g.nv, 'Thủ quỹ hoàn tác lần chi ' + T, t2, g.id, P.me);
      } else if (a === 'hd') {
        const thuc = Number(b.thuc) === 0 ? 0 : vnd(b.thuc, 'Số tiền thực chi'); if (thuc && !bill.length) fail(400, 'Phải có ảnh hoá đơn.');
        await move(env, P, g, 'hd', { thuc, anh: JSON.stringify(js(g.anh).concat(bill).slice(-12)) }, null, thuc ? 'nộp hoá đơn, thực chi ' + tienT(thuc) : 'không mua nữa, trả lại ' + T);
        const lech = g.tien - thuc;
        await bao(env, await cashWho(env, c, g), 'Quyết toán tạm ứng của ' + nguoi, t2 + '. Ứng ' + T + ', thực chi ' + tienT(thuc) + (lech > 0 ? ', thu lại ' + tienT(lech) : lech < 0 ? ', bù thêm ' + tienT(-lech) : ', vừa đủ') + '.', g.id, P.me);
      } else if (a === 'trahd') {
        needLy(); await move(env, P, g, 'ung', {}, null, 'trả lại hoá đơn: ' + ly);
        await bao(env, g.nv, 'Nộp lại hoá đơn tạm ứng ' + T, t2 + '. Lý do: ' + ly, g.id, P.me);
      } else if (a === 'qt') {
        const lech = g.tien - g.thuc; if (lech) needBill();
        await move(env, P, g, 'xong', { bill: JSON.stringify(B) }, lech ? { nd: (lech > 0 ? 'Trả lại tiền ứng thừa: ' : 'Bù tiền ứng thiếu: ') + g.nd, tien: lech, ht } : null, 'quyết toán, thực chi ' + tienT(g.thuc) + (lech > 0 ? ', đã thu lại ' + tienT(lech) : lech < 0 ? ', đã bù ' + tienT(-lech) : ''));
        await bao(env, g.nv, 'Đã quyết toán tạm ứng ' + T, t2, g.id, P.me);
      } else if (a === 'nop') {
        needBill(); await move(env, P, g, 'nop', { ht, bill: JSON.stringify(B) }, null, 'báo đã nộp ' + T + ' (' + HT[ht] + ')');
        await bao(env, await cashWho(env, c, g), nguoi + ' đã nộp quỹ ' + T, t2 + ' · ' + HT[ht] + '. Kiểm tiền rồi xác nhận.', g.id, P.me);
      } else if (a === 'thunhan') {
        const h = g.st === 'nop' ? g.ht || ht : ht;
        await move(env, P, g, 'xong', { ht: h }, { nd: g.nd || (g.ky ? kyT(g.ky) : ''), tien: g.tien, ht: h }, 'xác nhận đã thu ' + T + ' (' + HT[h] + ')');
        await bao(env, g.nv, 'Thủ quỹ đã nhận ' + T + ' của bạn', t2, g.id, P.me);
      } else if (a === 'chuathu') {
        needLy(); await move(env, P, g, g.nv ? 'no' : 'huy', {}, null, 'báo chưa nhận được: ' + ly);
        await bao(env, g.nv || g.by_, 'Thủ quỹ chưa nhận được ' + T, t2 + '. ' + ly, g.id, P.me);
      } else if (a === 'sua') {
        const goc = vnd(b.goc), pt = Number(b.thue || 0); if (!(pt >= 0 && pt <= 50)) fail(400, 'Phần trăm thuế chưa đúng.'); if (!isDay(b.han)) fail(400, 'Hạn nộp chưa đúng.');
        const thue = Math.round(goc * pt / 100), han = hanMs(b.han);
        await move(env, P, g, 'no', { goc, thue, tien: goc - thue, han }, null, 'sửa: nhận ' + tienT(goc) + ', nộp ' + tienT(goc - thue) + ', trước ' + truoc(han));
        await bao(env, g.nv, 'Nộp quỹ ST đổi thành ' + tienT(goc - thue) + ', trước ' + truoc(han), t2, g.id, P.me);
      } else if (a === 'nhac') {
        await bao(env, g.nv, (treOf(c, g) ? 'Trễ nộp quỹ ' : 'Nhắc nộp quỹ ST ') + T, t2 + '. Nộp trước ' + truoc(g.han) + ' rồi bấm Đã nộp trong app.', g.id, P.me);
      } else if (a === 'huy') {
        if (P.me !== g.nv && P.me !== g.by_ || g.loai === 'thu') needLy();
        await move(env, P, g, 'huy', {}, null, 'huỷ' + (ly ? ': ' + ly : ''));
        await bao(env, [g.nv, g.by_], 'Đã huỷ khoản ' + (g.loai === 'thu' ? 'nộp quỹ ' : 'chi ') + T, t2 + (ly ? '. Lý do: ' + ly : ''), g.id, P.me);
      } else if (a === 'huyx') {
        needLy(); const s = await soOf(env, g.id);
        await move(env, P, g, 'huy', {}, s ? { nd: 'Huỷ: ' + (g.nd || g.muc), tien: -s, ht: g.ht } : null, 'huỷ khoản đã xong, ghi ngược sổ ' + tienT(-s) + ': ' + ly);
        await bao(env, [g.nv, c.tq], 'Quản lý huỷ khoản ' + T, t2 + '. Lý do: ' + ly, g.id, P.me);
      } else fail(400, 'Thao tác không hợp lệ.');
      return Object.assign(view(P, await gdOf(env, g.id), true), { du: P.xem ? await duOf(env) : null, stk: c.stk, tqTen: c.tq ? ten(c.tq) : 'quản lý' });
    },
    /** Nhắc mọi người còn nợ quỹ */
    'POST /api/qst/nhac': async (env, req) => {
      const P = await ctx(env, req, 'xem'), L = (await opens(env)).filter(g => g.st === 'no' && g.nv !== P.me), M = {};
      if (!L.length) fail(400, 'Không còn ai nợ quỹ.');
      L.forEach(g => (M[g.nv] = M[g.nv] || []).push(g));
      for (const n of Object.keys(M)) { const l = M[n], s = l.reduce((x, g) => x + g.tien, 0); await bao(env, n, (l.some(g => treOf(P.cfg, g)) ? 'Trễ nộp quỹ ' : 'Nhắc nộp quỹ ST ') + tienT(s), l.map(g => tomT(g) + ', trước ' + truoc(g.han)).join('\n'), l.length === 1 ? l[0].id : '', P.me); }
      return { n: Object.keys(M).length };
    },

    /** Số dư: lần đầu = số dư đầu (thủ quỹ / QL), sau đó chỉ QL điều chỉnh, phải có lý do. so = tiền thật đang có */
    'POST /api/qst/dc': async (env, req) => {
      const P = await ctx(env, req, 'xem'), b = await body(req), dau = !(await one(env, 'SELECT id FROM qst_so LIMIT 1')), so = Math.round(Number(b.so)), ly = clean(b.ly, 200);
      if (!(so >= 0 && so <= 1e9) || b.so === '' || b.so == null) fail(400, 'Số tiền chưa đúng.');
      if (!dau && !P.ql) fail(403, 'Chỉ quản lý điều chỉnh được số dư.');
      if (!dau && ly.length < 3) fail(400, 'Ghi lý do điều chỉnh.');
      const du = await duOf(env), d = so - du; if (!d) { if (dau) return { du }; fail(400, 'Số dư trên sổ đã đúng số này.'); }
      const r = await env.DB.prepare("INSERT INTO qst_so(ngay,t,muc,nd,tien,at,by_) SELECT ?,'dc',?,?,?,?,? WHERE (SELECT IFNULL(SUM(tien),0) FROM qst_so)=?").bind(nowInfo_().date, dau ? 'Số dư đầu' : 'Điều chỉnh', ly || 'Số dư khi bắt đầu dùng app', d, now(), P.me, du).run();
      if (!r.meta.changes) fail(409, 'Sổ vừa thay đổi, tải lại nhé.');
      if (!dau) await bao(env, (await qls(env)).concat(P.cfg.tq || []), 'Điều chỉnh số dư quỹ ST ' + (d > 0 ? '+' : '') + tienT(d), 'Từ ' + tienT(du) + ' thành ' + tienT(so) + '. ' + ly, '', P.me);
      return { du: so };
    },
    /** Chốt tháng đã qua: {thang, dem, ghi}; lệch thì phải ghi lý do */
    'POST /api/qst/chot': async (env, req) => {
      const P = await ctx(env, req, 'xem'), b = await body(req), ky = nowInfo_().date.slice(0, 7), thang = String(b.thang || ''), dem = Math.round(Number(b.dem)), ghi = clean(b.ghi, 300);
      if (thang !== await chuaChot(env, ky)) fail(400, 'Tháng này chưa chốt được hoặc đã chốt.');
      if (!(dem >= 0 && dem <= 1e9) || b.dem === '' || b.dem == null) fail(400, 'Nhập số tiền đếm được.');
      const so = await duOf(env), lech = dem - so; if (lech && ghi.length < 3) fail(400, 'Đang lệch ' + tienT(lech) + ', ghi lý do.');
      const cuoi = ((await one(env, 'SELECT SUM(tien) s FROM qst_so WHERE ngay<?', addKy(thang, 1) + '-01')) || {}).s || 0;
      await env.DB.prepare('INSERT INTO qst_chot(thang,cuoi,so,dem,ghi,at,by_) VALUES(?,?,?,?,?,?,?)').bind(thang, cuoi, so, dem, ghi, now(), P.me).run();
      await bao(env, (await qls(env)).concat(P.cfg.tq || []), 'Đã chốt quỹ ST tháng ' + (+thang.slice(5)) + (lech ? ', lệch ' + tienT(lech) : ', khớp sổ'), 'Cuối tháng còn ' + tienT(cuoi) + '. Đếm được ' + tienT(dem) + ', sổ ' + tienT(so) + (ghi ? '. ' + ghi : '') + (lech ? '. Đồng ý số đếm được thì quản lý mở Sổ quỹ, bấm Điều chỉnh số dư.' : ''), '', P.me);
      return { lech };
    },
    /** Lần nhận thưởng trước khi dùng app (chỉ để chia đều, không vào sổ): {nv, ky, goc, muc} · {xoa:id} */
    'POST /api/qst/cu': async (env, req) => {
      const P = await ctx(env, req, 'xem'), b = await body(req);
      if (b.xoa) { await env.DB.prepare("DELETE FROM qst_gd WHERE id=? AND st='cu'").bind(String(b.xoa)).run(); return { ok: true }; }
      const nv = String(b.nv || ''), goc = vnd(b.goc); if (!(await people(env)).some(p => p.n === nv)) fail(400, 'Chưa chọn nhân viên.');
      if (!isKy(b.ky) || b.ky > nowInfo_().date.slice(0, 7)) fail(400, 'Chưa chọn tháng.');
      const g = { id: newId('L'), loai: 'thu', kieu: 'thuong', muc: P.cfg.mt.indexOf(b.muc) >= 0 ? b.muc : P.cfg.mt[0], nd: 'Đã nhận trước khi dùng app', nv, ky: b.ky, goc, tien: 0, st: 'cu', tao: now(), by_: P.me, ls: '' };
      g.ls = logL(g, 'nhập lần nhận trước đây ' + tienT(goc), P.me); await ins(env, g).run(); return { id: g.id };
    },
    'POST /api/qst/cfg': async (env, req) => {
      const P = await ctx(env, req, 'ql'), b = await body(req), o = Object.assign({}, (await kvGet(env, 'qst_cfg')) || {}), ps = await people(env), num = (v, lo, hi, lb) => { v = Math.round(Number(v)); if (!(v >= lo && v <= hi)) fail(400, lb + ' chưa đúng.'); return v; };
      if ('tq' in b) { if (b.tq && !ps.some(p => p.n === b.tq)) fail(400, 'Không có người này.'); o.tq = String(b.tq || ''); }
      if ('nguong' in b) o.nguong = num(b.nguong, 0, 1e9, 'Mức phải duyệt');
      if ('thue' in b) o.thue = num(b.thue, 0, 50, 'Phần trăm thuế');
      if ('hanNgay' in b) o.hanNgay = num(b.hanNgay, 2, 28, 'Ngày nộp quỹ');
      if ('ungNgay' in b) o.ungNgay = num(b.ungNgay, 1, 30, 'Số ngày nộp hoá đơn');
      if ('stk' in b) o.stk = clean(b.stk, 200);
      for (const k of ['mt', 'mc']) if (k in b) { const l = [].concat(b[k] || []).map(x => clean(x, 60)).filter((x, i, a) => x && a.indexOf(x) === i).slice(0, 25); if (!l.length) fail(400, 'Phải có ít nhất 1 mục.'); o[k] = l; }
      if ('bo' in b) o.bo = [].concat(b.bo || []).map(String).filter(n => ps.some(p => p.n === n));
      const cu = P.cfg.tq; await kvSet(env, 'qst_cfg', o);
      if (o.tq && o.tq !== cu) await bao(env, o.tq, 'Bạn là thủ quỹ Quỹ ST', 'Xác nhận tiền thu, chi của siêu thị trong app › Quỹ ST.', '', P.me);
      return { ok: true };
    }
  };
}
