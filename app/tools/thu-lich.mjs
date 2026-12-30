// Thử lịch tự cập nhật từ MWG + luật chọn Leader ngày (dữ liệu giả): node app/tools/thu-lich.mjs
import { DatabaseSync } from 'node:sqlite';
import { shiftClass, xepNgay, capDoi, pcRoutes } from '../src/phancong.js';
import { lichMwg } from '../src/lichmwg.js';
let sai = 0, tong = 0; const la = (t, a, b) => { tong++; if (JSON.stringify(a) !== JSON.stringify(b)) { sai++; console.log('SAI', t, '\n  ra   ', JSON.stringify(a), '\n  đúng ', JSON.stringify(b)); } };
const C = s => s.split('').map(Number);
for (const [c, l] of [['123456', 'DUP'], ['12345', 'DUP'], ['3456', 'TOI'], ['456', 'TOI'], ['123', 'SANG'], ['1234', 'SANG'], ['2456', 'GAY'], ['1235', 'GAY'], ['23456', 'TOI'], ['', 'OFF']]) la('ca ' + c, shiftClass(C(c)), l);
const X = (ds, cu, khoa, ds2) => ({ ds, cu, khoa, ds2: ds2 || [] });
la('bạn cũ ngày sau không bị lấy cho ngày trước', xepNgay([X(['A', 'B']), X(['A', 'C'], 'A')]), ['B', 'A']);
la('hết người thì dời ngày kia', xepNgay([X(['A']), X(['A', 'C'], 'A')]), ['A', 'C']);
la('người đã chốt không lấy lại', xepNgay([X([], null, 'A'), X(['A', 'B'])]), ['A', 'B']);
la('không đủ người thì để trống', xepNgay([X([], null, 'A'), X(['A'])]), ['A', null]);
la('Leader hình ảnh chỉ lấy khi hết', xepNgay([X(['A'], null, null, ['H']), X(['A'], null, null, [])]), ['H', 'A']);

const Y = (d, n, tu, den) => ({ d, n, tu, den });
la('cặp đổi ca', capDoi([Y('1', 'A', 'x', 'y'), Y('1', 'B', 'y', 'x'), Y('1', 'C', 'x', '')]), [{ d: '1', a: 'A', b: 'B' }]);
la('2 bạn cùng khớp thì không đoán', capDoi([Y('1', 'A', 'x', 'y'), Y('1', 'B', 'y', 'x'), Y('1', 'C', 'y', 'x')]), []);
la('đổi chung nhiều ngày thì chọn bạn đó', capDoi([Y('1', 'A', 'x', 'y'), Y('1', 'B', 'y', 'x'), Y('1', 'C', 'y', 'x'), Y('2', 'A', 'x', ''), Y('2', 'C', '', 'x')]), [{ d: '1', a: 'A', b: 'C' }, { d: '2', a: 'A', b: 'C' }]);
/* ---- chạy cả cron trên D1 giả ---- */
const that = Date, dat = iso => { const t = that.parse(iso); globalThis.Date = class extends that { constructor(...a) { a.length ? super(...a) : super(t); } static now() { return t; } }; };
const T2 = '2027-03-01', ngay = i => new that(that.parse(T2) + i * 864e5).toISOString().slice(0, 10);
const TEN = ['An', 'Bình', 'Chi', 'Dũng', 'Em', 'Giang', 'Hà', 'Khoa', 'Lan', 'Mai', 'Nam'];
const F = '1,2,3,4,5,6', S = '1,2,3', T = '4,5,6';
function may() {
  const db = new DatabaseSync(':memory:'), kv = {}, tin = [];
  db.exec("CREATE TABLE kv(k TEXT PRIMARY KEY,v TEXT);CREATE TABLE props(k TEXT PRIMARY KEY,v TEXT);CREATE TABLE llv_pg(week TEXT,name TEXT,day TEXT,kind TEXT);CREATE TABLE llv_mwg(day TEXT,user TEXT,name TEXT,full TEXT,dept TEXT,cas TEXT NOT NULL DEFAULT '',at INTEGER NOT NULL,PRIMARY KEY(day,user));CREATE TABLE cvql_kho(k TEXT PRIMARY KEY,v TEXT,m TEXT,rev INTEGER);CREATE TABLE rows(id INTEGER PRIMARY KEY,sheet TEXT,d TEXT,c TEXT)");
  db.prepare('INSERT INTO props VALUES(?,?)').run('STAFF', JSON.stringify(TEN));
  const pre = q => { let a = []; const o = { bind(...x) { a = x; return o; }, first: async () => db.prepare(q).get(...a) || null, all: async () => ({ results: db.prepare(q).all(...a) }), run: async () => db.prepare(q).run(...a) }; return o; };
  const env = { DB: { prepare: pre } }, kvGet = async (e, k) => { const r = db.prepare('SELECT v FROM kv WHERE k=?').get(k); return r ? JSON.parse(r.v) : null; }, kvSet = async (e, k, v) => { db.prepare('INSERT INTO kv VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').run(k, JSON.stringify(v)); };
  const notify = async (e, o) => { tin.push(o); return {}; }, staffNames = async () => TEN;
  const PC = pcRoutes({ session: async () => ({ level: 2, role: 'admin' }), body: async r => r, kvGet, kvSet, notify, staffNames, fail: (c, m) => { throw new Error(m); }, cuoiCa: async () => ({}) });
  const LM = lichMwg({ kvGet, kvSet, notify, staffNames, PC });
  // lưới: mỗi ngày 1 bạn đúp (ngày i = bạn i), còn lại sáng / tối; Nam OFF cả tuần
  const G = {}; for (let d = 0; d < 7; d++) TEN.forEach((n, i) => { G[d + n] = n === 'Nam' ? '' : i === d ? F : (i + d) % 2 ? S : T; });
  return { db, env, tin, PC, LM, G, kvGet, kvSet,
    luu(at) { for (let d = 0; d < 7; d++) TEN.forEach((n, i) => db.prepare('INSERT OR REPLACE INTO llv_mwg VALUES(?,?,?,?,?,?,?)').run(ngay(d), String(100 + i), n, n + ' Đủ', 'BP All In One', G[d + n], at)); },
    doc(at, rev) { const days = {}; for (let d = 0; d < 7; d++) days[ngay(d)] = TEN.map((n, i) => ({ u: String(100 + i), name: n, full: n + ' Đủ - Nhân Viên', bp: 'BP All In One', ca: G[d + n] ? G[d + n].split(',').map(Number) : [] })).filter(p => p.ca.length); return this.docX(days, at, rev); },
    docX(days, at, rev) { db.prepare('INSERT OR REPLACE INTO cvql_kho VALUES(?,?,?,?)').run('phanca', JSON.stringify({ store: '1896', updatedAt: at, days }), 'm', rev); return days; },
    ca: (d, n) => db.prepare('SELECT cas FROM llv_mwg WHERE day=? AND user=?').get(ngay(d), String(100 + TEN.indexOf(n))).cas,
    pc: async w => (await PC['GET /api/pc'](env, {}, new URL('http://x/?week=' + (w || T2)))) };
}
const lead = r => r.days.map(x => x.mxh && x.mxh.n);
dat('2027-03-02T03:00:00Z');   // T3 10:00
const H = Date.now(), m = may(); m.luu(H - 5 * 864e5);
const r0 = await m.pc(); la('mỗi ngày đúng bạn đúp', lead(r0), TEN.slice(0, 7)); const img = r0.img.slice();
m.doc(H - 1e3, 1); await m.LM._cron(m.env); la('không đổi thì im', m.tin.length, 0); la('ghi giờ đối chiếu', (await m.kvGet(m.env, 'lich_doc')).at, H - 1e3);
// T4 Chi hết đúp, Lan đúp; T5 Nam đi làm
m.G['2Chi'] = T; const thay = TEN.filter(n => !TEN.slice(0, 7).includes(n) && !img.includes(n) && n !== 'Nam')[0]; m.G['2' + thay] = F; m.G['3Nam'] = S;
const cuThay = m.ca(2, thay); m.doc(H - 500, 2); await m.LM._cron(m.env);
la('đã ghi lịch mới', [m.ca(2, 'Chi'), m.ca(2, thay), m.ca(3, 'Nam')], [T, F, S]);
const rk = await m.pc(); la('đổi ca vẫn giữ Leader (khoá)', [lead(rk), rk.img, rk.days[2].lech], [TEN.slice(0, 7), img, 'nay ca 456']);
la('báo từng bạn', m.tin.filter(x => x.staff).map(x => x.staff[0] + '|' + x.body).sort(), ['Chi|T4 03/03: 123456 đổi thành 456', thay + '|T4 03/03: ' + cuThay.replace(/,/g, '') + ' đổi thành 123456', 'Nam|T5 04/03: OFF đổi thành 123'].sort());
la('quản lý 1 tin có Leader', [m.tin.filter(x => x.admin).length, /Leader ngày T4 03\/03 vẫn là Chi \(nay ca 456\)/.test(m.tin.find(x => x.admin).body)], [1, true]);
m.tin.length = 0; await m.LM._cron(m.env); la('không báo lại', m.tin.length, 0);
// bạn đang trực hôm nay bị đổi ca: báo ngay cả 2 bạn
m.G['1Bình'] = ''; m.G['1' + thay] = F; m.G['1' + img[0]] = F; m.doc(H - 400, 3); await m.LM._cron(m.env);
const lay = lead(await m.pc()); la('khoá cả hôm nay và Hình ảnh', [lay, (await m.pc()).img], [TEN.slice(0, 7), img]); la('không báo nhân viên đổi Leader', m.tin.filter(x => /Leader/.test(x.title)).length, 0);
la('báo quản lý bạn trực nay OFF, không nhắc lại Chi', [/vẫn là Bình \(nay OFF\)/, /vẫn là Chi/].map(x => x.test(m.tin.find(t => t.admin).body)), [true, false]);
la('OFF thì hôm đó không bị tính báo cáo', (await m.PC._duties(m.env, ngay(1))).some(x => x.n === 'Bình'), false);
const ct = await m.PC['POST /api/pc/pick'](m.env, { week: T2, iso: ngay(1), n: img[0] }); la('chọn tay bạn Hình ảnh: chỉ đổi đúng ngày đó, Hình ảnh có bạn thay', [lead(ct), ct.img.length, ct.img.includes(img[0]), ct.img.includes(img[1])], [['An', img[0], ...TEN.slice(2, 7)], 2, false, true]);
// quá nửa mất ca / trống hết / cũ hơn: giữ lịch cũ
m.tin.length = 0; const D = m.doc(H - 300, 4); D[ngay(4)] = D[ngay(4)].slice(0, 3); D[ngay(5)] = []; m.docX(D, H - 300, 5); await m.LM._cron(m.env);
la('giữ lịch cũ', [m.ca(4, 'Em'), m.ca(5, 'Giang')], [F, F]); la('báo thiếu 1 lần', m.tin.map(x => x.title), ['Lịch MWG thiếu nhiều người']);
m.docX(D, H - 200, 6); await m.LM._cron(m.env); la('không báo thiếu lại', m.tin.length, 1);
m.db.prepare('UPDATE llv_mwg SET at=?').run(H); m.G['6Hà'] = ''; m.doc(H - 100, 7); await m.LM._cron(m.env); la('lịch app mới hơn thì giữ', m.ca(6, 'Hà'), F);
m.docX({ [ngay(3)]: [{ u: '100', name: 'x', ca: [1] }] }, H + 1, 8); m.db.prepare("UPDATE cvql_kho SET v=json_set(v,'$.store','777')").run(); await m.LM._cron(m.env); la('siêu thị khác thì bỏ', m.ca(3, 'An') !== '1', true);
// ADMIN chọn tay trùng bạn ngày sau: ngày sau vẫn khoá, có cảnh báo trùng
const k = may(); k.G['5An'] = F; k.G['3Giang'] = F; k.luu(H); await k.pc(); const p = await k.PC['POST /api/pc/pick'](k.env, { week: T2, iso: ngay(3), n: 'Giang' }); la('chọn tay', [p.days[3].mxh.n, p.days[3].manual, p.days[5].mxh.n, p.warnings.some(x => /trực Leader ngày/.test(x))], ['Giang', true, 'Giang', true]);
const re = await k.PC['POST /api/pc/reshuffle'](k.env, { week: T2 }); la('phân công lại giữ ngày qua + tay', [re.days[0].mxh.n, re.days[3].mxh.n], ['An', 'Giang']);
/* ---- 2 bạn đổi ca cho nhau ---- */
const doiCho = (z, d, x, y) => { const a = z.G[d + x]; z.G[d + x] = z.G[d + y]; z.G[d + y] = a; };
const q = may(); q.luu(H - 5 * 864e5); const q0 = await q.pc(), qi = q0.img, tu = TEN.filter(n => !TEN.slice(0, 7).includes(n) && !qi.includes(n) && n !== 'Nam');
doiCho(q, 4, 'Em', tu[0]); q.doc(H - 900, 1); await q.LM._cron(q.env);
la('đổi ca thì Leader theo ca, ngày khác giữ', [lead(await q.pc()), (await q.pc()).img], [['An', 'Bình', 'Chi', 'Dũng', tu[0], 'Giang', 'Hà'], qi]);
la('báo 2 bạn', q.tin.filter(x => x.staff && /Leader ngày T6/.test(x.body)).map(x => x.staff[0]).sort(), ['Em', tu[0]].sort());
la('báo quản lý', /Leader ngày T6 05\/03: Em đổi thành /.test(q.tin.find(x => x.admin).body), true);
q.tin.length = 0; doiCho(q, 4, 'Em', tu[0]); q.doc(H - 800, 2); await q.LM._cron(q.env); la('đổi trả lại thì Leader về lại', lead(await q.pc())[4], 'Em');
// MWG sửa từng bạn, app đọc 2 lượt
const cE = q.G['5Giang'], cT = q.G['5' + tu[0]]; q.G['5Giang'] = cT; q.doc(H - 700, 3); await q.LM._cron(q.env); la('mới sửa 1 bạn thì khoá', lead(await q.pc())[5], 'Giang');
q.G['5' + tu[0]] = cE; q.doc(H - 600, 4); await q.LM._cron(q.env); la('sửa xong bạn kia thì theo ca', lead(await q.pc())[5], tu[0]);
// Hình ảnh đổi ca với bạn OFF: hôm đó bạn kia làm thay, ngày khác vẫn bạn cũ
doiCho(q, 3, qi[0], 'Nam'); q.doc(H - 500, 5); await q.LM._cron(q.env); const im = async d => (await q.PC._duties(q.env, ngay(d))).filter(x => x.k === 'img').map(x => x.n).sort();
la('Hình ảnh thay đúng 1 ngày', [await im(3), await im(5), (await q.pc()).img], [['Nam', qi[1]].sort(), qi.slice().sort(), qi]);
// sáng đổi tối: Hình ảnh vẫn đi làm nên giữ
const dt = [4, 5, 6].find(d => q.G[d + qi[1]] !== q.G[d + qi[0]]); doiCho(q, dt, qi[0], qi[1]); q.doc(H - 400, 6); await q.LM._cron(q.env); la('vẫn đi làm thì giữ Hình ảnh', await im(dt), qi.slice().sort());
// gửi lịch tay cũng đổi theo
const cu = q.db.prepare('SELECT day,user,cas FROM llv_mwg').all(), tr = await q.PC._luu(q.env, [ngay(6)]); doiCho(q, 6, 'Hà', tu[0]); q.luu(H); await q.LM._tay(q.env, cu, q.db.prepare('SELECT day,user,name,full,dept,cas FROM llv_mwg').all().map(r => Object.values(r)), tr);
la('gửi lịch tay', lead(await q.pc())[6], tu[0]);
console.log(sai ? 'SAI ' + sai + '/' + tong : 'Đạt cả ' + tong); process.exit(sai ? 1 : 0);
