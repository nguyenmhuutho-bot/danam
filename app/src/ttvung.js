// Ảnh truyền thông gửi Vùng (4.112.0, 30/12, anh yêu cầu): 18:00 mỗi ngày: chụp màn hình bài Fanpage mới, gom ảnh Share sáng, chiều của các bạn (anh chốt 30/12: không lấy TikTok); tất cả vào thư mục ngày "dd/MM" trên Drive của Vùng.
// kv ttv_cfg {f: mã thư mục, tu: chỉ lấy bài đăng từ lúc này} (link thư mục chỉ nằm trong D1) · kv ttv {bai: {id: {at, st: 0 chờ | 1 ảnh chụp | 2 ảnh gốc của bài, n lần hỏng}}, d ngày, da số ảnh đã gửi, tong, loi, bao}
// Roadshow (anh yêu cầu 30/12): ảnh roadshow, Strava ở Tờ rơi › Roadshow từ ngày rsTu → thư mục rs/dd/MM. kv ttv_cfg thêm {rs, rsTu 'yyyy-MM-dd'} · kv ttv_rs {da: {mã ảnh: lúc gửi}, loi}
// Livestream PG (anh yêu cầu 31/12): 2 hình báo cáo mỗi phiên (bảng lv) từ ngày lvTu → thư mục lv/dd/MM. kv ttv_cfg thêm {lv, lvTu} · sổ kv ttv_lv như ttv_rs
// Chụp bằng Worker chup58250 (binding CHUP, app/chup). Trùng ảnh: nhìn TÊN file trong thư mục ngày, nên chạy lại bao nhiêu lần cũng không gửi 2 lần.
import * as google from './google.js';
import { Ctx, nowInfo_ } from './gas/core.js';
const DRIVE = 'https://www.googleapis.com/drive/v3', GV = 'https://graph.facebook.com/v23.0', LO = 25, CA = { sang: 'Share sáng', chieu: 'Share chiều' };
const vn = t => new Date(t + 7 * 36e5).toISOString(), tm = d => d.slice(8, 10) + '/' + d.slice(5, 7);
/** Ảnh các bạn nộp trong ngày: dòng Log mới nhất của mỗi bạn, mỗi ca */
export function gomAnh(rows) {
  const M = new Map(), T = []; rows.forEach(c => { const [, n, k, , j] = c; if (CA[k]) { try { M.set(k + '|' + n, [k, n, JSON.parse(j).files || []]); } catch (e) {} } });
  [...M.values()].sort((a, b) => (a[0] < b[0] ? 1 : a[0] > b[0] ? -1 : a[1].localeCompare(b[1], 'vi'))).forEach(([k, n, f]) => f.forEach((id, i) => T.push({ ten: CA[k] + ' - ' + n + ' ' + (i + 1) + '.jpg', id })));
  return T;
}
export function ttVungRoutes(H) {
  const { session, kvGet, kvSet, fail, toQL } = H, now = () => Date.now();
  const cho = async env => (await kvGet(env, 'ttv')) || { bai: {} };
  async function thuMuc(G, f, d) { return google.findOrCreateFolder(G, f, tm(d)); }
  async function daCo(G, f) {
    const S = new Set(); let p = ''; do { const r = await (await google.gfetch(G, DRIVE + '/files?pageSize=1000&fields=nextPageToken,files(name)&q=' + encodeURIComponent("'" + f + "' in parents and trashed=false") + (p ? '&pageToken=' + p : ''))).json(); (r.files || []).forEach(x => S.add(x.name)); p = r.nextPageToken || ''; } while (p); return S;
  }
  /** 1 bài mỗi lượt (gói miễn phí: 10 giây 1 lần chụp). Chụp hỏng 3 lần thì gửi ảnh gốc của bài */
  async function bai(env) {
    const cfg = await kvGet(env, 'ttv_cfg'), s = ((await kvGet(env, 'chat_sec')) || {}).fb || {}; if (!cfg || !cfg.f || !s.pageToken) return { con: 0 };
    const V = await cho(env), tu = Math.max(cfg.tu || 0, now() - 2 * 864e5);
    const j = await (await fetch(GV + '/' + s.pageId + '/posts?fields=id,permalink_url,created_time,full_picture&limit=25&access_token=' + encodeURIComponent(s.pageToken))).json(); if (j.error) throw new Error('Facebook: ' + String(j.error.message).slice(0, 150));
    const L = (j.data || []).map(x => Object.assign(x, { t: Date.parse(x.created_time) })).filter(x => x.t >= tu && !(V.bai[x.id] && V.bai[x.id].st)).sort((a, b) => a.t - b.t); if (!L.length) return { con: 0 };
    const x = L[0], b = V.bai[x.id] = V.bai[x.id] || { at: x.t, st: 0, n: 0 }, g = vn(x.t), u = x.permalink_url || 'https://www.facebook.com/' + x.id.replace('_', '/posts/'); let anh = null, mime = 'image/jpeg', st = 1;
    try { const r = env.CHUP && await env.CHUP.fetch(new Request('https://chup/', { method: 'POST', body: JSON.stringify({ url: u }) })), y = r && r.ok && /^image\//.test(r.headers.get('content-type') || '') ? new Uint8Array(await r.arrayBuffer()) : null; if (y && y.length > 3e4) anh = y; else b.loi = 'chụp ' + (r ? r.status + ' ' + (y ? y.length : (await r.text()).slice(0, 100)) : 'chưa nối'); } catch (e) { b.loi = String(e.message || e).slice(0, 120); }
    if (!anh && ++b.n >= 3 && x.full_picture) { const r = await fetch(x.full_picture); if (r.ok) { anh = new Uint8Array(await r.arrayBuffer()); mime = r.headers.get('content-type').split(';')[0]; st = 2; } }
    if (anh) {
      const G = new Ctx(env), f = await thuMuc(G, cfg.f, g.slice(0, 10)), ten = 'Fanpage ' + g.slice(11, 16).replace(':', 'h') + ' - ' + x.id.slice(-6);
      if (![...await daCo(G, f)].some(n => n.startsWith(ten))) b.f = await google.upload(G, f, ten + (mime === 'image/png' ? '.png' : '.jpg'), mime, anh, false); b.st = st; delete b.loi;
    } else if (b.n >= 6) b.st = 3;   // không có ảnh nào để gửi: thôi, đừng chặn bài sau
    Object.keys(V.bai).forEach(k => { if (now() - V.bai[k].at > 5 * 864e5) delete V.bai[k]; }); V.loiB = b.loi || ''; await kvSet(env, 'ttv', V); return { con: L.length - 1, loi: b.loi };
  }
  /** Gom ảnh các bạn: mỗi lượt gọi LO ảnh (giới hạn 50 lượt gọi ra ngoài) */
  async function gom(env, cu) {   // cu = 1: vét ảnh hôm qua nộp sau lượt 18:00, bỏ vào đúng thư mục hôm qua
    const cfg = await kvGet(env, 'ttv_cfg'), nay = nowInfo_().date, d = cu ? new Date(Date.parse(nay) - 864e5).toISOString().slice(0, 10) : nay; if (!cfg || !cfg.f || d < vn(cfg.tu || 0).slice(0, 10)) return { con: 0 };
    const [A] = await env.DB.batch([env.DB.prepare("SELECT c FROM rows WHERE sheet='Log' AND d=? ORDER BY id").bind(d)]);
    const T = gomAnh(A.results.map(r => JSON.parse(r.c))), V = await cho(env); if (!cu && V.bao === d) return { con: 0 };
    if (!T.length) return { con: 0 };
    const G = new Ctx(env), f = await thuMuc(G, cfg.f, d), co = await daCo(G, f), L = T.filter(x => !co.has(x.ten)), Q = L.slice(0, LO); let da = T.length - L.length, loi = '';
    for (let i = 0; i < Q.length; i += 5) await Promise.all(Q.slice(i, i + 5).map(async x => {
      try {
        await google.gfetch(G, DRIVE + '/files/' + x.id + '/copy?fields=id', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: x.ten, parents: [f] }) });
        da++;
      } catch (e) { loi = String(e.message || e).slice(0, 180); }
    }));
    if (cu) return { con: T.length - da, tien: Q.length && !loi, loi };
    Object.assign(V, { d, da, tong: T.length, loi, at: now() });
    const xong = da >= T.length; if (V.bao !== d && xong) { V.bao = d; await toQL(env, { kind: 'vtb', title: 'Đã gửi ảnh truyền thông ' + tm(d) + ' cho Vùng', body: T.length + ' ảnh share của các bạn' + '.', url: '/#vtb=cv' }); }
    await kvSet(env, 'ttv', V); return { con: T.length - da, tien: Q.length && !loi, loi };
  }
  const sach = t => String(t || '').replace(/[\\/:*?"<>|]+/g, ' ');
  /** Chép ảnh A [{id, d ngày, ten}] vào goc/dd/MM, bỏ ảnh đã có trong sổ kv `so` {da: {mã ảnh: lúc gửi}, loi}. Mỗi lượt gọi LO ảnh */
  async function chep(env, goc, so, A) {
    const V = (await kvGet(env, so)) || { da: {} }, L = A.filter(p => !V.da[p.id]), Q = L.slice(0, LO); if (!Q.length) return { con: 0 };
    const G = new Ctx(env), T = {}; let loi = '', gui = 0;
    for (const d of new Set(Q.map(p => p.d))) { const f = await thuMuc(G, goc, d); T[d] = { f, co: await daCo(G, f) }; }
    for (let i = 0; i < Q.length; i += 5) await Promise.all(Q.slice(i, i + 5).map(async p => {
      const t = T[p.d];
      try { if (!t.co.has(p.ten)) await google.gfetch(G, DRIVE + '/files/' + p.id + '/copy?fields=id', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: p.ten, parents: [t.f] }) }); V.da[p.id] = now(); gui++; } catch (e) { loi = String(e.message || e).slice(0, 180); }
    }));
    Object.keys(V.da).forEach(k => { if (now() - V.da[k] > 15 * 864e5) delete V.da[k]; }); V.loi = loi; await kvSet(env, so, V); return { con: L.length - gui, tien: !loi, loi };
  }
  /** Ảnh roadshow ở Tờ rơi, theo ngày chạy. Tên file có đuôi mã ảnh nên chạy lại không trùng */
  async function rs(env) {
    const cfg = await kvGet(env, 'ttv_cfg'), nay = nowInfo_().date; if (!cfg || !cfg.rs) return { con: 0 };
    const tu = [cfg.rsTu || '9999', vn(now() - 5 * 864e5).slice(0, 10)].sort()[1], RS = (await env.DB.prepare("SELECT id, json_extract(d,'$.date') ng, json_extract(d,'$.areas[0]') kh FROM tr_doc WHERE col='roadshow' AND d IS NOT NULL AND json_extract(d,'$.date')>=? AND json_extract(d,'$.date')<=?").bind(tu, nay).all()).results || []; if (!RS.length) return { con: 0 };
    const P = (await env.DB.prepare("SELECT id, json_extract(d,'$.rsId') r, json_extract(d,'$.kind') k FROM tr_doc WHERE ver>=? AND +col='photos' AND d IS NOT NULL AND json_extract(d,'$.src')='rs' AND json_extract(d,'$.gone') IS NULL AND json_extract(d,'$.rsId') IN (SELECT value FROM json_each(?))").bind(Date.parse(tu + 'T00:00:00Z') - 864e5, JSON.stringify(RS.map(x => x.id))).all()).results || [];
    return chep(env, cfg.rs, 'ttv_rs', P.map(p => { const x = RS.find(y => y.id === p.r); return { id: p.id, d: x.ng, ten: (p.k === 'strava' ? 'Strava' : 'Roadshow') + ' - ' + sach(x.kh) + ' - ' + p.id.slice(-5) + '.jpg' }; }));
  }
  /** Hình báo cáo livestream của PG, theo ngày live. dem = 1: chỉ đếm hình chưa gửi, không gọi Drive */
  async function live(env, dem) {
    const cfg = await kvGet(env, 'ttv_cfg'), nay = nowInfo_().date; if (!cfg || !cfg.lv) return { con: 0 };
    const tu = [cfg.lvTu || '9999', vn(now() - 5 * 864e5).slice(0, 10)].sort()[1], R = (await env.DB.prepare('SELECT day, gio, nv, files FROM lv WHERE day>=? AND day<=? AND at>0 ORDER BY day, s').bind(tu, nay).all()).results || []; if (!R.length) return { con: 0 };
    const A = R.flatMap(r => { let f = []; try { f = JSON.parse(r.files) || []; } catch (e) {} return f.map((id, i) => ({ id, d: r.day, ten: 'Livestream ' + tm(r.day).replace('/', '-') + ' ' + r.gio.replace(':', 'h') + ' - ' + sach(r.nv) + ' - ' + (i ? 'tổng kết' : 'đang live') + ' - ' + id.slice(-5) + '.jpg' })); });
    if (dem) { const da = ((await kvGet(env, 'ttv_lv')) || {}).da || {}; return { con: A.filter(p => !da[p.id]).length }; }
    return chep(env, cfg.lv, 'ttv_lv', A);
  }
  return {
    _rs: rs, _live: live,
    _xem: async env => { const [c, V] = await Promise.all([kvGet(env, 'ttv_cfg'), cho(env)]); if (!c || !c.f) return null; const d = nowInfo_().date, A = await env.DB.prepare("SELECT c FROM rows WHERE sheet='Log' AND d=? ORDER BY id").bind(d).all(), B = Object.values(V.bai).filter(b => vn(b.at).slice(0, 10) === d); return { h: B.filter(b => b.f).map(b => b.f).concat(gomAnh((A.results || []).map(r => JSON.parse(r.c))).map(x => x.id)), u: 'https://drive.google.com/drive/folders/' + c.f, bai: B.filter(b => b.st === 1 || b.st === 2).length, cho: B.filter(b => !b.st).length, da: V.d === d ? V.da : 0, tong: V.d === d ? V.tong : 0, loi: V.loiB || (V.d === d ? V.loi : '') || '' }; },
    _bai: bai, _gom: gom,
    'POST /api/ttv/trong': async (env, req) => { const k = ((await kvGet(env, 'line_sec')) || {}).k; if (!k || req.headers.get('X-Trong') !== k) fail(403, 'Sai mã.'); const v = new URL(req.url).searchParams.get('v'); return v === 'gom' ? gom(env) : v === 'cu' ? gom(env, 1) : v === 'rs' ? rs(env) : v === 'lv' ? live(env) : bai(env); },
    /** Anh chốt 30/12: CHỈ đưa hình lên Drive của Vùng trong giờ 18 (18:00–18:59), cả Fanpage, share, roadshow. Riêng livestream (anh chốt 31/12) PG báo cáo xong là gửi ngay ở lượt cron 5 phút kế tiếp, cả ngày. Có sau 18:00 thì 18:00 hôm sau gửi, vẫn vào thư mục đúng ngày. 18:55 còn thiếu thì báo quản lý */
    _cron: async env => {
      const t = nowInfo_(), g18 = t.min >= 1080 && t.min < 1140; if (!g18 && !(await live(env, 1)).con) return; const k = ((await kvGet(env, 'line_sec')) || {}).k; if (!k || !env.TU || !((await kvGet(env, 'ttv_cfg')) || {}).f) return;
      const goi = async v => { const r = await env.TU.fetch(new Request('https://trong/api/ttv/trong?v=' + v, { method: 'POST', headers: { 'X-Trong': k } })); if (!r.ok) throw new Error('ttv ' + v + ' ' + r.status + ' ' + (await r.text()).slice(0, 150)); return r.json(); };
      const het = async v => { let r = {}; for (let i = 0; i < 5; i++) { r = await goi(v); if (!r.con || !r.tien) break; } return r; };
      if (!g18) { await het('lv'); return; }
      let r = {}, loi = ''; try { r = await het('gom'); } catch (e) { loi = String(e.message || e); console.error('ttv', e); }
      for (const v of ['cu', 'rs', 'lv']) try { const x = await het(v); if (v !== 'cu') r.con = (r.con || 0) + (x.con || 0); } catch (e) { loi = loi || String(e.message || e); console.error('ttv', e); }
      try { const b = await goi('bai'); if (b.con) { await new Promise(x => setTimeout(x, 11e3)); await goi('bai'); } } catch (e) { console.error('ttv', e); }   // 2 bài/lượt 5 phút (10 giây mới được chụp 1 lần)
      if (t.min >= 1135 && (loi || r.con)) await toQL(env, { kind: 'vtb', title: 'Chưa gửi đủ ảnh truyền thông cho Vùng', body: (r.con ? 'Còn ' + r.con + ' ảnh. ' : '') + 'Mở thư mục ngày kiểm tra và gửi tay phần thiếu.', url: '/#vtb=cv' });
    }
  };
}
