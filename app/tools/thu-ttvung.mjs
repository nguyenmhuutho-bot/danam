// Thử gửi ảnh truyền thông cho Vùng với Google, Facebook giả (không mạng, không đụng thư mục thật): node app/tools/thu-ttvung.mjs
import { ttVungRoutes, gomAnh } from '../src/ttvung.js';
let ok = 0, sai = 0; const la = (t, a, b) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x === y) ok++; else { sai++; console.log('SAI ' + t + '\n  ra   ' + x + '\n  cần  ' + y); } };
let T0 = Date.parse('2026-12-30T14:01:00Z'); Date.now = () => T0; const D0 = Date; globalThis.Date = class extends D0 { constructor(...a) { a.length ? super(...a) : super(T0); } static now() { return T0; } };
const log = (n, k, f) => JSON.stringify(['2026-12-30', n, k, '10:00', JSON.stringify({ files: f })]);
la('gom', gomAnh([['', 'Lý', 'sang', '', '{"files":["cu"]}'], ['', 'Lý', 'sang', '', '{"files":["a","b"]}'], ['', 'An', 'chieu', '', '{"files":["c"]}'], ['', 'An', 'vesinh', '', '{"files":["x"]}'], ['', 'An', 'tiktok', '', '{"link":"l"}'], ['', 'Hư', 'sang', '', '{']]).map(x => x.ten + ':' + x.id), ['Share sáng - Lý 1.jpg:a', 'Share sáng - Lý 2.jpg:b', 'Share chiều - An 1.jpg:c']);
const KV = { ttv_cfg: { f: 'GOC', tu: Date.parse('2026-12-29T17:00:00Z') }, chat_sec: { fb: { pageId: '1', pageToken: 'm' } }, line_sec: { k: 'K' } }; let R = [], TTK = [{ name: 'An', vid: '9' }], BAO = [], F = {}, FB = [], chup = 'ok', copyLoi = 0, taoTM = 0;
KV.google_at = { t: 't', exp: 9e15 };
const st = q => ({ bind: (...a) => ({ q, a, first: async () => /tt_anh/.test(q) ? { d: 'data:image/jpeg;base64,QUJD' } : KV[a[0]] ? { v: JSON.stringify(KV[a[0]]) } : null, all: async () => ({ results: [] }), run: async () => ({}) }), first: async () => null, all: async () => ({ results: [] }) });
const env = { DB: { prepare: st, batch: async L => L.map(x => ({ results: /FROM rows/.test(x.q) ? R.map(c => ({ c })) : /tt_nop/.test(x.q) ? TTK : [] })) }, CHUP: { fetch: async r => chup === 'ok' ? new Response(new Uint8Array(5e4), { headers: { 'content-type': 'image/jpeg' } }) : chup === 'nho' ? new Response(new Uint8Array(100), { headers: { 'content-type': 'image/jpeg' } }) : new Response('x', { status: 429 }) } };
globalThis.fetch = async (u, o = {}) => {
  u = decodeURIComponent(String(u)); const J = x => new Response(JSON.stringify(x)), b = typeof o.body === 'string' ? (() => { try { return JSON.parse(o.body); } catch (e) { return {}; } })() : {};
  if (u.includes('graph.facebook')) return J({ data: FB }); if (u.includes('anhgoc')) return new Response('goc', { headers: { 'content-type': 'image/jpeg' } });
  if (u.includes('oauth2')) return J({ access_token: 't', expires_in: 3600 });
  if (u.includes('/upload/')) { const h = JSON.parse(new TextDecoder().decode(o.body).split('\r\n\r\n')[1].split('\r\n--')[0]); (F[h.parents[0]] = F[h.parents[0]] || []).push(h.name); return J({ id: 'n' }); }
  if (u.includes('/copy?')) { if (copyLoi) return new Response('forbidden', { status: 403 }); (F[b.parents[0]] = F[b.parents[0]] || []).push(b.name); return J({ id: 'n' }); }
  if (/name='/.test(u)) { const n = /name='([^']+)'/.exec(u)[1]; return J({ files: F[n] ? [{ id: n }] : [] }); }
  if (o.method === 'POST') { taoTM++; F[b.name] = []; return J({ id: b.name }); }
  const m = /'([^']+)' in parents/.exec(u); return J({ files: (F[m[1]] || []).map(name => ({ name })) });
};
const X = ttVungRoutes({ session: async () => ({}), kvGet: async (e, k) => KV[k] ? JSON.parse(JSON.stringify(KV[k])) : null, kvSet: async (e, k, v) => { KV[k] = JSON.parse(JSON.stringify(v)); }, fail: (c, m) => { throw new Error(m); }, toQL: async (e, n) => BAO.push(n.title + ' | ' + n.body) });
const thu = async f => { try { return await f(); } catch (e) { return 'LỖI ' + e.message; } };
const p = (id, t, x) => ({ id: '1_' + id, permalink_url: 'https://www.facebook.com/' + id, created_time: t, full_picture: 'https://anhgoc', ...x });
FB = [p('900002', '2026-12-30T03:30:00+0000'), p('900001', '2026-12-29T18:00:00+0000'), p('900000', '2026-12-28T03:00:00+0000')];
la('bài 1', await thu(() => X._bai(env)), { con: 1 }); la('bài 2', await thu(() => X._bai(env)), { con: 0 }); la('hết bài', await thu(() => X._bai(env)), { con: 0 });
la('đúng ngày theo giờ VN, bỏ bài trước lúc bật', F, { '30/12': ['Fanpage 01h00 - 900001.jpg', 'Fanpage 10h30 - 900002.jpg'] }); la('tạo thư mục 1 lần', taoTM, 1);
FB = [p('900003', '2026-12-30T13:00:00+0000')]; chup = 'loi'; await thu(() => X._bai(env)); chup = 'nho'; await thu(() => X._bai(env)); la('chụp hỏng thì chưa gửi', F['30/12'].length, 2); await thu(() => X._bai(env)); la('hỏng 3 lần thì gửi ảnh gốc', [F['30/12'].length, KV.ttv.bai['1_900003'].st], [3, 2]);
FB = [p('900004', '2026-12-30T17:10:00+0000')]; T0 = Date.parse('2026-12-30T17:12:00Z'); chup = 'ok'; await thu(() => X._bai(env)); la('qua ngày mới', F['31/12'], ['Fanpage 00h10 - 900004.jpg']); T0 = Date.parse('2026-12-30T14:01:00Z');
R = Array.from({ length: 10 }, (_, i) => log('NV' + i, 'sang', ['a', 'b', 'c'])); copyLoi = 1; const l1 = await thu(() => X._gom(env)); la('lỗi quyền: không báo xong', [l1.con, l1.tien, BAO.length], [30, false, 0]); copyLoi = 0;
la('gom lượt 1', (await thu(() => X._gom(env))).con, 5); la('gom lượt 2', (await thu(() => X._gom(env))).con, 0); la('đủ, không trùng', [F['30/12'].length, new Set(F['30/12']).size], [33, 33]); la('báo 1 lần', BAO, ['Đã gửi ảnh truyền thông 30/12 cho Vùng | 30 ảnh share của các bạn.']);
await thu(() => X._gom(env)); R.push(log('Trễ', 'chieu', ['z'])); la('nộp sau lượt 18:00: hôm nay thôi', [(await thu(() => X._gom(env))).con, F['30/12'].length], [0, 33]); T0 += 864e5; la('18:00 hôm sau vét vào thư mục hôm trước', [(await thu(() => X._gom(env, 1))).con, F['30/12'].length, BAO.length, KV.ttv.d], [0, 34, 1, '2026-12-30']); T0 -= 864e5;
{ const G = []; env.TU = { fetch: async r => { G.push(new URL(r.url).searchParams.get('v')); return new Response('{"con":0}'); } }; const luc = async g => { G.length = 0; T0 = Date.parse('2026-12-30T' + g + ':00+07:00'); await X._cron(env); return G.join(); }; la('chỉ chạy trong giờ 18', [await luc('09:00'), await luc('17:55'), await luc('18:00'), await luc('19:00'), await luc('21:00')], ['', '', 'gom,cu,rs,bai', '', '']); T0 = Date.parse('2026-12-30T14:01:00Z'); }
{ const p0 = env.DB.prepare; let PH = Array.from({ length: 30 }, (_, i) => ({ id: 'anhrs' + String(i).padStart(5, '0'), r: 'r1', k: i ? 'rs' : 'strava' })); KV.ttv_cfg = { f: 'GOC', rs: 'RS', rsTu: '2026-12-30' };
  let hoi = []; env.DB.prepare = q => /col='roadshow'/.test(q) ? { bind: (...a) => (hoi = a, { all: async () => ({ results: a[0] <= '2026-12-30' ? [{ id: 'r1', ng: '2026-12-30', kh: 'Khuê Mỹ' }] : [] }) }) } : /col='photos'/.test(q) ? { bind: () => ({ all: async () => ({ results: PH }) }) } : p0(q);
  F = {}; la('roadshow lượt 1', [(await thu(() => X._rs(env))).con, hoi], [5, ['2026-12-30', '2026-12-30']]); la('roadshow lượt 2', (await thu(() => X._rs(env))).con, 0); la('đủ, đúng tên', [F['30/12'].length, new Set(F['30/12']).size, F['30/12'].includes('Strava - Khuê Mỹ - 00000.jpg')], [30, 30, true]);
  KV.ttv_rs = { da: {} }; await thu(() => X._rs(env)); await thu(() => X._rs(env)); la('mất sổ vẫn không trùng', F['30/12'].length, 30); KV.ttv_cfg.rsTu = '2026-12-31'; PH.push({ id: 'moi12345', r: 'r1', k: 'rs' }); la('trước ngày bắt đầu thì thôi', await thu(() => X._rs(env)), { con: 0 }); }
console.log(sai ? ok + ' đạt, ' + sai + ' sai' : 'Đạt cả ' + ok); process.exit(sai ? 1 : 0);
