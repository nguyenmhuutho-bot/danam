// Thử Thống kê bán hàng PG (không mạng, tên bịa): node app/tools/thu-pgs.mjs
import { DatabaseSync } from 'node:sqlite';
import { pgsRoute } from '../src/pgsales.js';

let ok = 0, sai = 0; const la = (t, a, b) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x === y) ok++; else { sai++; console.log('SAI ' + t + '\n  ra   ' + x + '\n  cần  ' + y); } };
const That = Date, GIO = That.parse('2027-01-02T15:00:00+07:00'); globalThis.Date = class extends That { constructor(...a) { a.length ? super(...a) : super(GIO); } static now() { return GIO; } };
const db = new DatabaseSync(':memory:'); db.exec('CREATE TABLE pg_don(ma,n,at,day,pg,nv,loai,nhom,ten,gia); CREATE TABLE llv_pg(name,day,kind)');
const pre = (q, a = []) => ({ bind: (...b) => pre(q, b), all: async () => ({ results: db.prepare(q).all(...a) }), first: async () => db.prepare(q).get(...a) || null });
const PG = ['An', 'Bi', 'Cam', 'Dao', 'Em'], KV = { pg_cfg: Object.fromEntries(PG.map(n => [n, {}])), pgs_tg: { '2027-01': { tong: 1550, rieng: Object.fromEntries(PG.map(n => [n, 310])) } } };
let AI = { level: 2, name: '' };
const R = pgsRoute({ session: async () => AI, kvGet: async (e, k) => KV[k], kvSet: async () => {}, staffNames: async () => PG.concat('Nam'), notify: async () => {} });
const tk = async (...args) => { const j = await (await R.route({ DB: { prepare: q => pre(q) } }, { json: async () => ({ fn: 'appLayThongKe', args }) })).json(); if (!j.ok) throw new Error(j.error); return [Object.keys(j.r.ctPg).join(' '), Math.round(j.r.tongCT / 1e6)]; };
const lich = (d, o) => Object.entries(o).forEach(([n, k]) => db.prepare('INSERT INTO llv_pg VALUES(?,?,?)').run(n, d, k));
const don = (d, pg) => db.prepare('INSERT INTO pg_don VALUES(?,0,?,?,?,?,?,?,?,?)').run(d + pg, That.parse(d + 'T10:00:00+07:00'), d, pg, 'Nam', 'Chính', 'CE', 'Tivi', 5e6);
lich('2027-01-01', { An: 'OFF', Bi: 'S', Cam: 'S', Dao: 'S', Em: 'S' });
lich('2027-01-02', { An: 'S', Bi: 'OFF', Cam: 'ST', Dao: 'OFF' });   // Em chưa có lịch
don('2027-01-02', 'An'); don('2027-01-02', 'Dao');

la('1 ngày: bỏ OFF, ST khác; giữ bạn OFF có đơn và bạn chưa có lịch', await tk('2027-01-02', '2027-01-02', 'ngay'), ['An Dao Em', 30]);
la('hôm qua: theo lịch hôm qua', await tk('2027-01-01', '2027-01-01', 'homqua'), ['Bi Cam Dao Em', 40]);
la('ngày chưa nhập lịch: đủ PG', await tk('2026-12-31', '2026-12-31', 'tuy'), ['An Bi Cam Dao Em', 0]);
la('7 ngày: đủ PG', (await tk('2026-12-27', '2027-01-02', '7ngay'))[0], 'An Bi Cam Dao Em');
la('tháng này: đủ PG, trọn target', await tk('2027-01-01', '2027-01-02', 'thang'), ['An Bi Cam Dao Em', 1550]);
la('tháng này xem vào ngày 1: đủ PG', await tk('2027-01-01', '2027-01-01', 'thang'), ['An Bi Cam Dao Em', 1550]);
AI = { level: 0, name: 'Bi' }; la('PG tự xem ngày OFF: còn target của mình', await tk('2027-01-02', '2027-01-02', 'ngay'), ['Bi', 10]);
console.log(sai ? `Đạt ${ok}, SAI ${sai}` : `Đạt cả ${ok}`); process.exit(sai ? 1 : 0);
