// Đặt VPP (23/12, app 4.30.0): cả siêu thị gom chung 1 đơn văn phòng phẩm, quản lý / thủ quỹ chốt → xuất Excel gửi nhà cung cấp (public/vpp.js), nhận hàng → nhập chi vào Quỹ ST.
// Bảng D1 (migration 0018): vpp_sp (danh mục, dm = tối đa/tháng), vpp_don, vpp_ct; vpp_anh (0022, 4.42.0: hình từng món). Cài đặt kv vpp_cfg {tong: tối đa đồng/tháng, ncc, dt, nhan}. Danh mục nạp từ Sheet "1896 - VPP - THU CHI" › VPP Mới (chỉ đọc).
import { Ctx, nowInfo_ } from './gas/core.js';
import * as google from './google.js';
import { tienT } from './quyst.js';

const FILE = '1896 - VPP - THU CHI', TAB = 'VPP Mới';
const ANH = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/;
const now = () => Date.now();
const clean = (s, n) => String(s == null ? '' : s).normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, n || 120);
const key = s => clean(s, 200).toLowerCase();
const num = s => Math.round(+String(s == null ? '' : s).replace(/[^\d-]/g, '')) || 0;
const vn = ms => new Date(ms + 7 * 3600e3).toISOString();
const gio = ms => vn(ms).slice(11, 16) + ' ' + vn(ms).slice(8, 10) + '/' + vn(ms).slice(5, 7);

/** Đọc bảng báo giá: dòng có STT số + tên = món; dòng chỉ có chữ ở cột A = tên nhóm → {ncc, dt, nhan, sp:[{nhom,ten,dvt,gia}]} */
export function docBang(V) {
  const o = { ncc: '', dt: '', nhan: '', sp: [] }; let nhom = '', dau = V.findIndex(r => key(r[0]) === 'stt');
  if (dau < 0) return o;
  V.slice(0, dau).forEach(r => r.forEach(c => { const s = clean(c, 200); if (/^địa chỉ nhận\s*:/i.test(s)) o.nhan = s.replace(/^[^:]*:\s*/, ''); else if (/^địa chỉ\s*:/i.test(s)) o.ncc = s.replace(/^[^:]*:\s*/, ''); else if (/^đt\s*:/i.test(s)) o.dt = s.replace(/^[^:]*:\s*/, ''); }));
  const co = new Set();
  V.slice(dau + 1).forEach(r => {
    const a = clean(r[0]), ten = clean(r[1], 160);
    if (/^\d+$/.test(a) && ten) { if (!co.has(key(ten))) { co.add(key(ten)); o.sp.push({ nhom, ten, dvt: clean(r[2], 20), gia: num(r[3]) }); } }
    else if (a && !ten && !/^\d+$/.test(a)) nhom = a;
  });
  return o;
}

export function vppRoutes(H) {
  const { session, body, kvGet, kvSet, notify, fail, ADMIN_SHOW } = H;
  const all = async (env, sql, ...a) => (await env.DB.prepare(sql).bind(...a).all()).results || [];
  const one = (env, sql, ...a) => env.DB.prepare(sql).bind(...a).first();
  const cfgOf = async env => Object.assign({ tong: 0, ncc: '', dt: '', nhan: '' }, (await kvGet(env, 'vpp_cfg')) || {});
  const tqOf = async env => ((await kvGet(env, 'qst_cfg')) || {}).tq || '';
  async function ctx(env, req, need) {
    const s = await session(env, req), me = s.role === 'admin' ? ADMIN_SHOW : s.name, tq = await tqOf(env), P = { s, me, ql: s.level >= 2, tq };
    P.chot = P.ql || !!tq && (s.role === 'admin' ? 'ADMIN' : s.name) === tq;
    if (need === 'chot' && !P.chot) fail(403, 'Chỉ quản lý hoặc thủ quỹ chốt được đơn.');
    if (need === 'ql' && !P.ql) fail(403, 'Chỉ quản lý dùng được mục này.');
    return P;
  }
  /** Tin cho QL + thủ quỹ (bỏ người vừa bấm) */
  async function bao(env, P, title, text, id) {
    const st = (await all(env, 'SELECT name FROM acct WHERE role>=2')).map(x => x.name).concat(((await kvGet(env, 'tk_ql')) || []).map(x => String(x.n)), P.tq && P.tq !== 'ADMIN' ? [P.tq] : []);
    try { await notify(env, { kind: 'qst', title, body: text, url: '/#vpp' + (id ? '=' + id : ''), admin: P.s.role !== 'admin', staff: st.filter((n, i) => n !== P.s.name && st.indexOf(n) === i), force: true }); } catch (e) { console.warn('vpp notify', e && e.message); }
  }
  async function gom(env) {
    let d = await one(env, "SELECT * FROM vpp_don WHERE st='gom'"); if (d) return d;
    await env.DB.prepare("INSERT OR IGNORE INTO vpp_don(id,st,tao) VALUES(?,'gom',?)").bind('V' + now().toString(36).toUpperCase(), now()).run();
    return one(env, "SELECT * FROM vpp_don WHERE st='gom'");
  }
  /** Đã đặt trong tháng (đơn đã chốt, chưa huỷ): {tien, sp:{id: số lượng}} */
  async function dung(env, ky) {
    const r = await all(env, "SELECT c.sp, SUM(c.sl) sl, SUM(c.sl*c.gia) t FROM vpp_ct c JOIN vpp_don d ON d.id=c.don WHERE d.ky=? AND d.st IN ('dat','xong') GROUP BY c.sp", ky), o = { tien: 0, sp: {} };
    r.forEach(x => { o.tien += x.t; o.sp[x.sp] = x.sl; }); return o;
  }
  const ctGom = (env, id) => all(env, 'SELECT c.sp, c.sl, c.by_, c.at, s.gia, s.dm, s.ten, s.dvt, s.nhom, s.tt, s.an FROM vpp_ct c JOIN vpp_sp s ON s.id=c.sp WHERE c.don=? AND c.sl>0 ORDER BY s.tt, s.id', id);
  const tongOf = l => l.reduce((a, c) => a + c.sl * c.gia, 0);
  const donV = d => ({ id: d.id, ky: d.ky, st: d.st, tong: d.tong, nhan: d.nhan, dat: d.dat, dat_by: d.dat_by, xong: d.xong, xong_by: d.xong_by, ghi: d.ghi });
  async function state(env, P) {
    const ky = nowInfo_().date.slice(0, 7), g = await gom(env), l = await ctGom(env, g.id);
    return {
      ky, me: P.me, ql: P.ql, chot: P.chot, cfg: await cfgOf(env), don: { id: g.id, ct: l.map(c => ({ sp: c.sp, sl: c.sl, by: c.by_, at: c.at })) }, dung: await dung(env, ky),
      sp: await all(env, 'SELECT s.id,s.nhom,s.ten,s.dvt,s.gia,s.dm,s.an,a.k anh FROM vpp_sp s LEFT JOIN vpp_anh a ON a.sp=s.id ORDER BY s.tt,s.id'), cu: (await all(env, "SELECT * FROM vpp_don WHERE st!='gom' ORDER BY dat DESC LIMIT 18")).map(donV)
    };
  }

  return {
    /** Số nhỏ cho ô Đặt VPP: đang gom mấy món, mấy đơn chờ giao */
    _mini: async env => { const r = await one(env, "SELECT (SELECT COUNT(*) FROM vpp_ct c JOIN vpp_don d ON d.id=c.don WHERE d.st='gom' AND c.sl>0) g, (SELECT COUNT(*) FROM vpp_don WHERE st='dat') c"); return r && (r.g || r.c) ? r : null; },

    'GET /api/vpp': async (env, req) => state(env, await ctx(env, req)),
    'GET /api/vpp/don': async (env, req, url) => {
      const P = await ctx(env, req), d = await one(env, 'SELECT * FROM vpp_don WHERE id=?', url.searchParams.get('id') || ''); if (!d || d.st === 'gom') fail(404, 'Không thấy đơn này.');
      return Object.assign(donV(d), { chot: P.chot, cfg: await cfgOf(env), ls: d.ls.split('\n').filter(Boolean), ct: await all(env, 'SELECT c.sp,c.ten,c.dvt,c.gia,c.nhom,c.sl,c.nhan,c.by_,a.k anh FROM vpp_ct c LEFT JOIN vpp_anh a ON a.sp=c.sp WHERE c.don=? AND c.sl>0 ORDER BY c.tt,c.sp', d.id) });
    },
    /** Đặt số lượng 1 món trong đơn đang gom: {sp, sl, cu} (cu = số đang thấy trên máy; người khác vừa đổi thì báo lại). Vượt định mức thì chặn */
    'POST /api/vpp/sl': async (env, req) => {
      const P = await ctx(env, req), b = await body(req), sl = Math.round(Number(b.sl)), sp = await one(env, 'SELECT * FROM vpp_sp WHERE id=?', +b.sp || 0);
      if (!sp) fail(404, 'Món này không còn trong danh mục.'); if (!(sl >= 0 && sl <= 9999)) fail(400, 'Số lượng chưa đúng.');
      const ky = nowInfo_().date.slice(0, 7), g = await gom(env), l = await ctGom(env, g.id), c = l.find(x => x.sp === sp.id), cu = c ? c.sl : 0, C = await cfgOf(env), D = await dung(env, ky);
      if (b.cu != null && +b.cu !== cu) fail(409, (c ? c.by_ : 'Người khác') + ' vừa đổi ' + sp.ten + ' thành ' + cu + '.');
      if (sl > cu) {
        if (sp.an) fail(400, 'Món này đang tạm ẩn, không đặt được.');
        const d = D.sp[sp.id] || 0, t = D.tien + tongOf(l) + (sl - cu) * sp.gia;
        if (sp.dm && d + sl > sp.dm) fail(400, sp.ten + ' tối đa ' + sp.dm + ' ' + sp.dvt.toLowerCase() + '/tháng' + (d ? ', tháng này đã đặt ' + d : '') + '.');
        if (C.tong && t > C.tong) fail(400, 'Vượt định mức tháng ' + tienT(C.tong) + ' (thành ' + tienT(t) + ').');
      }
      await env.DB.prepare('INSERT INTO vpp_ct(don,sp,sl,by_,at) VALUES(?,?,?,?,?) ON CONFLICT(don,sp) DO UPDATE SET sl=excluded.sl, by_=excluded.by_, at=excluded.at').bind(g.id, sp.id, sl, P.me, now()).run();
      return { sp: sp.id, sl, by: P.me };
    },
    /** Chốt đơn: {id, tong (số đang thấy), ghi} → chép tên, giá vào đơn; trả đơn để xuất Excel */
    'POST /api/vpp/chot': async (env, req) => {
      const P = await ctx(env, req, 'chot'), b = await body(req), ky = nowInfo_().date.slice(0, 7), g = await gom(env), l = await ctGom(env, g.id), tong = tongOf(l), C = await cfgOf(env), D = await dung(env, ky);
      if (!l.length) fail(400, 'Đơn chưa có món nào.');
      if (b.id !== g.id || +b.tong !== tong) fail(409, 'Đơn vừa thay đổi, xem lại rồi chốt.');
      if (C.tong && D.tien + tong > C.tong) fail(400, 'Đơn vượt định mức tháng ' + tienT(C.tong) + ', bớt món hoặc tăng định mức.');
      const qua = l.filter(c => c.dm && (D.sp[c.sp] || 0) + c.sl > c.dm); if (qua.length) fail(400, 'Vượt định mức: ' + qua.map(c => c.ten + ' (tối đa ' + c.dm + ')').join(', ') + '.');
      const at = now(), DB = env.DB, q = [DB.prepare("UPDATE vpp_don SET st='dat',ky=?,tong=?,dat=?,dat_by=?,ghi=?,ls=? WHERE id=? AND st='gom'").bind(ky, tong, at, P.me, clean(b.ghi, 200), gio(at) + ' ' + P.me + ' chốt đơn ' + tienT(tong), g.id), DB.prepare('DELETE FROM vpp_ct WHERE don=? AND sl<=0').bind(g.id)];
      l.forEach(c => q.push(DB.prepare('UPDATE vpp_ct SET ten=?,dvt=?,gia=?,nhom=?,tt=? WHERE don=? AND sp=?').bind(c.ten, c.dvt, c.gia, c.nhom, c.tt, g.id, c.sp)));
      if (!(await DB.batch(q))[0].meta.changes) fail(409, 'Đơn vừa được người khác chốt.');
      await bao(env, P, 'Đã chốt đơn VPP ' + tienT(tong), P.me + ' chốt ' + l.length + ' món. Mở để xem hoặc tải file Excel.', g.id);
      return { id: g.id };
    },
    /** Đơn đã chốt: a = nhan {ct:[{sp, nhan}], ghi} · molai (gom tiếp) · huy {ly} */
    'POST /api/vpp/act': async (env, req) => {
      const P = await ctx(env, req), b = await body(req), d = await one(env, 'SELECT * FROM vpp_don WHERE id=?', String(b.id || '')), DB = env.DB, at = now();
      if (!d || d.st !== 'dat') fail(409, 'Đơn này đã đổi trạng thái, tải lại nhé.');
      const ls = s => d.ls + '\n' + gio(at) + ' ' + P.me + ' ' + s;
      if (b.a === 'nhan') {
        const l = await all(env, 'SELECT * FROM vpp_ct WHERE don=? AND sl>0', d.id), M = {}; [].concat(b.ct || []).forEach(x => M[x.sp] = x.nhan);
        l.forEach(c => { const n = c.sp in M ? Math.round(Number(M[c.sp])) : c.sl; if (!(n >= 0 && n <= 9999)) fail(400, 'Số nhận của ' + c.ten + ' chưa đúng.'); c.n = n; });
        const lech = l.filter(c => c.n !== c.sl), ghi = clean(b.ghi, 200), t = l.reduce((a, c) => a + c.n * c.gia, 0);
        const r = await DB.batch([DB.prepare("UPDATE vpp_don SET st='xong',nhan=?,xong=?,xong_by=?,ls=? WHERE id=? AND st='dat'").bind(t, at, P.me, ls('nhận hàng, ' + (lech.length ? 'lệch ' + lech.map(c => c.ten + ' ' + c.n + '/' + c.sl).join(', ') : 'đủ') + (ghi ? '. ' + ghi : '')), d.id)].concat(l.map(c => DB.prepare('UPDATE vpp_ct SET nhan=? WHERE don=? AND sp=?').bind(c.n, d.id, c.sp))));
        if (!r[0].meta.changes) fail(409, 'Đơn này vừa được người khác xác nhận.');
        await bao(env, P, 'Đã nhận VPP ' + tienT(t) + (lech.length ? ', lệch ' + lech.length + ' món' : ', đủ hàng'), P.me + ' nhận' + (lech.length ? ': ' + lech.slice(0, 6).map(c => c.ten + ' ' + c.n + '/' + c.sl).join(', ') : '') + '. Có hoá đơn thì nhập khoản chi vào Quỹ ST.', d.id);
        return { tong: t };
      }
      if (!P.chot) fail(403, 'Chỉ quản lý hoặc thủ quỹ sửa được đơn đã chốt.');
      if (b.a === 'huy') {
        const ly = clean(b.ly, 200); if (ly.length < 3) fail(400, 'Ghi lý do huỷ.');
        await DB.prepare("UPDATE vpp_don SET st='huy',xong=?,xong_by=?,ls=? WHERE id=? AND st='dat'").bind(at, P.me, ls('huỷ đơn: ' + ly), d.id).run(); return { ok: true };
      }
      if (b.a === 'molai') {
        const g = await gom(env); if ((await ctGom(env, g.id)).length) fail(400, 'Đang có đơn khác gom dở, chốt đơn đó trước rồi mới mở lại đơn này.');
        await DB.batch([DB.prepare('DELETE FROM vpp_ct WHERE don=?').bind(g.id), DB.prepare("DELETE FROM vpp_don WHERE id=? AND st='gom'").bind(g.id), DB.prepare("UPDATE vpp_don SET st='gom',ky='',dat=0,dat_by='',ls=? WHERE id=? AND st='dat'").bind(ls('mở lại để sửa'), d.id)]);
        return { ok: true };
      }
      fail(400, 'Thao tác không hợp lệ.');
    },
    /** Thêm / sửa món: {id?, nhom, ten, dvt, gia, dm, an} · chỉ đổi định mức: {id, dm} */
    'POST /api/vpp/sp': async (env, req) => {
      await ctx(env, req, 'ql'); const b = await body(req);
      if (b.id && !('ten' in b)) { const n = Math.round(Number(b.dm)); if (!(n >= 0 && n <= 9999)) fail(400, 'Định mức chưa đúng.'); await env.DB.prepare('UPDATE vpp_sp SET dm=? WHERE id=?').bind(n, +b.id).run(); return { id: +b.id, dm: n }; }
      const ten = clean(b.ten, 160), gia = Math.round(Number(b.gia)), dm = Math.round(Number(b.dm || 0)), nhom = clean(b.nhom, 80), id = +b.id || 0;
      if (ten.length < 2) fail(400, 'Ghi tên món.'); if (!(gia >= 0 && gia <= 1e8)) fail(400, 'Đơn giá chưa đúng.'); if (!(dm >= 0 && dm <= 9999)) fail(400, 'Định mức chưa đúng.');
      if ((await all(env, 'SELECT id,ten FROM vpp_sp')).some(x => key(x.ten) === key(ten) && x.id !== id)) fail(400, 'Danh mục đã có món này.');
      if (id) { await env.DB.prepare('UPDATE vpp_sp SET nhom=?,ten=?,dvt=?,gia=?,dm=?,an=? WHERE id=?').bind(nhom, ten, clean(b.dvt, 20), gia, dm, b.an ? 1 : 0, id).run(); return { id }; }
      const tt = ((await one(env, 'SELECT MAX(tt) m FROM vpp_sp WHERE nhom=?', nhom)) || {}).m || ((await one(env, 'SELECT MAX(tt) m FROM vpp_sp')) || {}).m || 0;
      return { id: (await env.DB.prepare('INSERT INTO vpp_sp(nhom,ten,dvt,gia,dm,tt) VALUES(?,?,?,?,?,?)').bind(nhom, ten, clean(b.dvt, 20), gia, dm, tt).run()).meta.last_row_id };
    },
    /** Hình 1 món (thẻ img không gửi được phiên đăng nhập → đường dẫn theo mã ngẫu nhiên): ?k=<mã> · &l=1 hình lớn */
    'GET /api/vpp/anh': async (env, req, url) => {
      const l = url.searchParams.get('l') ? 'lon' : 'nho', r = await one(env, 'SELECT ' + l + ' d FROM vpp_anh WHERE k=?', url.searchParams.get('k') || ''), m = r && ANH.exec(r.d);
      if (!m) return new Response('', { status: 404, headers: { 'cache-control': 'no-store' } });
      return new Response(Uint8Array.from(atob(m[2]), c => c.charCodeAt(0)), { headers: { 'content-type': m[1], 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' } });
    },
    /** Đổi hình 1 món: {sp, nho, lon} (data URL) · bỏ hình: {sp, xoa:1} */
    'POST /api/vpp/anh': async (env, req) => {
      const P = await ctx(env, req, 'ql'), b = await body(req), sp = +b.sp || 0;
      if (!(await one(env, 'SELECT id FROM vpp_sp WHERE id=?', sp))) fail(404, 'Món này không còn trong danh mục.');
      if (b.xoa) { await env.DB.prepare('DELETE FROM vpp_anh WHERE sp=?').bind(sp).run(); return { sp, anh: null }; }
      const nho = String(b.nho || ''), lon = String(b.lon || '');
      if (!ANH.test(nho) || !ANH.test(lon)) fail(400, 'File không phải ảnh hợp lệ.'); if (nho.length > 120000 || lon.length > 900000) fail(400, 'Ảnh quá lớn.');
      const k = crypto.randomUUID().replace(/-/g, '').slice(0, 16);
      await env.DB.prepare('INSERT INTO vpp_anh(sp,k,nho,lon,at,by_) VALUES(?,?,?,?,?,?) ON CONFLICT(sp) DO UPDATE SET k=excluded.k, nho=excluded.nho, lon=excluded.lon, at=excluded.at, by_=excluded.by_').bind(sp, k, nho, lon, now(), P.me).run();
      return { sp, anh: k };
    },
    /** Nạp / cập nhật danh mục + giá từ Sheet (giữ nguyên định mức và món tự thêm) */
    'POST /api/vpp/nap': async (env, req) => {
      await ctx(env, req, 'ql'); const G = new Ctx(env);
      const f = await (await google.gfetch(G, 'https://www.googleapis.com/drive/v3/files?orderBy=modifiedTime%20desc&fields=files(id)&q=' + encodeURIComponent("name='" + FILE + "' and mimeType='application/vnd.google-apps.spreadsheet' and trashed=false"))).json();
      if (!f.files || !f.files.length) fail(404, 'Không thấy file "' + FILE + '" trên Drive.');
      const B = docBang(await google.sheetValues(G, f.files[0].id, "'" + TAB + "'!A1:F600")); if (!B.sp.length) fail(400, 'Không đọc được bảng giá ở tab "' + TAB + '".');
      const cu = {}; (await all(env, 'SELECT * FROM vpp_sp')).forEach(x => cu[key(x.ten)] = x);
      let moi = 0, gia = 0; const D = env.DB, q = B.sp.map((x, i) => { const c = cu[key(x.ten)]; if (c) { if (c.gia !== x.gia) gia++; return D.prepare('UPDATE vpp_sp SET nhom=?,dvt=?,gia=?,tt=? WHERE id=?').bind(x.nhom, x.dvt, x.gia, i + 1, c.id); } moi++; return D.prepare('INSERT INTO vpp_sp(nhom,ten,dvt,gia,tt) VALUES(?,?,?,?,?)').bind(x.nhom, x.ten, x.dvt, x.gia, i + 1); });
      for (let i = 0; i < q.length; i += 80) await D.batch(q.slice(i, i + 80));
      const C = (await kvGet(env, 'vpp_cfg')) || {}; ['ncc', 'dt', 'nhan'].forEach(k => { if (!C[k] && B[k]) C[k] = B[k]; }); await kvSet(env, 'vpp_cfg', C);
      const co = new Set(B.sp.map(x => key(x.ten)));
      return { n: B.sp.length, moi, gia, thua: Object.keys(cu).filter(k => !co.has(k)).map(k => cu[k].ten) };
    },
    'POST /api/vpp/cfg': async (env, req) => {
      await ctx(env, req, 'ql'); const b = await body(req), C = (await kvGet(env, 'vpp_cfg')) || {};
      if ('tong' in b) { const t = Math.round(Number(b.tong)); if (!(t >= 0 && t <= 1e9)) fail(400, 'Định mức chưa đúng.'); C.tong = t; }
      ['ncc', 'dt', 'nhan'].forEach(k => { if (k in b) C[k] = clean(b[k], 200); });
      await kvSet(env, 'vpp_cfg', C); return { ok: true };
    }
  };
}
