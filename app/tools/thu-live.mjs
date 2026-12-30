// Thử Livestream PG (không mạng, tên bịa): node app/tools/thu-live.mjs
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { lvRoutes, xep, pctOf, TU } from '../src/live.js';
import { MON, HANG } from '../src/livekb.js';

let ok = 0, sai = 0; const la = (t, a, b) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x === y) ok++; else { sai++; console.log('SAI ' + t + '\n  ra   ' + x + '\n  cần  ' + y); } };
const db = new DatabaseSync(':memory:'); db.exec(readFileSync(new URL('../migrations/0047_live.sql', import.meta.url), 'utf8'));
db.exec('CREATE TABLE kv(k TEXT PRIMARY KEY, v TEXT); CREATE TABLE props(k TEXT PRIMARY KEY, v TEXT); CREATE TABLE llv_mwg(day TEXT,user TEXT,name TEXT,cas TEXT); CREATE TABLE llv_pg(name TEXT,day TEXT,kind TEXT,PRIMARY KEY(name,day)); CREATE TABLE dash_doc(path TEXT PRIMARY KEY,d TEXT); CREATE TABLE rows(id INTEGER PRIMARY KEY,sheet TEXT,d TEXT,c TEXT)');
let SO = 0; const pre = (sql, a = []) => ({ bind: (...b) => pre(sql, b), all: async () => (SO++, { results: db.prepare(sql).all(...a) }), first: async () => (SO++, db.prepare(sql).get(...a) || null), run: async () => (SO++, { meta: { changes: Number(db.prepare(sql).run(...a).changes) } }) });
const env = { DB: { prepare: s => pre(s), batch: async l => { for (const x of l) await x.run(); } } };
const kvGet = async (e, k) => { const r = await e.DB.prepare('SELECT v FROM kv WHERE k=?').bind(k).first(); return r ? JSON.parse(r.v) : null; }, kvSet = async (e, k, v) => e.DB.prepare('INSERT INTO kv VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').bind(k, JSON.stringify(v)).run();
const PG = { An: { brand: 'LG' }, Bi: { brand: 'Realme' }, Cam: { brand: 'Samsung' }, Dao: { brand: 'Karofi' } };
await kvSet(env, 'pg_cfg', PG); db.prepare('INSERT INTO props VALUES(?,?)').run('STAFF', JSON.stringify(['An', 'Bi', 'Cam', 'Dao', 'Nam']));
const RW = [['Điện thoại Vivo & Realme', 'DT', 0, 1, 1, 33, 35], ['Máy Lạnh', 'SL', 0, 1, 1, 47, 51], ['Máy lọc nước', 'DT', 0, 1, 1, 76, 81], ['Tablet & Điện thoại Android', 'DT', 0, 1, 1, 72, 77], ['Điện tử', 'DT', 1, 1, 1, 110, 116], ['Tivi TCL', 'DT', 1, 1, 1, 9, 9]], dash = (g, R) => db.prepare('INSERT OR REPLACE INTO dash_doc VALUES(?,?)').run('meta/thiDuaLuyKe', JSON.stringify({ rows: R, capNhat: g, ghiChu: g }));
dash('Dự kiến = lũy kế × 31/29', RW);
const lich = (n, d, k) => db.prepare('INSERT OR REPLACE INTO llv_pg VALUES(?,?,?)').run(n, d, k);
[['An', 'S'], ['Bi', 'C'], ['Cam', 'G'], ['Dao', 'OFF']].forEach(x => lich(x[0], '2026-12-31', x[1])); [['An', 'S'], ['Bi', 'G'], ['Cam', 'G'], ['Dao', 'S']].forEach(x => lich(x[0], '2027-01-01', x[1]));

let GIO = 0; const That = Date, dat = s => { GIO = That.parse(s + ':00+07:00'); }; globalThis.Date = class extends That { constructor(...a) { a.length ? super(...a) : super(GIO); } static now() { return GIO; } };
const Loi = class extends Error {}; let TIN = [], AI = null;
const R = lvRoutes({ session: async (e, q, lv) => { if (AI.level < (lv || 0)) throw new Loi('quyền'); return AI; }, body: async r => r, kvGet, kvSet, fail: (s, m) => { throw new Loi(m); }, notify: async (e, o) => { TIN.push([o.staff[0], (o.gom || {}).k || '', o.title]); }, toQL: async (e, o) => { TIN.push(['QL', '', o.title]); } });
const nv = n => { AI = { role: 'staff', name: n, level: 0 }; }, ad = () => { AI = { role: 'admin', name: '', level: 2 }; }, xem = d => R['GET /api/lv'](env, null, new URL('https://x/' + (d ? '?d=' + d : ''))), goi = (k, b) => R[k](env, b, null), hu = async (t, fn, re) => { try { await fn(); sai++; console.log('SAI ' + t + ': không bị chặn'); } catch (e) { if (re.test(e.message)) ok++; else { sai++; console.log('SAI ' + t + ': ' + e.message); } } };
const cron = async s => { dat(s); TIN = []; SO = 0; await R._cron(env); if (SO >= 48) { sai++; console.log('SAI cron ' + s + ' dùng ' + SO + ' truy vấn'); } else ok++; return TIN; };
const L = d => db.prepare('SELECT * FROM lv WHERE day=? ORDER BY s').all(d);

/* kịch bản đủ, không ghi giá */
la('mỗi nhóm hàng đủ 4 chủ đề', Object.values(MON).every(m => m.cd.length === 4 && m.cd.every(c => c.length === 4 && c[2].length === 3)), true);
la('hãng trỏ đúng nhóm', Object.values(HANG).flat().every(m => MON[m]), true); la('không ghi giá tiền', /\d+\s*(đ|đồng|triệu|nghìn|ngàn)(?!\p{L})/iu.test(JSON.stringify(MON)), false);
la('Realme lấy đúng môn', pctOf({ 'Điện thoại Vivo & Realme': 35, 'Điện thoại OPPO': 187 }, 'dt', 'realme'), 35); la('Tivi TCL không tính cho hãng khác', pctOf({ 'Tivi TCL': 9, 'Điện tử': 116 }, 'tv', 'lg'), 116);

/* tối 30/12: xếp sẵn ngày mai, báo từng bạn */
let T = await cron('2026-12-30T19:00'); let A = L('2026-12-31');
la('4 khung', A.map(r => r.gio), ['10:00', '14:00', '16:00', '19:30']); la('16:00 chỉ ca chiều', A[2].nv, 'Bi'); la('bạn OFF không bị xếp', A.some(r => r.nv === 'Dao'), false);
la('đúng ca', [['An', 'Cam'].includes(A[0].nv), ['An', 'Bi'].includes(A[1].nv), ['Bi', 'Cam'].includes(A[3].nv)], [true, true, true]); la('chỉ môn yếu', A.every(r => ['dt', 'ml', 'tab', 'mln'].includes(r.mon)), true);
la('báo tối trước', T.map(x => x[1]), ['mai', 'mai', 'mai', 'mai']); la('không báo lại', (await cron('2026-12-30T19:15')).length, 0);

/* 31/12: đầu ca, nhắc 30 phút, 45 phút, quá 60 phút */
la('tin đầu ca', (await cron('2026-12-31T07:00')).map(x => x[1]), ['dau', 'dau', 'dau', 'dau']); la('trước 30 phút', (await cron('2026-12-31T09:30')).map(x => [x[0], x[1]]), [[A[0].nv, 'han']]);
nv(A[0].nv); await hu('chưa tới giờ', () => goi('POST /api/lv/nop', { day: '2026-12-31', s: 1, xem: 9, files: ['abcdefghijkl', 'mnopqrstuvwx'] }), /Chưa tới giờ/);
la('đang live không nhắc', (await cron('2026-12-31T10:30')).length, 0); la('45 phút chưa nộp thì nhắc', (await cron('2026-12-31T10:45')).map(x => [x[0], x[2]]), [[A[0].nv, 'Nộp báo cáo livestream trước 11:00']]);
la('chưa quá 60 phút', (await cron('2026-12-31T10:55')).length, 0); la('quá 60 phút báo cả QL', (await cron('2026-12-31T11:00')).map(x => x[0]), [A[0].nv, 'QL']); la('quá hạn báo 1 lần', (await cron('2026-12-31T11:05')).length, 0);
await hu('thiếu ảnh', () => goi('POST /api/lv/nop', { day: '2026-12-31', s: 1, xem: 9, files: [] }), /đủ 2 hình/); await hu('mới 1 hình', () => goi('POST /api/lv/nop', { day: '2026-12-31', s: 1, xem: 9, files: ['abcdefghijkl'] }), /đủ 2 hình/); await hu('thiếu số người xem', () => goi('POST /api/lv/nop', { day: '2026-12-31', s: 1, xem: '', files: ['abcdefghijkl', 'mnopqrstuvwx'] }), /người xem/);
la('nộp trễ', await goi('POST /api/lv/nop', { day: '2026-12-31', s: 1, xem: 120, files: ['abcdefghijkl', 'mnopqrstuvwx'] }), { tre: true }); nv('Nam'); await hu('NV không xem được', () => xem(), /chỉ dành cho PG/); await hu('không nộp giúp', () => goi('POST /api/lv/nop', { day: '2026-12-31', s: 1, xem: 1, files: ['abcdefghijkl', 'mnopqrstuvwx'] }), /không phải của bạn/);
dat('2026-12-31T14:59'); nv(A[1].nv); la('nộp phút 59 là đúng hạn', await goi('POST /api/lv/nop', { day: '2026-12-31', s: 2, xem: 50, files: ['abcdefghijkl', 'mnopqrstuvwx'] }), { tre: false });

/* đổi lịch: bạn 16:00 báo nghỉ thì tìm người khác, không có thì dời 17:30 */
db.prepare("INSERT INTO rows(sheet,d,c) VALUES('Log','2026-12-31',?)").run(JSON.stringify(['2026-12-31', 'Bi', 'nghi', '15:00', '{}'])); T = await cron('2026-12-31T15:00'); A = L('2026-12-31');
la('dời 17:30 cho ca gãy', [A[2].gio, A[2].nv], ['17:30', 'Cam']); la('báo người mới và người cũ', [...new Set(T.filter(x => /phiên livestream 17:30|đã đổi người/.test(x[2])).map(x => x[0]))].sort(), ['Bi', 'Cam']);

/* quản lý đổi tay */
ad(); const D = await xem('2026-12-31'); la('QL thấy môn yếu nhất trước', D.yeu[0].m, 'dt'); await hu('trùng giờ', () => goi('POST /api/lv/doi', { day: '2026-12-31', s: 4, nv: 'Cam', gio: '17:45', mon: 'tab', cd: 0 }), /Trùng giờ/); await hu('NV thường', () => goi('POST /api/lv/doi', { day: '2026-12-31', s: 4, nv: 'Nam', gio: '20:00', mon: 'tab', cd: 0 }), /Chỉ chọn được PG/); await hu('phiên đã nộp', () => goi('POST /api/lv/doi', { day: '2026-12-31', s: 1, nv: 'Cam', gio: '20:00', mon: 'tab', cd: 0 }), /đã báo cáo/);
await goi('POST /api/lv/doi', { day: '2026-12-31', s: 4, nv: 'An', gio: '20:00', mon: 'tv', cd: 2 }); await cron('2026-12-31T15:30'); A = L('2026-12-31'); la('QL chọn thì máy không đổi', [A[3].nv, A[3].gio, A[3].mon, A[3].cd], ['An', '20:00', 'tv', 2]);
await goi('POST /api/lv/doi', { day: '2026-12-31', s: 4, nv: '', gio: '20:00' }); await cron('2026-12-31T16:00'); la('bỏ phiên thì không xếp lại', L('2026-12-31')[3].nv, '');

/* đầu tháng: số mới còn ít thì dùng số tháng trước; chủ đề không lặp trong 3 ngày */
dash('Dự kiến = lũy kế × 31/1', [['Điện tử', 'DT', 0, 1, 1, 1, 2]]); la('đầu tháng dùng số cũ', (await xem('2027-01-01')).yeu[0].m, 'dt'); dash('Dự kiến = lũy kế × 31/6', [['Điện tử', 'DT', 0, 1, 1, 1, 2]]); la('đủ 5 ngày dùng số mới', (await xem('2027-01-01')).yeu[0].m, 'tv');
const ca = { An: [[480, 960]], Bi: [[840, 1320]], Cam: [[480, 720], [1020, 1320]], Dao: [[480, 960]] }, td = Object.fromEntries(RW.map(r => [r[0], r[6]])); let cu = [];
for (let i = 1; i <= 9; i++) { const day = '2027-01-0' + i, K = xep({ can: ['10:00', '14:00', '16:00', '19:30'].map((gio, j) => ({ s: j + 1, gio })), co: [], pg: PG, ca, td, cu, day }); cu.push(...K.map(x => ({ day, ...x }))); }
la('chủ đề cách nhau trên 2 ngày', cu.every((r, i) => !cu.slice(0, i).some(q => q.mon === r.mon && q.cd === r.cd && (Date.parse(r.day) - Date.parse(q.day)) / 864e5 < 2)), true); const dem = {}; cu.forEach(r => { dem[r.nv] = (dem[r.nv] || 0) + 1; }); la('bạn nào cũng được live', Object.keys(dem).length, 4);
la('không ai trong ca thì để trống', xep({ can: [{ s: 3, gio: '16:00' }], co: [], pg: { An: PG.An }, ca: { An: [[480, 960]] }, td, cu: [], day: '2027-01-01' })[0].nv, ''); la('ngày bắt đầu', TU, '2026-12-31');
console.log(sai ? 'SAI ' + sai + ', đạt ' + ok : 'Đạt cả ' + ok); process.exit(sai ? 1 : 0);
