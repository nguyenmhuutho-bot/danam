// Báo giá gửi khách (4.45.0): NV + quản lý lập, PDF dựng ngay trên máy (public/baogia.js + bgpdf.js), sửa lại được khi khách cần thêm món, nhắc gọi lại khách.
// Bảng D1 (migration 0024): bg, bg_ban (các bản đã gửi trước khi sửa). kv: bg_cfg (công ty, tài khoản nhận tiền), bg_vt_web (giá vật tư tự đồng bộ theo trang ĐMX mỗi sáng), bg_vt (bảng quản lý sửa tay: có thì dùng thay bảng web), bg_nv (tên + SĐT in trên báo giá).
// Giá do người lập nhập tay, máy không tự lấy giá. PG không dùng. Không cần duyệt.
import { lapDa } from './lap.js';
import { nowInfo_, addDays_ } from './gas/core.js';
import { rosterRange } from './roster.js';
import { VT_DEF, VT_WEB, VT_NGAY } from './vattu.js';
import { dongBo } from './vattuweb.js';
import { UA } from './chatai.js';

const now = () => Date.now();
const clean = (s, n) => String(s == null ? '' : s).normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, n || 120);
const js = (s, d) => { try { return JSON.parse(s) || d; } catch { return d; } };
const vn = ms => new Date(ms + 7 * 3600e3).toISOString(), gio = ms => vn(ms).slice(11, 16) + ' ' + vn(ms).slice(8, 10) + '/' + vn(ms).slice(5, 7);
const tienT = v => String(Math.round(+v || 0)).replace(/\B(?=(\d{3})+$)/g, '.') + 'đ';
const dm = d => d.slice(8) + '/' + d.slice(5, 7);
const sdtOf = s => String(s || '').replace(/\D/g, '').replace(/^84(?=\d{9}$)/, '0'), SDT = /^0\d{9,10}$/;
const mstOf = s => String(s || '').replace(/[^\d-]/g, '').replace(/^(\d{10})(\d{3})$/, '$1-$2'), MST = /^(\d{10}(-\d{3})?|\d{12})$/;
const CFG = { cty: 'Công ty Cổ phần Đầu tư Điện Máy Xanh', mst: '0303217354', dc: '07 Lê Văn Hiến, Phường Ngũ Hành Sơn, TP\u00a0Đà\u00a0Nẵng', bin: '', nh: '', cn: '', stk: '', chu: '', giao: 'Miễn phí giao hàng toàn quốc.' };
const NHAC = 3;   // nhắc gọi lại tối đa 3 ngày làm

/** Danh sách món gửi lên → sạch + tổng tiền; sai thì trả câu báo lỗi */
export function docSp(l) {
  const sp = [];
  for (const x of [].concat(l || []).slice(0, 40)) {
    const s = { ten: clean(x && x.ten, 160), gia: Math.round(+(x && x.gia) || 0), giam: Math.round(+(x && x.giam) || 0), sl: Math.round(+(x && x.sl) || 0), km: [].concat(x && x.km || []).map(k => clean(k, 120)).filter(Boolean).slice(0, 8) }, t = s.ten || 'món thứ ' + (sp.length + 1);
    if (s.ten.length < 2) return { loi: 'Chưa nhập tên ' + t + '.' };
    if (!(s.gia > 0 && s.gia <= 2e9)) return { loi: 'Chưa nhập giá bán lẻ của ' + t + '.' };
    if (s.giam < 0 || s.giam > s.gia) return { loi: 'Giá sau giảm của ' + t + ' đang cao hơn giá bán lẻ.' };
    if (!(s.sl >= 1 && s.sl <= 999)) return { loi: 'Số lượng của ' + t + ' chưa đúng.' };
    if (s.giam === s.gia) s.giam = 0; sp.push(s);
  }
  return sp.length ? { sp, tong: sp.reduce((a, s) => a + (s.giam || s.gia) * s.sl, 0) } : { loi: 'Báo giá chưa có sản phẩm nào.' };
}

export function bgRoutes(H) {
  const { session, body, kvGet, kvSet, notify, staffNames, fail, ADMIN_SHOW } = H;
  const all = async (env, sql, ...a) => (await env.DB.prepare(sql).bind(...a).all()).results || [];
  const one = (env, sql, ...a) => env.DB.prepare(sql).bind(...a).first();
  const isPg = async (env, n) => !!((await kvGet(env, 'pg_cfg')) || {})[n];
  const cfgOf = async env => Object.assign({}, CFG, (await kvGet(env, 'bg_cfg')) || {});
  const webOf = async env => (await kvGet(env, 'bg_vt_web')) || { ngay: VT_NGAY, ds: VT_DEF, at: 0 };
  const vtOf = async env => { const w = await webOf(env), t = await kvGet(env, 'bg_vt'); return Object.assign(t ? { ngay: t.ngay, ds: t.ds, sua: 1 } : { ngay: w.ngay, ds: w.ds }, { web: { at: w.at || 0, thu: w.thu || 0, ngay: w.ngay, giu: w.giu || [], them: w.them || [], hong: w.hong || [], loi: w.loi || '' } }); };
  /** Đọc trang giá vật tư của ĐMX, chỉ đổi giá những dòng khớp chắc chắn; có đổi thì báo quản lý */
  async function dongBoVt(env) {
    const w = await webOf(env); let k = null, loi = '';
    try { const r = await fetch(VT_WEB, { headers: { 'User-Agent': UA, 'Accept-Language': 'vi-VN,vi;q=0.9', Accept: 'text/html' }, signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error('trang trả lỗi ' + r.status); k = dongBo(w.ds, await r.text()); if (!k.khop) throw new Error('không thấy bảng giá nào trong trang'); } catch (e) { loi = clean(e.message, 160); }
    if (loi) { await kvSet(env, 'bg_vt_web', Object.assign({}, w, { loi, thu: now() })); return { doi: [], loi }; }
    await kvSet(env, 'bg_vt_web', { at: now(), thu: now(), ngay: k.ngay || w.ngay, ds: k.ds, giu: k.giu.slice(0, 40), them: k.them.slice(0, 40), hong: k.hong, khop: k.khop, tong: k.tong, loi: '' });
    if (k.doi.length) await notify(env, { kind: 'bg', title: 'Giá vật tư ĐMX đổi ' + k.doi.length + ' dòng', body: k.doi.slice(0, 6).map(d => d.n + ': ' + tienT(d.cu) + ' → ' + tienT(d.moi)).join('\n') + (k.doi.length > 6 ? '\nvà ' + (k.doi.length - 6) + ' dòng nữa' : ''), url: '/#bg', admin: true, staff: [], force: true, replace: true });
    return { doi: k.doi, loi: '' };
  }
  const meOf = s => s.role === 'admin' ? ADMIN_SHOW : s.name;
  const COT = 'id,so,nv,nvt,ten,sdt,cty,sp,tong,lan,gui,st,goi,nhan,tao,sua,ngay';

  async function ctx(env, req, need) {
    const s = await session(env, req), P = { s, me: meOf(s), ql: s.level >= 2, nay: nowInfo_().date };
    if (!P.ql && await isPg(env, s.name)) fail(403, 'Báo giá dành cho nhân viên siêu thị.');
    if (need === 'ql' && !P.ql) fail(403, 'Chỉ quản lý sửa được mục này.');
    return P;
  }
  async function gOf(env, P, id) {
    const g = await one(env, 'SELECT * FROM bg WHERE id=?', String(id || ''));
    if (!g || !P.ql && g.nv !== P.me) fail(404, 'Không tìm thấy báo giá này.');
    return g;
  }
  const dong = g => { const sp = js(g.sp, []); return { id: g.id, so: g.so, nv: g.nv, ten: g.ten, sdt: g.sdt, cty: g.cty, mon: sp.slice(0, 2).map(s => s.ten).join(', ') + (sp.length > 2 ? ' và ' + (sp.length - 2) + ' món' : ''), tong: g.tong, lan: g.lan, gui: g.gui, st: g.st, goi: g.goi, ngay: g.ngay, sua: g.sua }; };
  const nd = g => ({ so: g.so, lan: g.lan, ngay: g.ngay, kh: { ten: g.ten, sdt: g.sdt, cty: g.cty, mst: g.mst, dc: g.dc }, nv: { ten: g.nvt, sdt: g.nvs }, sp: js(g.sp, []), vt: js(g.vt, []), tong: g.tong });
  async function xem(env, P, g) {
    return Object.assign(nd(g), { id: g.id, chu: g.nv, st: g.st, goi: g.goi, gui: g.gui, tao: g.tao, sua: g.sua, nay: P.nay, cfg: await cfgOf(env), ban: g.lan ? (await all(env, 'SELECT lan,d FROM bg_ban WHERE bg=? ORDER BY lan DESC', g.id)).map(b => { const d = js(b.d, {}); return { lan: b.lan, ngay: d.ngay, tong: d.tong, n: (d.sp || []).length }; }) : [], ls: g.ls.split('\n').filter(Boolean).reverse() });
  }
  const log = (g, P, s) => (g.ls ? g.ls + '\n' : '') + gio(now()) + ' ' + P.me + ' ' + s;

  /** 1 tin mỗi người mỗi ngày làm: các khách cần gọi lại hôm nay */
  async function cron(env) {
    const t = nowInfo_();
    if (t.min >= 390 && t.min < 1320) { const w = await webOf(env); if (now() - (w.at || 0) > 20 * 3600e3 && now() - (w.thu || 0) > 3600e3) await dongBoVt(env); }   // mỗi sáng 1 lần, lỗi thì 1 giờ sau thử lại
    if (t.min < 480 || t.min >= 1230) return;
    const R = await all(env, "SELECT id,nv,ten,sdt,tong,goi FROM bg WHERE st='cho' AND sua>? AND gui>0 AND goi!='' AND goi<=? AND nhac<? AND nhan<? ORDER BY goi", now() - 30 * 864e5, t.date, t.date, NHAC); if (!R.length) return;
    const Q = (await rosterRange(env, t.date, t.date).catch(() => ({})))[t.date] || {}, M = {}, co = new Set((await staffNames(env)).concat(ADMIN_SHOW)); R.forEach(g => (M[g.nv] = M[g.nv] || []).push(g));
    const khoa = g => 'bg:' + g.id + ':' + g.goi, da = await lapDa(env.DB, R.map(khoa));   // bạn đã bấm Hoàn tất tin nhắc khách nào thì thôi nhắc khách đó
    for (const n of Object.keys(M)) {
      const c = Q[n]; if (!co.has(n) || c && c.c !== 'W') continue;   // hôm nay nghỉ: để ngày làm kế tiếp
      if (t.min < Math.max(540, c && c.ranges && c.ranges.length ? Math.min(...c.ranges.map(x => x[0])) + 30 : 540)) continue;
      const L = M[n].filter(g => !da.has(n + '|' + khoa(g))), ad = n === ADMIN_SHOW;
      await env.DB.batch(M[n].map(g => env.DB.prepare('UPDATE bg SET nhac=?, nhan=nhan+1 WHERE id=?').bind(t.date, g.id)));
      if (!L.length) continue;
      await notify(env, { kind: 'bg', gom: ad ? null : { k: 'dau', t: L.length === 1 ? 'gọi lại ' + L[0].ten : 'gọi lại ' + L.length + ' khách báo giá' }, lap: L.map(khoa), title: L.length === 1 ? 'Gọi lại khách báo giá: ' + L[0].ten : 'Gọi lại ' + L.length + ' khách đã báo giá', body: L.slice(0, 6).map(g => g.ten + ' ' + g.sdt + ' · ' + tienT(g.tong)).join('\n') + (L.length > 6 ? '\nvà ' + (L.length - 6) + ' khách nữa' : ''), url: '/#bg' + (L.length === 1 ? '=' + L[0].id : ''), admin: ad, staff: ad ? [] : [n], force: true, replace: true });
    }
  }
  /** Số cho ô Báo giá + dòng ở trang Hôm nay */
  async function mini(env, s) {
    if (s.level < 2 && await isPg(env, s.name)) return null;
    const R = await all(env, "SELECT id,ten,tong FROM bg WHERE nv=? AND st='cho' AND sua>? AND gui>0 AND goi!='' AND goi<=? ORDER BY goi", meOf(s), now() - 30 * 864e5, nowInfo_().date);
    return { n: R.length, g: R[0] || null, ds: s.level >= 2 ? undefined : R.slice(0, 6) };
  }

  return {
    _cron: cron, _mini: mini,

    /** Danh sách: của mình; quản lý thêm cả siêu thị + số tháng này */
    'GET /api/bg': async (env, req) => {
      const P = await ctx(env, req), tu = now() - 60 * 864e5, o = { me: P.me, ql: P.ql, nay: P.nay, toi: ((await kvGet(env, 'bg_nv')) || {})[P.me] || null, cfg: await cfgOf(env), vt: await vtOf(env), web: VT_WEB, hd: ((await kvGet(env, 'gas_links')) || {}).hd || '' };
      o.ds = (await all(env, 'SELECT ' + COT + ' FROM bg WHERE nv=? AND sua>? ORDER BY sua DESC LIMIT 80', P.me, tu)).map(dong);
      if (P.ql) {
        const m = Date.parse(P.nay.slice(0, 7) + '-01T00:00:00+07:00');
        o.ca = (await all(env, 'SELECT ' + COT + ' FROM bg WHERE sua>? ORDER BY sua DESC LIMIT 150', tu)).map(dong);
        o.thang = await one(env, "SELECT COUNT(*) n, COALESCE(SUM(st='chot'),0) c, COALESCE(SUM(CASE WHEN st='chot' THEN tong ELSE 0 END),0) t FROM bg WHERE tao>=?", m);
      }
      return o;
    },
    'GET /api/bg/xem': async (env, req, url) => { const P = await ctx(env, req); return xem(env, P, await gOf(env, P, url.searchParams.get('id'))); },
    /** Xem lại bản đã gửi trước khi sửa */
    'GET /api/bg/ban': async (env, req, url) => {
      const P = await ctx(env, req), g = await gOf(env, P, url.searchParams.get('id')), b = await one(env, 'SELECT d FROM bg_ban WHERE bg=? AND lan=?', g.id, +url.searchParams.get('lan') || 0); if (!b) fail(404, 'Không thấy bản này.');
      return Object.assign(js(b.d, {}), { cfg: await cfgOf(env) });
    },
    /** Tìm theo số báo giá, tên, SĐT, công ty, tên máy (NV: của mình · quản lý: tất cả) */
    'GET /api/bg/tim': async (env, req, url) => {
      const P = await ctx(env, req), q = clean(url.searchParams.get('q'), 60); if (q.length < 3) return { ds: [] };
      const k = '%' + q.replace(/[\\%_]/g, '\\$&') + '%';
      return { ds: (await all(env, 'SELECT ' + COT + " FROM bg WHERE (so LIKE ?1 ESCAPE '\\' OR sdt LIKE ?1 ESCAPE '\\' OR ten LIKE ?1 ESCAPE '\\' OR cty LIKE ?1 ESCAPE '\\' OR sp LIKE ?1 ESCAPE '\\')" + (P.ql ? '' : ' AND nv=?2') + ' ORDER BY sua DESC LIMIT 40', ...(P.ql ? [k] : [k, P.me]))).map(dong) };
    },
    /** Khách cũ: gõ đủ SĐT là ra tên + công ty của lần báo giá gần nhất */
    'GET /api/bg/khach': async (env, req, url) => {
      await ctx(env, req); const s = sdtOf(url.searchParams.get('sdt')); if (!SDT.test(s)) return { co: false };
      const g = await one(env, 'SELECT ten,cty,mst,dc FROM bg WHERE sdt=? ORDER BY sua DESC LIMIT 1', s); return g ? Object.assign({ co: true }, g) : { co: false };
    },
    /** Tra tên + địa chỉ công ty theo mã số thuế (dữ liệu Cục Thuế qua vietqr.io, miễn phí) */
    'GET /api/bg/mst': async (env, req, url) => {
      await ctx(env, req); const m = mstOf(url.searchParams.get('mst')); if (!MST.test(m)) fail(400, 'Mã số thuế gồm 10 số, chi nhánh thêm -001.');
      let d = null; try { const r = await fetch('https://api.vietqr.io/v2/business/' + m, { signal: AbortSignal.timeout(8000), cf: { cacheTtl: 86400, cacheEverything: true } }); d = await r.json(); } catch (e) { fail(502, 'Trang tra mã số thuế đang chậm, nhập tay giúp em nhé.'); }
      if (!d || d.code !== '00' || !d.data) return { co: false };
      const tt = clean(d.data.status, 120); return { co: true, mst: m, ten: clean(d.data.name, 200), dc: clean(d.data.address, 240).replace(/ ,/g, ''), ngung: /ngừng|không hoạt động|chấm dứt/i.test(tt) ? tt : '' };
    },
    /** Lập mới / sửa: {id?, lan (bản đang thấy), kh, sp, vt:[mã nhóm], toi?}. Bản đã gửi khách thì sửa thành "bản sửa lần N", bản cũ giữ lại */
    'POST /api/bg/luu': async (env, req) => {
      const P = await ctx(env, req), b = await body(req), K = b.kh || {}, D = docSp(b.sp), at = now();
      const k = { ten: clean(K.ten, 80), sdt: sdtOf(K.sdt), cty: clean(K.cty, 200), mst: mstOf(K.mst), dc: clean(K.dc, 240) };
      if (!SDT.test(k.sdt)) fail(400, 'Số điện thoại khách chưa đúng.'); if (k.ten.length < 2) fail(400, 'Chưa nhập tên khách.');
      if (k.mst && !MST.test(k.mst)) fail(400, 'Mã số thuế gồm 10 số, chi nhánh thêm -001.'); if (k.mst && !k.cty) fail(400, 'Chưa có tên công ty.');
      if (D.loi) fail(400, D.loi);
      const V = (await vtOf(env)).ds.filter(v => [].concat(b.vt || []).indexOf(v.k) >= 0), sp = JSON.stringify(D.sp), vt = JSON.stringify(V);
      const NV = (await kvGet(env, 'bg_nv')) || {}; let toi = NV[P.me];
      if (b.toi) { toi = { ten: clean(b.toi.ten, 60), sdt: sdtOf(b.toi.sdt) }; if (toi.ten.length < 2) fail(400, 'Nhập tên của bạn để in trên báo giá.'); if (!SDT.test(toi.sdt)) fail(400, 'Số điện thoại của bạn chưa đúng.'); NV[P.me] = toi; await kvSet(env, 'bg_nv', NV); }
      if (b.id) {
        const g = await gOf(env, P, b.id); if (+b.lan !== g.lan || +b.sua !== g.sua) fail(409, 'Báo giá này vừa được sửa ở máy khác, mở lại để xem bản mới.');
        const moi = [k.ten, k.sdt, k.cty, k.mst, k.dc, sp, vt], cu = [g.ten, g.sdt, g.cty, g.mst, g.dc, g.sp, g.vt]; if (moi.every((x, i) => x === cu[i])) return xem(env, P, g);
        const lan = g.gui ? g.lan + 1 : g.lan, nv = g.nv === P.me && toi ? toi : { ten: g.nvt, sdt: g.nvs }, q = [];
        q.push(env.DB.prepare("UPDATE bg SET nvt=?,nvs=?,ten=?,sdt=?,cty=?,mst=?,dc=?,sp=?,vt=?,tong=?,lan=?,gui=0,st='cho',goi='',nhac='',nhan=0,sua=?,ngay=?,ls=? WHERE id=? AND sua=?").bind(nv.ten, nv.sdt, k.ten, k.sdt, k.cty, k.mst, k.dc, sp, vt, D.tong, lan, at, P.nay, log(g, P, g.gui ? 'sửa lần ' + lan + ', tổng ' + tienT(g.tong) + ' → ' + tienT(D.tong) : 'sửa trước khi gửi, tổng ' + tienT(D.tong)), g.id, g.sua));
        if (g.gui) q.push(env.DB.prepare('INSERT OR IGNORE INTO bg_ban(bg,lan,d) VALUES(?,?,?)').bind(g.id, g.lan, JSON.stringify(nd(g))));
        if (!(await env.DB.batch(q))[0].meta.changes) fail(409, 'Báo giá này vừa được sửa ở máy khác, mở lại để xem bản mới.');
        return xem(env, P, await gOf(env, P, g.id));
      }
      if (!toi) fail(400, 'Nhập tên và số điện thoại của bạn để in trên báo giá.');
      const id = 'B' + at.toString(36).toUpperCase() + crypto.randomUUID().slice(0, 3).toUpperCase(), dau = 'BG-' + P.nay.slice(8) + P.nay.slice(5, 7) + P.nay.slice(2, 4) + '-';
      for (let i = 0; ; i++) {
        const n = (await one(env, 'SELECT COUNT(*) n FROM bg WHERE so>=? AND so<?', dau, dau + '~')).n + 1 + i;
        const r = await env.DB.prepare('INSERT OR IGNORE INTO bg(id,so,nv,nvt,nvs,ten,sdt,cty,mst,dc,sp,vt,tong,tao,sua,ngay,ls) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').bind(id, dau + String(n).padStart(2, '0'), P.me, toi.ten, toi.sdt, k.ten, k.sdt, k.cty, k.mst, k.dc, sp, vt, D.tong, at, at, P.nay, gio(at) + ' ' + P.me + ' lập, tổng ' + tienT(D.tong)).run();
        if (r.meta.changes) break; if (i > 8) fail(500, 'Chưa tạo được số báo giá, bấm lại nhé.');
      }
      return xem(env, P, await gOf(env, P, id));
    },
    /** Đã gửi / tải bản này: {id, lan} → từ đây sửa là ra "bản sửa", ngày mai nhắc gọi lại */
    'POST /api/bg/gui': async (env, req) => {
      const P = await ctx(env, req), b = await body(req), g = await gOf(env, P, b.id); if (g.gui || +b.lan !== g.lan) return { ok: true };
      await env.DB.prepare("UPDATE bg SET gui=?, goi=CASE WHEN st='cho' THEN ? ELSE goi END, ls=? WHERE id=? AND lan=? AND gui=0").bind(now(), addDays_(P.nay, 1), log(g, P, 'xuất file gửi khách' + (g.lan ? ' (bản sửa lần ' + g.lan + ')' : '')), g.id, g.lan).run(); return { ok: true };
    },
    /** {id, a}: chot · khong {ly} · hen {n ngày} · mo (khách quay lại) */
    'POST /api/bg/act': async (env, req) => {
      const P = await ctx(env, req), b = await body(req), g = await gOf(env, P, b.id), a = String(b.a || ''); let st = 'cho', goi = '', s = '';
      if (a === 'chot') { st = 'chot'; s = 'khách đã chốt'; } else if (a === 'khong') { st = 'khong'; const ly = clean(b.ly, 200); s = 'khách không mua' + (ly ? ': ' + ly : ''); }
      else if (a === 'hen') { const n = Math.round(+b.n); if (!(n >= 1 && n <= 60)) fail(400, 'Chọn ngày gọi lại.'); goi = addDays_(P.nay, n); s = 'hẹn gọi lại ' + dm(goi); } else if (a === 'mo') { goi = addDays_(P.nay, 1); s = 'mở lại'; } else fail(400, 'Thao tác không hợp lệ.');
      await env.DB.prepare("UPDATE bg SET st=?,goi=?,nhac='',nhan=0,ls=? WHERE id=?").bind(st, goi, log(g, P, s), g.id).run(); return xem(env, P, await gOf(env, P, g.id));
    },
    /** Tên + SĐT của mình in trên báo giá */
    'POST /api/bg/toi': async (env, req) => {
      const P = await ctx(env, req), b = await body(req), t = { ten: clean(b.ten, 60), sdt: sdtOf(b.sdt) }; if (t.ten.length < 2) fail(400, 'Nhập tên của bạn.'); if (!SDT.test(t.sdt)) fail(400, 'Số điện thoại chưa đúng.');
      const N = (await kvGet(env, 'bg_nv')) || {}; N[P.me] = t; await kvSet(env, 'bg_nv', N); return t;
    },
    /** Quản lý: {cfg:{…}} thông tin công ty, tài khoản · {vt:[{k, d:[{n,g,dv,gc}]}]} giá vật tư · {vtGoc:1} bỏ bảng sửa tay, dùng lại giá theo web · {vtWeb:1} đồng bộ ngay · {vtThem:{k,n,g}} thêm dòng trang có mà app chưa có */
    'POST /api/bg/cfg': async (env, req) => {
      await ctx(env, req, 'ql'); const b = await body(req);
      if (b.cfg) {
        const C = (await kvGet(env, 'bg_cfg')) || {}; Object.keys(CFG).forEach(k => { if (k in b.cfg) C[k] = clean(b.cfg[k], 200); }); const c = Object.assign({}, CFG, C);
        if (!c.cty || !c.mst || !c.dc) fail(400, 'Tên công ty, mã số thuế và địa chỉ không được để trống.'); c.stk = c.stk.replace(/\s/g, ''); if (c.stk && !/^[A-Za-z0-9]{4,19}$/.test(c.stk)) fail(400, 'Số tài khoản chưa đúng.'); if (c.stk && !/^\d{6}$/.test(c.bin)) fail(400, 'Chọn ngân hàng để tạo mã QR.');
        await kvSet(env, 'bg_cfg', c);
      }
      let web = null; if (b.vtWeb) web = await dongBoVt(env);
      if (b.vtThem) { const w = await webOf(env), i = (w.them || []).findIndex(x => x.k === b.vtThem.k && x.n === b.vtThem.n && x.g === b.vtThem.g); if (i < 0) fail(409, 'Dòng này vừa đổi, mở lại giúp em.'); const x = w.them.splice(i, 1)[0], n = clean(b.vtThem.ten || x.n, 120), v = w.ds.find(y => y.k === x.k); v.d.push({ n, g: x.g, dv: clean(b.vtThem.dv, 12), gc: '' }); await kvSet(env, 'bg_vt_web', w); }
      if (b.vtGoc) await env.DB.prepare("DELETE FROM kv WHERE k='bg_vt'").run();
      else if (b.vt) {
        const ds = VT_DEF.map(v => { const x = [].concat(b.vt).find(y => y && y.k === v.k), cu = { k: v.k, t: v.t, vat: v.vat || 0, gc: v.gc }; if (!x) fail(400, 'Thiếu nhóm ' + v.t + '.'); return Object.assign(cu, { d: [].concat(x.d || []).slice(0, 60).map(r => { const o = { n: clean(r.n, 120), g: Math.round(+r.g || 0), dv: clean(r.dv, 12), gc: clean(r.gc, 200) }; if (!o.n || !(o.g > 0 && o.g < 1e9)) fail(400, v.t + ': dòng "' + (o.n || '(trống)') + '" chưa có giá.'); return o; }) }); });
        await kvSet(env, 'bg_vt', { ngay: vn(now()).slice(0, 10).split('-').reverse().join('/'), ds, sua: 1 });
      }
      return { cfg: await cfgOf(env), vt: await vtOf(env), dong: web };
    }
  };
}
