// Thử mục Thay giá (không mạng, tên và hàng bịa): node app/tools/thu-thaygia.mjs
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { tgRoutes, chia, khuCua, KHU } from '../src/thaygia.js';

let ok = 0, sai = 0; const la = (t, a, b) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x === y) ok++; else { sai++; console.log('SAI ' + t + '\n  ra   ' + x + '\n  cần  ' + y); } };
const db = new DatabaseSync(':memory:'); db.exec(readFileSync(new URL('../migrations/0046_thaygia.sql', import.meta.url), 'utf8')); db.exec(readFileSync(new URL('../migrations/0040_nlap.sql', import.meta.url), 'utf8').replace(/ALTER TABLE[^;]+;/g, ''));
db.exec('CREATE TABLE kv(k TEXT PRIMARY KEY, v TEXT); CREATE TABLE props(k TEXT PRIMARY KEY, v TEXT); CREATE TABLE llv_mwg(day TEXT,user TEXT,name TEXT,cas TEXT); CREATE TABLE llv_pg(name TEXT,day TEXT,kind TEXT); CREATE TABLE ngom(id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER, d TEXT, k TEXT, who TEXT, t TEXT, h TEXT, title TEXT, body TEXT, url TEXT, kind TEXT, lap TEXT)');
let SO = 0; const pre = (sql, a = []) => ({ bind: (...b) => pre(sql, b), all: async () => (SO++, { results: db.prepare(sql).all(...a) }), first: async () => (SO++, db.prepare(sql).get(...a) || null), run: async () => (SO++, { meta: { changes: Number(db.prepare(sql).run(...a).changes) } }) });
const env = { DB: { prepare: s => pre(s), batch: async l => { for (const x of l) await x.run(); } } };
const kvGet = async (e, k) => { const r = await e.DB.prepare('SELECT v FROM kv WHERE k=?').bind(k).first(); return r ? JSON.parse(r.v) : null; }, kvSet = async (e, k, v) => e.DB.prepare('INSERT INTO kv VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').bind(k, JSON.stringify(v)).run();
const NV = ['An', 'Bình', 'Chi', 'Dũng', 'Giang', 'Khoa', 'Lan', 'Minh', 'Phúc', 'Mai', 'Sếp'];
await kvSet(env, 'tk_ql', [{ n: 'Sếp', ma: '1' }]); await kvSet(env, 'pg_cfg', { Mai: {} });
const props = (k, v) => db.prepare('INSERT OR REPLACE INTO props VALUES(?,?)').run(k, JSON.stringify(v)); props('STAFF', NV);
props('VS_MAP', { zones: [['TIVI/AUDIO', 'An'], ['TỦ LẠNH 1', 'Bình'], ['TỦ LẠNH 2', 'Bình'], ['MLN', 'Mai'], ['ĐẦU LINE', 'Mai'], ['LOA', 'Chi'], ['GIA DỤNG 1', 'Dũng'], ['GIA DỤNG VÁCH 2', 'Giang'], ['ĐỒNG HỒ 1', 'Khoa']].map(([name, p]) => ({ name, persons: [p] })) });

/* ngày giả: 30/12 18:00 */
let GIO = Date.parse('2026-12-30T18:00:00+07:00'); const That = Date; globalThis.Date = class extends That { constructor(...a) { a.length ? super(...a) : super(GIO); } static now() { return GIO; } };
db.prepare('INSERT INTO llv_mwg VALUES(?,?,?,?)').run('2026-12-31', '90', 'Phúc', ''); db.prepare('INSERT INTO llv_pg VALUES(?,?,?)').run('Mai', '2026-12-31', 'S');

const Loi = class extends Error {}, QL = []; let AI = { role: 'admin', name: '', level: 2 };
const R = tgRoutes({ session: async (e, q, lv) => { if (AI.level < (lv || 0)) throw new Loi('quyền'); return AI; }, body: async r => r, kvGet, kvSet, staffNames: async () => (JSON.parse(db.prepare("SELECT v FROM props WHERE k='STAFF'").get().v)), fail: (st, m) => { throw new Loi(m); }, notify: async (e, o) => { QL.push(['nv', o]); }, toQL: async (e, o) => { QL.push(['ql', o]); } });
const goi = (k, b) => { SO = 0; return R[k](env, b, new URL('https://x/')); }, hu = async (t, fn, re) => { try { await fn(); sai++; console.log('SAI ' + t + ': không bị chặn'); } catch (e) { if (re.test(e.message)) ok++; else { sai++; console.log('SAI ' + t + ': ' + e.message); } } };
const nv = n => { AI = { role: 'staff', name: n, level: 0 }; }, ad = () => { AI = { role: 'admin', name: '', level: 2 }; };
const sp = () => db.prepare('SELECT * FROM tg_sp ORDER BY stt').all(), tai = () => { const o = {}; sp().forEach(c => { o[c.nv] = (o[c.nv] || 0) + c.kl; }); return o; };

/* xếp khu theo tên nhóm */
la('nhóm → khu', ['Tivi', 'Tủ lạnh', 'Máy giặt', 'Máy sấy tóc', 'Quạt điều hòa', 'Máy lạnh', 'Máy nước nóng', 'Máy lọc nước', 'Nồi cơm điện', 'Bếp từ', 'Máy lọc không khí', 'Lò vi sóng', 'Chảo chống dính', 'Ốp lưng điện thoại', 'Điện thoại', 'Đồng hồ thông minh', 'Laptop', 'Loa bluetooth', 'Loa kéo', 'Quạt đứng', 'Hàng lạ'].map(x => khuCua(x, '', {})), ['tv', 'tl', 'mg', 'l3', 'vk', 'ml', 'ml', 'mln', 'l1', 'l2', 'l3', 'l5', 'l4', 'pk', 'tp', 'dh', 'lap', 'lap', 'l5', 'vk', '']);
la('nhóm hàng thật của 1896', ['Máy nước nóng lạnh', 'Smartband', 'Đèn bàn/Đèn Sạc/Đèn bắt muỗi', 'Quạt sạc điện/Năng lượng mặt trời', 'Chăm sóc sức khỏe/làm đẹp', 'Khuyến mãi Điện Tử', 'Sạc/ Adapter', 'Bình thủy điện', 'Bếp điện âm', 'Bếp gas đôi', 'Bếp điện đơn', 'Áp suất/lẩu/chiên/nướng', 'Loa Karaoke', 'Nồi', 'Xay ép/Khác', 'Gia dụng ĐSD', 'Gia dụng bỏ mẫu', 'Máy rửa chén', 'Vệ sinh nhà cửa', 'Ổ cắm điện/vợt muỗi', 'Loa vi tính (imei)', 'Dàn máy'].map(x => khuCua(x, 'Máy ép tóc', {})), ['mln', 'dh', 'l3', 'l3', 'lap', '-', 'pk', 'l2', 'l1', 'l2', 'l2', 'l1', 'vk', 'l4', 'l2', 'lap', 'lap', 'mg', 'l4', 'l3', 'lap', 'tv']);
la('loa kéo trong nhóm karaoke', khuCua('Loa Karaoke', 'Loa Kéo Karaoke Dalton', {}), 'l5'); la('quản lý xếp tay thắng', khuCua('Hàng lạ', 'Tivi X', { 'hàng lạ': '-' }), '-'); la('không có nhóm thì theo tên', khuCua('', 'Tủ lạnh Aqua 200L', {}), 'tl');

/* cron chiều 30/12: tự soạn đợt 31/12, chưa báo nhân viên */
la('cần chạy', await R._can(env), true); SO = 0; await R._cron(env); la('truy vấn cron < 40', SO < 40, true);
let k = db.prepare('SELECT * FROM tg_dot').get(); la('đợt nháp', [k.ngay, k.mo, k.han], ['2026-12-31', 0, Date.parse('2026-12-31T23:00:00+07:00')]);
la('báo QL 1 lần', [QL.length, QL[0][0]], [1, 'ql']); la('nhân viên chưa có tin', db.prepare('SELECT COUNT(*) n FROM ngom').get().n, 0);
await R._cron(env); la('không soạn 2 lần', db.prepare('SELECT COUNT(*) n FROM tg_dot').get().n, 1);
la('chưa có file: đủ khu', sp().length, KHU.length); la('bạn OFF vẫn có phần, quản lý thì không', [tai()['Phúc'] > 0, tai()['Sếp'], tai()['']], [true, undefined, undefined]); la('cả 10 bạn', Object.keys(tai()).length, 10);
await goi('POST /api/tg/ng', { dot: k.id, n: 'Phúc', w: 0 }); la('quản lý chọn Phúc off thay giá', tai()['Phúc'], undefined);
la('9 bạn còn lại đều có phần', Object.keys(tai()).length, 9); la('chia đều 2-3 khu', Object.values(tai()).every(n => n >= 2 && n <= 3), true);
la('quen khu nhận khu', ['tv', 'tl', 'mln', 'vk', 'l1', 'l5', 'dh'].map(x => sp().find(c => c.khu === x).nv), ['An', 'Bình', 'Mai', 'Chi', 'Dũng', 'Giang', 'Khoa']);
nv('An'); la('nhân viên chưa thấy nháp', [(await goi('GET /api/tg')).dot.length, await R._mini(env, AI)], [0, null]); await hu('NV không giao được', () => goi('POST /api/tg/giao', { dot: k.id }), /quyền/); ad();

/* bạn bận */
await goi('POST /api/tg/ng', { dot: k.id, n: 'An', w: 0 }); la('An bận hẳn', tai().An, undefined); la('không khu nào trống người', tai()[''], undefined);
await goi('POST /api/tg/ng', { dot: k.id, n: 'An', w: 1 }); la('An làm lại', sp().find(c => c.khu === 'tv').nv, 'An');

/* nạp file tồn: 300 mã */
const F = []; const them = (n, nh, ten) => { for (let i = 0; i < n; i++) F.push([nh.replace(/ /g, '') + i, ten + ' ' + i, nh, 1]); };
them(60, 'Tivi', 'Tivi'); them(40, 'Tủ lạnh', 'Tủ lạnh'); them(25, 'Máy giặt', 'Máy giặt'); them(20, 'Máy lạnh', 'Máy lạnh'); them(30, 'Nồi cơm', 'Nồi cơm'); them(45, 'Chảo', 'Chảo'); them(30, 'Đồng hồ', 'Đồng hồ'); them(35, 'Điện thoại', 'Điện thoại'); them(15, 'Kỳ lạ', 'Món lạ');
F.push(['Tivi0', 'trùng mã', 'Tivi', 1], ['', 'thiếu mã', '', 1]);
const t = await goi('POST /api/tg/ton', { sp: F, f: 'ton.xlsx' }); la('truy vấn nạp < 40', SO < 40, true); la('nạp', [t.n, t.dot], [300, 1]);
let L = tai(), tong = Object.values(L).reduce((a, b) => a + b, 0); la('tải đều ±15%', Object.values(L).every(x => Math.abs(x - tong / 9) <= tong / 9 * .15 + 10), true); if (sai) console.log(L);
la('60 tivi chia người, An vẫn có', sp().some(c => c.khu === 'tv' && c.nv === 'An'), true);
la('nhóm chưa rõ', (await goi('GET /api/tg')).ton.dem[''], 15);
await goi('POST /api/tg/map', { map: { 'Kỳ lạ': 'l5' } }); la('xếp tay vào Vách 2', sp().filter(c => c.khu === 'l5').length, 15);
await goi('POST /api/tg/ng', { dot: k.id, n: 'Lan', w: .5 }); L = tai(); la('bận một phần: khoảng nửa phần', L.Lan < L.Minh * .75, true);

/* giao */
await goi('POST /api/tg/giao', { dot: k.id }); la('mỗi bạn 1 tin', db.prepare('SELECT COUNT(*) n, COUNT(DISTINCT who) m FROM ngom').get(), { n: 9, m: 9 }); await hu('không giao 2 lần', () => goi('POST /api/tg/giao', { dot: k.id }), /đã giao/);
nv('An'); const cua = (await goi('GET /api/tg')).dot[0].sp; la('chỉ thấy phần mình', cua.every(c => c.nv === 'An') && cua.length > 0, true);
const tv = cua.filter(c => c.khu === 'tv'), bx = o => goi('POST /api/tg/xong', Object.assign({ dot: k.id, khu: 'tv', tc: 3, files: ['anhthaygia001'] }, o));
await hu('chưa tick', () => bx(), /mã chưa thay/); await goi('POST /api/tg/tick', { dot: k.id, ma: tv.map(c => c.ma), on: 1 });
await hu('thiếu ý', () => bx({ tc: 2 }), /3 ý/); await hu('thiếu ảnh', () => bx({ files: [] }), /ảnh/); await bx(); la('xong', sp().filter(c => c.khu === 'tv' && c.nv === 'An').every(c => c.xong), true);
nv('Bình'); await goi('POST /api/tg/tick', { dot: k.id, ma: tv.map(c => c.ma), on: 1 }); la('không tick phần người khác', sp().filter(c => c.nv === 'Bình' && c.tick).length, 0); ad();

/* giữa chừng: Bình bận → phần chưa xong sang bạn khác, An đã xong giữ nguyên */
db.exec('DELETE FROM ngom'); const xongAn = sp().filter(c => c.xong).length; await goi('POST /api/tg/ng', { dot: k.id, n: 'Bình', w: 0 });
la('Bình hết phần', tai()['Bình'], undefined); la('phần xong giữ nguyên', sp().filter(c => c.xong).length, xongAn); la('có báo người nhận', db.prepare('SELECT COUNT(*) n FROM ngom').get().n > 0, true);
const mg = sp().find(c => c.khu === 'ps'); await goi('POST /api/tg/doi', { dot: k.id, khu: 'ps', tu: mg.nv, den: 'Phúc' }); la('chuyển tay cho Phúc', tai()['Phúc'], 20);
await goi('POST /api/tg/mo', { dot: k.id, khu: 'tv', nv: 'An', ly: 'Thiếu giấy nền' }); la('mở lại', sp().filter(c => c.nv === 'An' && c.khu === 'tv' && c.xong).length, 0);
await goi('POST /api/tg/ton', { sp: F.slice(0, 200) }); la('nạp lại không mất khu', new Set(sp().map(c => c.khu)).size, KHU.length); la('không dòng trống người', tai()[''], undefined);

/* sáng hôm sau, trước hạn, quá hạn */
GIO = Date.parse('2026-12-31T07:10:00+07:00'); db.exec('DELETE FROM ngom'); await R._cron(env); la('tin đầu ca', db.prepare('SELECT DISTINCT k FROM ngom').all().map(x => x.k), ['dau']);
GIO = Date.parse('2026-12-31T21:15:00+07:00'); db.exec('DELETE FROM ngom'); db.prepare('INSERT INTO nlap VALUES(?,?,1)').run('tg:' + k.id, 'An'); await R._cron(env); await R._cron(env); const nh = db.prepare('SELECT who FROM ngom').all().map(x => x.who); la('nhắc 1 lần, bỏ bạn thôi nhắc', [nh.length === new Set(nh).size, nh.includes('An')], [true, false]);
GIO = Date.parse('2026-12-31T23:05:00+07:00'); QL.length = 0; await R._cron(env); await R._cron(env); la('quá hạn báo QL 1 lần', QL.map(x => x[0]), ['ql']); la('QL thấy ở Hôm nay', (await R._mini(env, AI))[0].cn > 0, true);
db.exec('UPDATE tg_sp SET xong=1'); await R._cron(env); la('xong hết, qua hạn thì tự đóng', db.prepare('SELECT dong FROM tg_dot').get().dong, 1);

/* chia: ngẫu nhiên nhiều cỡ, không sót, không trống người */
let hong = 0; for (let v = 0; v < 400; v++) { const rd = (s => () => (s = s * 16807 % 2147483647) / 2147483647)(v + 7), T = NV.slice(0, 2 + Math.floor(rd() * 8)), w = {}, u = {}, X = []; T.forEach(n => { w[n] = rd() < .2 ? .5 : 1; }); KHU.forEach(q => { u[q.id] = rd() < .7 ? [T[Math.floor(rd() * T.length)]] : []; const c = Math.floor(rd() * 60); if (q.ca || !c) X.push({ ma: 'k' + q.id, khu: q.id, kl: 20, ca: 1, stt: X.length, nv: '' }); else for (let i = 0; i < c; i++) X.push({ ma: q.id + i, khu: q.id, kl: 1, ca: 0, stt: X.length, nv: '' }); });
  const M = chia(X, X, w, u), n = {}; X.forEach(c => { n[M[c.ma]] = (n[M[c.ma]] || 0) + c.kl; }); const tg = X.reduce((a, c) => a + c.kl, 0), sw = T.reduce((a, x) => a + w[x], 0); if (X.some(c => !w[M[c.ma]]) || T.some(x => !n[x]) || T.some(x => Math.abs(n[x] - tg * w[x] / sw) > 26)) hong++; }
la('400 lần chia ngẫu nhiên đều đạt', hong, 0);
console.log(sai ? sai + ' SAI, ' + ok + ' đạt' : 'Đạt cả ' + ok); process.exit(sai ? 1 : 0);
