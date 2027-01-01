// Thử mục Quy trình với link công ty giả (không mạng): node app/tools/thu-quytrinh.mjs
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { qtRoutes, docXml, tenGon, nhomOf, thu2 } from '../src/quytrinh.js';

let ok = 0, sai = 0; const la = (t, a, b) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x === y) ok++; else { sai++; console.log('SAI ' + t + '\n  ra   ' + x + '\n  cần  ' + y); } };
const db = new DatabaseSync(':memory:'); db.exec(readFileSync(new URL('../migrations/0050_quytrinh.sql', import.meta.url), 'utf8')); db.exec('CREATE TABLE kv(k TEXT PRIMARY KEY, v TEXT)');
const pre = (sql, a = []) => ({ bind: (...b) => pre(sql, b), all: async () => ({ results: db.prepare(sql).all(...a) }), first: async () => db.prepare(sql).get(...a) || null, run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...a).changes) } }) });
const env = { DB: { prepare: s => pre(s), batch: async l => { for (const x of l) await x.run(); } } };
const kvGet = async (e, k) => { const r = db.prepare('SELECT v FROM kv WHERE k=?').get(k); return r ? JSON.parse(r.v) : null; }, kvSet = async (e, k, v) => { db.prepare('INSERT INTO kv VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').run(k, JSON.stringify(v)); };
const Loi = class extends Error { constructor(m, st) { super(m); this.st = st; } }, QL = { role: 'admin', name: '', level: 2 }, AN = { role: 'staff', name: 'An', level: 0 }, MAI = { role: 'staff', name: 'Mai', level: 0 }; let AI = QL, TIN = [], BAO = [];
const R = qtRoutes({ session: async (e, q, lv) => { if (AI.level < (lv || 0)) throw new Loi('quyền', 403); return AI; }, body: async r => r, kvGet, kvSet, staffNames: async () => ['An', 'Bình', 'Mai', 'Trưởng'], fail: (st, m) => { throw new Loi(m, st); }, toQL: async (e, o) => { BAO.push(o); }, notify: async (e, o) => { TIN.push(o); } });
const goi = (ai, k, b = {}) => { AI = ai; return R[k](env, b); }, chan = async (t, fn, st) => { try { await fn(); sai++; console.log('SAI ' + t + ': không bị chặn'); } catch (e) { la(t, e.st, st); } };
await kvSet(env, 'pg_cfg', { Mai: {} }); await kvSet(env, 'tk_ql', [{ n: 'Trưởng' }]);

/* Nextcloud giả: {đường dẫn: [dung lượng, etag, ngày]} */
let TEP = { 'CHÍNH SÁCH/CS01. MỘT.pdf': [1000, 'a1', '2026-12-01'], 'CHÍNH SÁCH/CS02. HAI.pdf': [2000, 'a2', '2026-12-02'], 'VẬN HÀNH ĐỔI TRẢ/ĐỔI TRẢ - BA & BỐN.pdf': [3000, 'a3', '2026-12-03'] }, KIEU = 0, MA = 207, DEM = 0;
const may = q => {
  DEM++; const u = new URL(q.url), goc = KIEU ? '/public.php/dav/files/thu/' : '/public.php/webdav/', p = decodeURIComponent(u.pathname);
  if (q.headers.Authorization !== 'Basic ' + btoa('thu:mk')) return { st: 401, txt: '' };
  if (!p.startsWith(goc)) return { st: 404, txt: '<html>Không thấy</html>' };
  const d = p.slice(goc.length).replace(/\/$/, '');
  if (q.tep) return { st: 200, du: 'pdf ' + d };
  if (MA !== 207) return { st: MA, txt: 'Bảo trì' };
  const con = new Map(); Object.entries(TEP).forEach(([t, x]) => { if (!d || t.startsWith(d + '/')) { const s = (d ? t.slice(d.length + 1) : t).split('/'); con.set((d ? d + '/' : '') + s[0], s.length > 1 ? 0 : x); } });
  const r = (h, x) => '<d:response><d:href>' + goc + h.normalize('NFD').split('/').map(encodeURIComponent).join('/') + (x ? '' : '/') + '</d:href><d:propstat><d:prop>' + (x ? '<d:getlastmodified>' + new Date(x[2]).toUTCString() + '</d:getlastmodified><d:getcontentlength>' + x[0] + '</d:getcontentlength><d:getetag>&quot;' + x[1] + '&quot;</d:getetag><d:resourcetype/>' : '<d:resourcetype><d:collection/></d:resourcetype>') + '</d:prop></d:propstat></d:response>';
  return { st: 207, txt: '<?xml version="1.0"?><d:multistatus xmlns:d="DAV:">' + r(d, 0) + [...con].map(([h, x]) => r(h, x)).join('') + '</d:multistatus>' };
};
const doc = async () => { BAO = []; DEM = 0; let q = await R._giao(env, 'may1'), n = 0; while (q && n++ < 40) { const k = may(q); if (k.du) { await R._nhan(env, { id: q.id, b: q.b, st: 200, manh: 0, tong: 2, du: btoa('1') }); q = (await R._nhan(env, { id: q.id, b: q.b, st: 200, manh: 1, tong: 2, du: btoa('2') })).qt; } else q = (await R._nhan(env, { id: q.id, b: q.b, ...k })).qt; } return n; };
const ep = () => goi(QL, 'POST /api/qt/act', { a: 'doc' }), bang = () => db.prepare('SELECT id,ten,nhom,st,doi,mat,cu,etag FROM qt ORDER BY path').all();

la('tên gọn', tenGon('A/BÁN HÀNG - QUY TRÌNH XÁC NHẬN OTP KHI BAO GIÁ.pdf'), 'Quy trình xác nhận OTP khi bao giá');
la('nhóm', ['X/VẬN HÀNH BÁN HÀNG/a.pdf', 'X/VẬN HÀNH ĐỔI TRẢ/a.pdf', 'AVAKIDS/a.pdf', 'a.pdf'].map(nhomOf), ['Bán hàng', 'Đổi trả', 'Bán hàng', 'Vận hành khác']);
la('không phải danh sách', docXml('<html>đăng nhập</html>', '/x/'), null);
{ let doc = 0; const R2 = qtRoutes({ kvGet: async (...a) => { doc++; return kvGet(...a); }, kvSet }); la('chưa gắn link thì không giao', await R2._giao(env, 'm'), null); const d = doc; for (let i = 0; i < 9; i++) await R2._giao(env, 'm'); la('chưa tới giờ thì nhịp 30 giây không đọc D1', doc, d); }

/* Dữ liệu nạp sẵn (chưa có etag), rồi đọc link lần đầu: chỉ báo tệp thật sự khác */
const nap = (id, path, ten, size, st = 'ok', ql = 0) => db.prepare("INSERT INTO qt(id,path,ten,nhom,size,st,ql,ngay,ver,ct,chu) VALUES(?,?,?,'Chính sách',?,?,?,'2026-12-01',1,'{}','[[1,\"chữ\"]]')").run(id, path, ten, size, st, ql);
nap('cs1', 'CHÍNH SÁCH/CS01. MỘT.pdf', 'Một', 1000); nap('cs2', 'CŨ/CS02. HAI.pdf', 'Hai', 2000, 'ok', 1);
await kvSet(env, 'qt_cfg', { token: 'thu', mk: 'mk' }); await doc();
la('tệp mới chờ quản lý', bang().map(d => [d.ten, d.st, d.doi, d.mat]), [['Một', 'ok', 0, 0], ['Hai', 'ok', 0, 0], ['Ba & bốn', 'cho', 0, 0]]);
la('báo 1 tin', BAO.map(x => x.title), ['Có quy trình mới: Ba & bốn']);
la('lấy tệp mới về', db.prepare('SELECT COUNT(*) n FROM qt_tep').get().n, 2);
la('chưa tới giờ thì không đọc', await doc(), 0);
await ep(); await doc(); la('không đổi gì thì không báo', BAO, []);
const moi = bang().find(d => d.st === 'cho').id;

/* Quyền xem */
la('NV chỉ thấy bản đã gửi', (await goi(AN, 'GET /api/qt')).ds.map(d => d.ten), ['Một']);
la('NV không tải được chữ của bản riêng', (await goi(AN, 'GET /api/qt/chu')).ds.map(d => d.id), ['cs1']);
la('quản lý thấy đủ', (await goi(QL, 'GET /api/qt')).ds.length, 3);
la('quản lý 1 việc chờ', await R._mini(env, QL), { n: 1 });
await chan('PG không vào được', () => goi(MAI, 'GET /api/qt'), 403); await chan('PG không tải được chữ', () => goi(MAI, 'GET /api/qt/chu'), 403);
await chan('NV không tự gửi được', () => goi(AN, 'POST /api/qt/act', { a: 'gui', id: moi }), 403);
await chan('NV chưa nắm được bản chưa gửi', () => goi(AN, 'POST /api/qt/nam', { id: moi }), 409);

/* Gửi cho NV, Đã nắm */
await chan('chưa có tóm tắt thì chưa gửi được', () => goi(QL, 'POST /api/qt/act', { a: 'gui', id: moi }), 409); db.prepare("UPDATE qt SET ct='{}' WHERE id=?").run(moi);
la('NV không nhận link và mật khẩu', [(await goi(AN, 'GET /api/qt')).link, (await goi(QL, 'GET /api/qt')).link.mk], [null, 'mk']);
await goi(QL, 'POST /api/qt/act', { a: 'gui', id: moi }); la('chỉ báo NV siêu thị', TIN.map(x => x.staff), [['An', 'Bình']]);
{ const g = env.DB.prepare; let n = 0; env.DB.prepare = s => { n++; if (/FROM qt\b(?!_)/.test(s)) n += 100; return g(s); }; await R._mini(env, AN); await R._mini(env, QL); env.DB.prepare = g; la('trang chủ không dò bảng qt', n < 10, true); }
la('NV có 1 việc', (await R._mini(env, AN)).n, 1); la('PG không có việc', await R._mini(env, MAI), null);
await goi(AN, 'POST /api/qt/nam', { id: moi }); await goi(AN, 'POST /api/qt/nam', { id: moi });
la('An hết việc', (await R._mini(env, AN)).n, 0); la('ai chưa nắm', (await goi(QL, 'GET /api/qt')).ds.find(d => d.id === moi).chua, ['Bình']);

/* Sửa, gỡ, dời thư mục, đổi tên */
TEP['CHÍNH SÁCH/CS01. MỘT.pdf'] = [1111, 'b1', '2027-01-02']; TEP['MỚI/CS02. HAI.pdf'] = TEP['CHÍNH SÁCH/CS02. HAI.pdf']; delete TEP['CHÍNH SÁCH/CS02. HAI.pdf'];
await ep(); await doc(); la('sửa thì báo, dời thì không', BAO.map(x => x.title), ['Quy trình vừa sửa: Một']);
la('NV vẫn xem bản cũ', (await goi(AN, 'GET /api/qt')).ds.find(d => d.id === 'cs1').cu, 1);
await chan('tóm tắt cũ thì chưa gửi được', () => goi(QL, 'POST /api/qt/act', { a: 'gui', id: 'cs1' }), 409); db.exec("UPDATE qt SET cu=0 WHERE id='cs1'"); await goi(QL, 'POST /api/qt/act', { a: 'gui', id: 'cs1' }); la('tin sửa', TIN.at(-1).title, 'Quy trình vừa sửa: Một');
TEP['MỚI/CS02. HAI (V2).pdf'] = TEP['MỚI/CS02. HAI.pdf']; delete TEP['MỚI/CS02. HAI.pdf']; await ep(); await doc(); la('đổi tên tệp thì vẫn là bản cũ', [BAO.length, bang().length], [0, 3]);
delete TEP['VẬN HÀNH ĐỔI TRẢ/ĐỔI TRẢ - BA & BỐN.pdf']; await ep(); await doc(); la('bị gỡ trên link', BAO.map(x => x.title), ['Quy trình bị gỡ: Ba & bốn']);
await goi(QL, 'POST /api/qt/act', { a: 'giu', id: moi }); await ep(); await doc(); la('đã giữ thì thôi báo', [BAO.length, (await R._mini(env, QL)).n], [0, 0]);
await goi(QL, 'POST /api/qt/act', { a: 'go', id: moi }); la('gỡ khỏi app', (await goi(QL, 'GET /api/qt')).ds.length, 2);
const giu = TEP; TEP = {}; await ep(); await doc(); la('link trống bất thường thì không đổi', [BAO.length, bang().filter(d => d.mat === 1).length, /bất thường/.test((await kvGet(env, 'qt_st')).loi)], [0, 0, true]); TEP = giu;

/* Link lỗi, đổi kiểu địa chỉ */
KIEU = 1; await ep(); await doc(); la('tự đổi kiểu địa chỉ', [(await kvGet(env, 'qt_st')).loi, (await kvGet(env, 'qt_st')).kieu], ['', 1]);
MA = 503; await ep(); await doc(); la('link lỗi', /503/.test((await kvGet(env, 'qt_st')).loi), true); la('mới lỗi chưa báo', BAO.length, 0);
const NG = Date.now, T = x => Date.parse(x + ':00+07:00'), luc = x => { Date.now = () => T(x); };
la('đầu tuần', ['2027-01-04T00:00', '2027-01-04T08:00', '2027-01-10T23:59', '2027-01-03T23:59'].map(x => thu2(T(x)) === T('2027-01-04T00:00')), [true, true, true, false]);
const lich = async (o, x) => { const k = qtRoutes({ kvGet, kvSet, toQL: async (e, t) => { BAO.push(t); } }); await kvSet(env, 'qt_st', o); luc(x); return !!(await k._giao(env, 'm')); }, D1 = { at: T('2027-01-01T09:00'), ok: T('2027-01-01T09:01'), dau: T('2027-01-01T09:00') };
la('đọc rồi thì đợi tới thứ 2', [await lich(D1, '2027-01-02T09:00'), await lich(D1, '2027-01-03T23:00'), await lich(D1, '2027-01-04T07:30')], [false, false, true]);
la('thứ 2 máy tắt thì thứ 3 làm bù', await lich(D1, '2027-01-05T08:00'), true);
la('thứ 2 đọc rồi thì cả tuần không đọc nữa', await lich({ ...D1, at: T('2027-01-04T08:00'), ok: T('2027-01-04T08:01') }, '2027-01-10T20:00'), false);
la('đọc hỏng thì 4 giờ sau thử lại', [await lich({ ...D1, at: T('2027-01-04T08:00'), loi: 'x' }, '2027-01-04T10:00'), await lich({ ...D1, at: T('2027-01-04T08:00'), loi: 'x' }, '2027-01-04T12:01')], [false, true]);
Date.now = NG; await kvSet(env, 'qt_st', { at: 1, ok: 1, dau: 1, ep: 1, kieu: 1 }); luc('2027-01-04T20:00'); await doc(); la('thứ 2 hỏng chưa báo', BAO.length, 0); luc('2027-01-05T09:00'); await ep(); await doc(); la('qua thứ 3 vẫn hỏng thì báo 1 lần', BAO.length, 1); await ep(); await doc(); la('không báo lại', BAO.length, 0); MA = 207; Date.now = NG;
await kvSet(env, 'qt_cfg', { token: 'thu', mk: 'sai' }); await ep(); await doc(); la('sai mật khẩu', /401/.test((await kvGet(env, 'qt_st')).loi), true);
la('kết quả của lượt cũ bị bỏ', await R._nhan(env, { id: 'cu', b: 'd', st: 207, txt: '' }), { ok: true, qt: null });

/* Đúng đoạn mã của tiện ích Chrome (ti-nen.js docLink), mạng giả */
await kvSet(env, 'qt_cfg', { token: 'thu', mk: 'mk' }); db.exec('DELETE FROM qt_tep'); TEP['CHÍNH SÁCH/CS09. TO.pdf'] = [1500000, 'z9', '2027-01-03']; await ep();
const ma = /async function docLink\(v\) \{[\s\S]*?\n\}\n/.exec(readFileSync(new URL('../public/ti-nen.js', import.meta.url), 'utf8'))[0], TO = new Uint8Array(1500000).map((_, i) => i * 7 % 251), XA = [];
const mang = async (u, o) => {
  if (u === 'https://app/api/cvql/qt') return new Response(JSON.stringify(await R._nhan(env, JSON.parse(o.body))));
  XA.push(new URL(u).host); const k = may({ url: u, headers: o.headers, tep: o.method === 'GET' }); return new Response(k.du ? TO : k.txt, { status: k.st });
};
const docLink = new Function('fetch', 'cauHinh', 'let dangQt = false; ' + ma + ' return docLink;')(mang, async () => ({ goc: 'https://app', ma: 'x' }));
await docLink(await R._giao(env, 'm'));
const M9 = db.prepare('SELECT * FROM qt_tep ORDER BY manh').all(), ghep = Buffer.concat(M9.map(x => Buffer.from(x.du, 'base64')));
la('tiện ích lấy tệp theo mảnh, ghép lại đúng', [M9.length, M9.map(x => x.manh), Buffer.compare(ghep, Buffer.from(TO)), XA.every(h => h === 'cloud.tgdd.vn')], [3, [0, 1, 2], 0, true]);
la('đọc trọn lượt', [(await kvGet(env, 'qt_st')).loi, (await kvGet(env, 'qt_st')).tep.length, bang().some(d => d.ten === 'CS09. to')], ['', 0, true]);
XA.length = 0; await docLink({ id: 'x', b: 'd', url: 'https://example.com/x', method: 'GET', headers: {} }); la('không gọi địa chỉ lạ', XA, []);

/* Hỏi quản lý */
BAO = []; TIN = []; await goi(AN, 'POST /api/qt/hoi', { q: 'Khách đổi màu được không' }); await goi(AN, 'POST /api/qt/hoi', { q: 'Khách đổi màu được không' }); la('hỏi trùng chỉ báo 1 lần', BAO.length, 1);
const BINH = { ...AN, name: 'Bình' }; la('người khác chưa thấy câu chưa trả lời', (await goi(BINH, 'GET /api/qt')).hoi.length, 0);
await goi(QL, 'POST /api/qt/tl', { id: 1, tl: 'Được trong 7 ngày' }); la('báo người hỏi', TIN.map(x => x.staff), [['An']]);
const h = (await goi(BINH, 'GET /api/qt')).hoi; la('ai cũng tìm được, không lộ người hỏi', [h.length, h[0].tl, h[0].nv], [1, 'Được trong 7 ngày', undefined]);
await chan('NV không trả lời được', () => goi(AN, 'POST /api/qt/tl', { id: 1, tl: 'abc' }), 403);

console.log((sai ? 'CÒN ' + sai + ' LỖI, ' : 'Đạt cả ') + ok + ' mục'); process.exit(sai ? 1 : 0);
