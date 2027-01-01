// Thử xếp ca tự động: chia đều ca đúp, giờ, cấm đúp 2 ngày liền (dữ liệu giả): node app/tools/thu-xepca.mjs
import { DatabaseSync } from 'node:sqlite';
import { xcRoutes, gioCa } from '../src/xepca.js';
import { mondayOf } from '../src/lich.js';
import { nowInfo_, addDays_ } from '../src/gas/core.js';
let sai = 0, tong = 0; const la = (t, ok, x) => { tong++; if (!ok) { sai++; console.log('SAI', t, x === undefined ? '' : JSON.stringify(x)); } };
const TEN = ['An', 'Bình', 'Chi', 'Dũng', 'Em', 'Giang', 'Hà', 'Khoa', 'Lan', 'Mai', 'Nam'], KHO = ['An', 'Bình', 'Dũng', 'Hà', 'Khoa'], W = addDays_(mondayOf(nowInfo_().date), 7), D = [0, 1, 2, 3, 4, 5, 6].map(i => addDays_(W, i));
const ma = k => String(1000 + k), F = '1,2,3,4,5,6', F6 = '123456';
function may(off, cn) {   // off = [[bạn, ngày]] · cn = ca CN tuần trước; bạn 0 thiếu nhiều giờ, bạn 1 dư nhiều giờ trong 4 tuần cũ
  const db = new DatabaseSync(':memory:');
  db.exec('CREATE TABLE kv(k TEXT PRIMARY KEY,v TEXT);CREATE TABLE llv_mwg(day TEXT,user TEXT,name TEXT,dept TEXT,cas TEXT);CREATE TABLE llv_busy(week TEXT,name TEXT,day TEXT,st INT)');
  const kvGet = async (e, k) => { const r = db.prepare('SELECT v FROM kv WHERE k=?').get(k); return r ? JSON.parse(r.v) : null; }, kvSet = async (e, k, v) => { db.prepare('INSERT INTO kv VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').run(k, JSON.stringify(v)); };
  const put = (k, v) => db.prepare('INSERT INTO kv VALUES(?,?)').run(k, JSON.stringify(v));
  put('xc_cfg', { q: [6, 8], cungMin: [3, 4], cung: TEN.slice(0, 6) }); put('cca_cfg', { nguoi: { kho: KHO, tn: TEN.filter(t => !KHO.includes(t)) } }); put('ma_nv', Object.fromEntries(TEN.map((t, k) => [ma(k), t])));
  const q = db.prepare('INSERT INTO llv_mwg VALUES(?,?,?,?,?)');
  for (let d = -14; d < 0; d++) TEN.forEach((t, k) => q.run(addDays_(W, d), ma(k), t, 'All In One', d === -1 && cn ? cn(k) : k === 1 && d % 3 === 0 ? F : (d + k) % 2 ? '1,2,3' : '4,5,6'));
  db.exec("UPDATE llv_mwg SET cas='4,5,6' WHERE user='1000'"); off.forEach(([k, i]) => db.prepare('INSERT INTO llv_busy VALUES(?,?,?,1)').run(W, TEN[k], D[i]));
  const env = { DB: { prepare(s) { let a = []; const o = { bind(...x) { a = x; return o; }, all: async () => ({ results: db.prepare(s).all(...a) }), first: async () => db.prepare(s).get(...a) || null, run: async () => db.prepare(s).run(...a) }; return o; } } };
  const R = xcRoutes({ session: async () => ({ name: 'QL' }), body: async r => r.b, kvGet, kvSet, staffNames: async () => TEN, fail: (c, m) => { throw new Error(m); }, notify: async () => ({}) });
  return (p, b) => R['POST /api/xc/' + p](env, { b: Object.assign({ week: W }, b) });
}
const chenh = a => Math.max(...a) - Math.min(...a), KET = [['không ai OFF', []], ['2 bạn OFF đầu tuần', [[7, 1], [9, 0]]], ['1 bạn OFF thứ 7', [[3, 5]]], ['OFF T2–T5 mỗi ngày 1 bạn', [[0, 0], [2, 1], [6, 2], [8, 3]]]];
for (const [t, off] of KET) { const go = may(off); for (let n = 0; n < 15; n++) {
  const d = await go('xep', {}), u = TEN.map((x, k) => ma(k)), dup = u.map(x => d.g[x].filter(c => c === F6).length), gio = u.map(x => d.g[x].reduce((a, c) => a + gioCa(c), 0));
  la(t + ': đủ luật', !d.loi.length, d.loi); la(t + ': số đúp lệch tối đa 2', chenh(dup) <= 2, dup); la(t + ': giờ lệch tối đa 15', chenh(gio) <= 15, gio);
  la(t + ': không đúp liền', !u.some(x => d.g[x].some((c, i) => i && c === F6 && d.g[x][i - 1] === F6)));
  if (!off.length) { la(t + ': số đúp lệch tối đa 1', chenh(dup) <= 1, dup); la(t + ': giờ lệch dưới 9', chenh(gio) < 9, gio); }
} }
{ const go = may([], k => k > 1 && k < 6 ? F : k % 2 ? '1,2,3' : '4,5,6'), d = await go('xep', {}); la('đúp CN thì T2 không đúp', [2, 3, 4, 5].every(k => d.g[ma(k)][0] !== F6), d.g);
  const e = await go('o', { ds: [{ u: ma(2), i: 0, c: F6 }, { u: ma(2), i: 1, c: '12345' }] }), L = e.loi.map(x => x.t); la('sửa tay trùng thì báo', L.includes('Chi đúp 2 ngày liền (CN tuần trước, T2)') && L.includes('Chi đúp 2 ngày liền (T2, T3)'), L);
  const h = await go('xep', { giu: true }); la('xếp lại giữ ô sửa tay', h.g[ma(2)][0] === F6 && h.g[ma(2)][1] === '12345', h.g[ma(2)]); }
{ const T2 = (d, a) => a.filter(k => d.g[ma(k)][0] === F6); let it = 0;
  for (let n = 0, go = may([], k => k === 4 || k === 9 ? '2,4,5,6' : k < 3 ? F : '1,2,3'); n < 15; n++) { const d = await go('xep', {}); it += T2(d, [4, 9]).length; la('gãy CN: đủ luật', !d.loi.length, d.loi); } la('gãy CN, đủ người thì T2 không đúp', it === 0, it);
  const d = await may([[0, 0]], k => k < 9 ? F : k === 9 ? '2,4,5,6' : '1,2,3')('xep', {}); la('1 bạn OFF, cần 2 đúp: thiếu người thì bạn gãy vẫn đúp T2, bạn đúp CN thì không', !T2(d, [0, 1, 2, 3, 4, 5, 6, 7, 8]).length && T2(d, [9]).length === 1, d.g); }
{ const d = await may([[2, 4], [6, 5]])('xep', {}), L = d.loi.filter(x => /đúp 2 ngày liền/.test(x.t)); la('2 ngày cuối tuần liền có OFF: báo đúng 1 chỗ', L.length === 1 && d.loi.length === 1, d.loi); }
console.log(sai ? 'Sai ' + sai + '/' + tong : 'Đạt cả ' + tong); process.exit(sai ? 1 : 0);
