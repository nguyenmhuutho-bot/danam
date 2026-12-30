// Ảnh truyền thông gửi Vùng (4.112.0, 30/12, anh yêu cầu): bài Fanpage mới → chụp màn hình, 21:00 gom ảnh Share + ảnh bìa TikTok của các bạn; tất cả vào thư mục ngày "dd/MM" trên Drive của Vùng.
// kv ttv_cfg {f: mã thư mục, tu: chỉ lấy bài đăng từ lúc này} (link thư mục chỉ nằm trong D1) · kv ttv {bai: {id: {at, st: 0 chờ | 1 ảnh chụp | 2 ảnh gốc của bài, n lần hỏng}}, d ngày, da số ảnh đã gửi, tong, loi, bao}
// Chụp bằng Worker chup58250 (binding CHUP, app/chup). Trùng ảnh: nhìn TÊN file trong thư mục ngày, nên chạy lại bao nhiêu lần cũng không gửi 2 lần.
import * as google from './google.js';
import { Ctx, nowInfo_ } from './gas/core.js';
const DRIVE = 'https://www.googleapis.com/drive/v3', GV = 'https://graph.facebook.com/v23.0', LO = 25, CA = { sang: 'Share sáng', chieu: 'Share chiều' };
const vn = t => new Date(t + 7 * 36e5).toISOString(), tm = d => d.slice(8, 10) + '/' + d.slice(5, 7);
/** Ảnh các bạn nộp trong ngày: dòng Log mới nhất của mỗi bạn, mỗi ca */
export function gomAnh(rows, tt) {
  const M = new Map(), T = []; rows.forEach(c => { const [, n, k, , j] = c; if (CA[k]) { try { M.set(k + '|' + n, [k, n, JSON.parse(j).files || []]); } catch (e) {} } });
  [...M.values()].sort((a, b) => (a[0] < b[0] ? 1 : a[0] > b[0] ? -1 : a[1].localeCompare(b[1], 'vi'))).forEach(([k, n, f]) => f.forEach((id, i) => T.push({ ten: CA[k] + ' - ' + n + ' ' + (i + 1) + '.jpg', id })));
  tt.forEach(x => T.push({ ten: 'TikTok - ' + x.name + '.jpg', vid: x.vid })); return T;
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
      if (![...await daCo(G, f)].some(n => n.startsWith(ten))) await google.upload(G, f, ten + (mime === 'image/png' ? '.png' : '.jpg'), mime, anh, false); b.st = st; delete b.loi;
    } else if (b.n >= 6) b.st = 3;   // không có ảnh nào để gửi: thôi, đừng chặn bài sau
    Object.keys(V.bai).forEach(k => { if (now() - V.bai[k].at > 5 * 864e5) delete V.bai[k]; }); V.loiB = b.loi || ''; await kvSet(env, 'ttv', V); return { con: L.length - 1, loi: b.loi };
  }
  /** Gom ảnh các bạn: mỗi lượt gọi LO ảnh (giới hạn 50 lượt gọi ra ngoài) */
  async function gom(env) {
    const cfg = await kvGet(env, 'ttv_cfg'), d = nowInfo_().date; if (!cfg || !cfg.f) return { con: 0 };
    const [A, B] = await env.DB.batch([env.DB.prepare("SELECT c FROM rows WHERE sheet='Log' AND d=? ORDER BY id").bind(d), env.DB.prepare('SELECT n.name, n.vid FROM tt_nop n JOIN tt_anh a ON a.vid=n.vid WHERE n.day=? ORDER BY n.name').bind(d)]);
    const T = gomAnh(A.results.map(r => JSON.parse(r.c)), B.results), V = await cho(env); if (V.d === d && V.da >= T.length) return { con: 0 };
    if (!T.length) return { con: 0 };
    const G = new Ctx(env), f = await thuMuc(G, cfg.f, d), co = await daCo(G, f), L = T.filter(x => !co.has(x.ten)), Q = L.slice(0, LO); let da = T.length - L.length, loi = '';
    for (let i = 0; i < Q.length; i += 5) await Promise.all(Q.slice(i, i + 5).map(async x => {
      try {
        if (x.id) await google.gfetch(G, DRIVE + '/files/' + x.id + '/copy?fields=id', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: x.ten, parents: [f] }) });
        else { const r = await env.DB.prepare('SELECT d FROM tt_anh WHERE vid=?').bind(x.vid).first(), m = /^data:(image\/\w+);base64,(.+)$/.exec(r.d); await google.upload(G, f, x.ten, m[1], Uint8Array.from(atob(m[2]), c => c.charCodeAt(0)), false); }
        da++;
      } catch (e) { loi = String(e.message || e).slice(0, 180); }
    }));
    Object.assign(V, { d, da, tong: T.length, loi, at: now() });
    const xong = da >= T.length; if (V.bao !== d && xong) { V.bao = d; const nb = Object.values(V.bai).filter(b => (b.st === 1 || b.st === 2) && vn(b.at).slice(0, 10) === d).length; await toQL(env, { kind: 'vtb', title: 'Đã gửi ảnh truyền thông ' + tm(d) + ' cho Vùng', body: T.length + ' ảnh của các bạn' + (nb ? ', ' + nb + ' bài Fanpage' : '') + '.', url: '/#vtb=cv' }); }
    await kvSet(env, 'ttv', V); return { con: T.length - da, tien: Q.length && !loi, loi };
  }
  return {
    _xem: async env => { const [c, V] = await Promise.all([kvGet(env, 'ttv_cfg'), cho(env)]); if (!c || !c.f) return null; const d = nowInfo_().date, B = Object.values(V.bai).filter(b => vn(b.at).slice(0, 10) === d); return { u: 'https://drive.google.com/drive/folders/' + c.f, bai: B.filter(b => b.st === 1 || b.st === 2).length, cho: B.filter(b => !b.st).length, da: V.d === d ? V.da : 0, tong: V.d === d ? V.tong : 0, loi: V.loiB || (V.d === d ? V.loi : '') || '' }; },
    _bai: bai, _gom: gom,
    'POST /api/ttv/trong': async (env, req) => { const k = ((await kvGet(env, 'line_sec')) || {}).k; if (!k || req.headers.get('X-Trong') !== k) fail(403, 'Sai mã.'); return new URL(req.url).searchParams.get('v') === 'gom' ? gom(env) : bai(env); },
    /** 5 phút/lần: 1 bài Fanpage mới. 21:00–22:59: gom ảnh các bạn, còn thiếu hoặc nộp trễ thì lượt sau gửi tiếp. Lỗi cả buổi thì 22:55 báo quản lý */
    _cron: async env => {
      const t = nowInfo_(), k = ((await kvGet(env, 'line_sec')) || {}).k; if (!k || !env.TU || !((await kvGet(env, 'ttv_cfg')) || {}).f) return;
      const goi = async v => { const r = await env.TU.fetch(new Request('https://trong/api/ttv/trong?v=' + v, { method: 'POST', headers: { 'X-Trong': k } })); if (!r.ok) throw new Error('ttv ' + v + ' ' + r.status + ' ' + (await r.text()).slice(0, 150)); return r.json(); };
      try { await goi('bai'); } catch (e) { console.error('ttv', e); }
      if (t.min < 1260 || t.min >= 1380) return;
      let r = {}, loi = ''; try { for (let i = 0; i < 5; i++) { r = await goi('gom'); if (!r.con || !r.tien) break; } } catch (e) { loi = String(e.message || e); console.error('ttv', e); }
      if (t.min >= 1375 && (loi || r.con)) await toQL(env, { kind: 'vtb', title: 'Chưa gửi đủ ảnh truyền thông cho Vùng', body: (r.con ? 'Còn ' + r.con + ' ảnh. ' : '') + 'Mở thư mục ngày kiểm tra và gửi tay phần thiếu.', url: '/#vtb=cv' });
    }
  };
}
