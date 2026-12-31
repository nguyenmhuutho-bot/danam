// Báo cáo ngày Truyền thông Tết (4.119.0, 31/12, anh duyệt): 17:00 mỗi ngày app ghi số vào dòng siêu thị mình trên sheet của Vùng; quản lý xem, sửa theo ngày ở CV Vùng › Truyền thông Tết.
// kv bct_cfg {l: link chứa mục này trong cvv_cfg, s: mã sheet, trang, a, b: ngày đầu, cuối} (chỉ trong D1) · kv bct {N: {ngày: {sua: {ô: số anh sửa trước giờ}, ghi: {rs, lv: số app vừa ghi, còn thì app tự tăng}, at, loi, bao, sua1: có quyền sửa}}}
// Chỉ điền ô đang TRỐNG. Roadshow, livestream báo thêm sau 17:00 thì tự tăng, trừ khi có người đã sửa ô đó.
import { Ctx, nowInfo_, addDays_ } from './gas/core.js';
import * as google from './google.js';
import { fold, cot } from './cvvung.js';
import { xongBan } from './rsd.js';

const MA = '1896', GIO = 1020, SH = 'https://sheets.googleapis.com/v4/spreadsheets/', HT = ['Hoàn Tất', 'Chưa Hoàn Tất'];
/** [khoá, tên, tên cột trên sheet, mặc định, cột chỉ tiêu] — rs, lv lấy số đã báo cáo trong app */
export const O = [['std', 'Standee', /^standee$/, HT[0]], ['ph', 'Phướn', /^phuon$/, HT[0]], ['rs', 'Roadshow độc lập', /^roadshow doc lap/, null, /^chi tieu roadshow/], ['mxh', 'MXH', /^mxh bai/, 5, /^chi tieu mxh/], ['lv', 'Livestream', /^livestream lan/, null, /^chi tieu live/], ['tr', 'Tờ rơi', /^sl to roi/, 0], ['phi', 'MXH có phí', /^mxh co phi/, 1500000]];
const chuO = k => k === 'std' || k === 'ph', dm = d => d.slice(8, 10) + '/' + d.slice(5, 7), dot = n => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
const doc1 = (k, s) => { s = String(s == null ? '' : s).normalize('NFC').trim(); if (chuO(k) || !s) return s; return /^[\d.,\s]+(đ|₫)?$/.test(s) ? +s.replace(/\D/g, '') : s; };
/** Dòng của mình trong ngày d → {r, c: {ô: cột}, v: {ô: số}, ct: {ô: chỉ tiêu}, tt} */
export function timO(V, d) {
  const h = V.findIndex(r => { const f = (r || []).map(fold); return f.includes('ngay') && f.includes('ma sieu thi'); }); if (h < 0) return null;
  const H = V[h].map(fold), at = re => H.findIndex(x => re.test(x)), cd = H.indexOf('ngay'), cm = H.indexOf('ma sieu thi'), n = d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4);
  const r = V.findIndex((x, i) => i > h && String((x || [])[cd]).trim() === n && String(x[cm]).trim() === MA); if (r < 0) return null;
  const o = { r, c: {}, v: {}, ct: {}, tt: String(V[r][at(/^tinh trang/)] || '') };
  for (const [k, , re, , ct] of O) { const c = at(re); if (c < 0) return null; o.c[k] = c; o.v[k] = doc1(k, V[r][c]); if (ct) o.ct[k] = +V[r][at(ct)] || 0; }
  return o;
}

export function bctRoutes({ session, body, kvGet, kvSet, fail, toQL, ADMIN_SHOW }) {
  const now = () => Date.now(), ten = t => "'" + t.replace(/'/g, "''") + "'", gj = async (G, u, o) => (await google.gfetch(G, u, o)).json();
  const loiG = e => { if (/Google (401|403|404)/.test(e.message)) fail(409, 'Vùng chưa mở quyền sửa sheet này cho tài khoản Google của app. Bấm Mở sheet để điền.'); throw e; };
  const cfgOf = async env => { const c = await kvGet(env, 'bct_cfg'); return c && c.s ? c : null; }, layN = async env => (await kvGet(env, 'bct')) || { N: {} };
  async function luu(env, d, f) { const B = await layN(env); f(B.N[d] = B.N[d] || {}); await kvSet(env, 'bct', B); }   // đọc lại ngay trước khi ghi
  /** Số đã báo cáo trong app: roadshow tính từng bạn đã xong, livestream tính phiên PG đã gửi báo cáo */
  async function dem(env, d) {
    const [R, L] = await env.DB.batch([env.DB.prepare("SELECT d FROM tr_doc WHERE col='roadshow' AND d IS NOT NULL AND json_extract(d,'$.date')=?").bind(d), env.DB.prepare('SELECT COUNT(*) n FROM lv WHERE day=? AND at>0').bind(d)]);
    return { rs: R.results.map(x => JSON.parse(x.d)).reduce((s, x) => s + (x.dl ? (x.staffIds || []).filter(i => xongBan(x, i)).length : x.status === 'xong' ? (x.staffIds || []).length || 1 : 0), 0), lv: L.results[0].n };
  }
  async function dong(G, c, d) {
    const j = await gj(G, SH + c.s + '/values/' + encodeURIComponent(ten(c.trang) + '!A1:Z3000')).catch(loiG), x = timO(j.values || [], d);
    if (!x) fail(409, 'Không thấy dòng ' + MA + ' ngày ' + dm(d) + ' trên sheet, hoặc Vùng vừa đổi tên cột. Bấm Mở sheet để xem.'); return x;
  }
  async function ghi(env, G, c, d, x, V, by) {
    const K = Object.keys(V); if (!K.length) return;
    await gj(G, SH + c.s + '/values:batchUpdate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ valueInputOption: 'RAW', data: K.map(k => ({ range: ten(c.trang) + '!' + cot(x.c[k]) + (x.r + 1), values: [[V[k]]] })) }) }).catch(loiG);
    const at = now(); await kvSet(env, 'cvv_ls', K.map(k => ({ at, by, t: 'Báo cáo Tết ' + dm(d), h: O.find(o => o[0] === k)[1], cu: String(x.v[k]), v: String(V[k]) })).concat((await kvGet(env, 'cvv_ls')) || []).slice(0, 100));
  }
  /** Lượt tự động của 1 ngày: lần đầu điền các ô trống, các lần sau chỉ tăng roadshow, livestream */
  async function chay(env, d) {
    const c = await cfgOf(env); if (!c || !(d >= c.a && d <= c.b)) return {};
    try {
      const n = (await layN(env)).N[d] || {}, G = new Ctx(env), [m, S, x] = await Promise.all([gj(G, 'https://www.googleapis.com/drive/v3/files/' + c.s + '?supportsAllDrives=true&fields=capabilities(canEdit)').catch(loiG), dem(env, d), dong(G, c, d)]), V = {}, g = {}, sua = n.sua || {};
      if (!n.at) O.forEach(([k, , , md]) => { if (x.v[k] !== '') return; const tay = sua[k] !== undefined; V[k] = tay ? sua[k] : md == null ? S[k] : md; if (md == null && !tay) g[k] = V[k]; });
      else for (const k of Object.keys(n.ghi || {})) { if (x.v[k] !== n.ghi[k]) continue; g[k] = Math.max(S[k], n.ghi[k]); if (S[k] > n.ghi[k]) V[k] = S[k]; }   // ô khác số app ghi = đã có người sửa: thôi tự tăng
      await ghi(env, G, c, d, x, V, 'App');
      await luu(env, d, y => { y.ghi = g; y.at = y.at || now(); y.sua1 = m.capabilities && m.capabilities.canEdit ? 1 : 0; delete y.sua; delete y.loi; });
      if (!n.at && Object.keys(V).length) {
        const s = Object.assign({}, x.v, V), thieu = O.filter(o => o[4] && s[o[0]] < x.ct[o[0]]).map(o => o[1] + ' ' + s[o[0]] + '/' + x.ct[o[0]]);
        await toQL(env, { kind: 'vtb', title: 'Đã báo cáo Truyền thông Tết ' + dm(d) + (thieu.length ? ', chưa đạt chỉ tiêu' : ''), body: O.slice(2).map(o => o[1] + ' ' + (o[0] === 'phi' ? dot(s.phi) + 'đ' : s[o[0]])).join(' · ') + (thieu.length ? '\nChưa đạt: ' + thieu.join(', ') + '. Có báo cáo thêm thì app tự tăng số.' : ''), url: '/#vtb=cv' });
      }
      return { V };
    } catch (e) {
      const loi = String(e.message || e).slice(0, 200), bao = nowInfo_().min >= GIO + 10; let moi = 0; await luu(env, d, y => { y.loi = loi; if (bao && !y.at && !y.bao) { y.bao = now(); moi = 1; } });
      if (moi) await toQL(env, { kind: 'vtb', title: 'Chưa ghi được báo cáo Truyền thông Tết ' + dm(d), body: loi, url: '/#vtb=cv' }); return { loi };
    }
  }
  async function xem(env, c, d) {
    const G = new Ctx(env), t = nowInfo_(), [B, S, x] = await Promise.all([layN(env), dem(env, d), dong(G, c, d)]), n = B.N[d] || {}, sua = n.sua || {}, cho = !n.at && (d > t.date || d === t.date && t.min < GIO);
    return { d, a: c.a, b: c.b, nay: t.date, u: 'https://docs.google.com/spreadsheets/d/' + c.s + '/edit', tt: x.tt, cho, at: n.at || 0, loi: n.loi || '', o: O.map(([k, ten, , md]) => { const tr = x.v[k] === '', tay = tr && sua[k] !== undefined; return { k, ten, cu: x.v[k], v: !tr ? x.v[k] : tay ? sua[k] : md == null ? (d > t.date ? '' : S[k]) : md, st: !tr ? 'sheet' : tay ? 'sua' : 'md', ct: x.ct[k] || 0, app: md == null ? S[k] : undefined, tu: (n.ghi || {})[k] !== undefined && n.ghi[k] === x.v[k] ? 1 : 0 }; }) };
  }
  const cua = async (env, d) => { const c = await cfgOf(env); if (!c) fail(404, 'Chưa cài sheet báo cáo.'); if (!/^\d{4}-\d\d-\d\d$/.test(d || '') || d < c.a || d > c.b) fail(400, 'Ngày này không nằm trong đợt báo cáo.'); return c; };
  return {
    _chay: chay,
    _info: async env => { const c = await cfgOf(env); return c ? { l: c.l, a: c.a, b: c.b } : null; },
    /** 5 phút/lần, chỉ gọi Google khi có việc: tới 17:00 mà chưa ghi, hoặc có thêm báo cáo (cả của hôm qua báo trễ) */
    _cron: async env => {
      const c = await cfgOf(env), t = nowInfo_(); if (!c) return; const B = await layN(env);
      for (const d of [addDays_(t.date, -1), t.date]) {
        if (d < c.a || d > c.b) continue; const n = B.N[d] || {};
        if (!n.at) { if (d !== t.date || t.min < GIO) continue; } else { if (!Object.keys(n.ghi || {}).length) continue; const S = await dem(env, d); if (!Object.keys(n.ghi).some(k => S[k] > n.ghi[k])) continue; }
        const k = env.TU ? ((await kvGet(env, 'line_sec')) || {}).k : ''; if (!k) { await chay(env, d); continue; }
        const r = await env.TU.fetch(new Request('https://trong/api/bct/trong?d=' + d, { method: 'POST', headers: { 'X-Trong': k } })); if (!r.ok) throw new Error('bct ' + r.status + ' ' + (await r.text()).slice(0, 150));
      }
    },
    'POST /api/bct/trong': async (env, req) => { const k = ((await kvGet(env, 'line_sec')) || {}).k; if (!k || req.headers.get('X-Trong') !== k) fail(403, 'Sai mã.'); return chay(env, new URL(req.url).searchParams.get('d')); },
    'GET /api/bct': async (env, req, url) => { await session(env, req, 2); const d = url.searchParams.get('d'); return xem(env, await cua(env, d), d); },
    /** {d, o: [{k, cu, v}]} cu = số trên sheet lúc mở. Ô trống và chưa tới 17:00 thì cất lại chờ ghi, còn lại ghi luôn */
    'POST /api/bct': async (env, req) => {
      const s = await session(env, req, 2), b = await body(req), d = String(b.d || ''), c = await cua(env, d), t = nowInfo_(), V = {}, cat = {};
      const L = (Array.isArray(b.o) ? b.o : []).map(y => { const o = O.find(z => z[0] === y.k); if (!o) fail(400, 'Ô không hợp lệ.'); if (chuO(y.k) ? HT.indexOf(y.v) < 0 : !Number.isInteger(y.v) || y.v < 0 || y.v > 1e9) fail(400, o[1] + ': ' + (chuO(y.k) ? 'chọn Hoàn Tất hoặc Chưa Hoàn Tất.' : 'nhập số, không phát sinh thì nhập 0.')); return y; }); if (!L.length) fail(400, 'Chưa sửa ô nào.');
      const G = new Ctx(env), n = (await layN(env)).N[d] || {}, x = await dong(G, c, d), cho = !n.at && (d > t.date || d === t.date && t.min < GIO);
      L.forEach(y => { if (x.v[y.k] !== y.cu && x.v[y.k] !== y.v) fail(409, 'Ô ' + O.find(z => z[0] === y.k)[1] + ' trên sheet vừa đổi thành "' + (x.v[y.k] === '' ? 'trống' : x.v[y.k]) + '". Mở lại rồi sửa tiếp.'); (cho && x.v[y.k] === '' ? cat : V)[y.k] = y.v; });
      await ghi(env, G, c, d, x, V, s.role === 'admin' ? ADMIN_SHOW : s.name);
      await luu(env, d, y => { y.sua = Object.assign(y.sua || {}, cat); Object.keys(V).forEach(k => { delete y.sua[k]; if (y.ghi) delete y.ghi[k]; }); });
      return Object.assign(await xem(env, c, d), { da: Object.keys(V).length });
    }
  };
}
