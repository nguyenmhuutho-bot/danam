// Thử biên bản 4 bậc (bienban.js) trên D1 giả: node app/tools/thu-bienban.mjs → phải "Đạt cả"
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { xepBac, lapBb, huyBb, quaHan, canNop, bbRoutes } from '../src/bienban.js';
import { record, del } from '../src/line/vp.js';
import { vpRows_ } from '../src/gas/staff.js';
import { Ctx, nowInfo_ } from '../src/gas/core.js';
let n = 0, loi = 0; const la = (t, a, b) => { n++; if (JSON.stringify(a) !== JSON.stringify(b)) { loi++; console.log('SAI ' + t + '\n  ra  ' + JSON.stringify(a) + '\n  cần ' + JSON.stringify(b)); } };
let NOW = 0; const D0 = Date; globalThis.Date = class extends D0 { constructor(...a) { a.length ? super(...a) : super(NOW); } static now() { return NOW; } }; const gio = s => { NOW = D0.parse(s.replace(' ', 'T') + ':00+07:00'); };
const db = new DatabaseSync(':memory:'), mig = f => db.exec(readFileSync(new URL('../migrations/' + f, import.meta.url), 'utf8'));
db.exec("CREATE TABLE rows(id INTEGER PRIMARY KEY AUTOINCREMENT, sheet TEXT, d TEXT, c TEXT); CREATE TABLE kv(k TEXT PRIMARY KEY, v TEXT); CREATE TABLE props(k TEXT PRIMARY KEY, v TEXT); CREATE TABLE nstat(nid INT, who TEXT, seen INT, done INT, files TEXT, PRIMARY KEY(nid,who)); INSERT INTO kv VALUES('pg_cfg','{\"Mai\":{}}')");
db.exec(/CREATE TABLE IF NOT EXISTS line_viec[^;]+;/.exec(readFileSync(new URL('../migrations/0020_line.sql', import.meta.url), 'utf8'))[0]); mig('0031_line_gt.sql'); mig('0035_line_phat.sql'); mig('0054_bienban.sql');
let DOC = 0; const pre = (q, a = []) => ({ bind: (...b) => pre(q, b), all: async () => { DOC++; return { results: db.prepare(q).all(...a) }; }, first: async () => { DOC++; return db.prepare(q).get(...a) || null; }, run: async () => { DOC++; return { meta: { last_row_id: Number(db.prepare(q).run(...a).lastInsertRowid) } }; } });
const env = { DB: { prepare: q => pre(q), batch: async l => { for (const x of l) await x.run(); } } }; let TIN = [], nid = 100; const notify = async (e, o) => { TIN.push(o); return { id: ++nid, sent: 1 }; };
const bb = (s, f) => db.prepare("SELECT " + (f || 'bac,chuoi,done,due') + " FROM line_viec WHERE kind='bb' AND staff=? ORDER BY id").all(s).map(x => Object.values(x).join('|'));

// 1. xếp bậc
const at = d => D0.parse(d + 'T10:00:00+07:00'), r = (id, d, o) => Object.assign({ id, at: at(d), chuoi: 'loi', san: 0, done: 1 }, o);
la('tăng dần, trần 4', Object.values(xepBac(['2027-01-02', '2027-01-03', '2027-02-01', '2027-03-01', '2027-03-02'].map((d, i) => r(i, d)))), [1, 2, 3, 4, 4]);
la('đủ 3 tháng về bậc 1', Object.values(xepBac([r(0, '2027-01-02'), r(1, '2027-04-01'), r(2, '2027-07-01')])), [1, 2, 1]);
la('huỷ thì không tính', xepBac([r(0, '2027-01-02', { done: 2 }), r(1, '2027-01-03')]), { 1: 1 });
la('chuỗi nộp trễ đếm riêng', Object.values(xepBac([r(0, '2027-01-02'), r(1, '2027-01-03'), r(2, '2027-01-04', { chuoi: 'tre' }), r(3, '2027-01-05')])), [1, 2, 1, 3]);
la('ghi XLKL vào thẳng bậc 2', Object.values(xepBac([r(0, '2027-01-02', { san: 2 }), r(1, '2027-01-03')])), [2, 3]);

// 2. bot LINE ghi lỗi
const ROUTE = bbRoutes({ session: async () => AI, body: async b => b, notify, fail: (s, m) => { throw new Error(m); }, kvGet: async (e, k) => { const x = db.prepare('SELECT v FROM kv WHERE k=?').get(k); return x ? JSON.parse(x.v) : null; } }); let AI = { role: 'staff', name: 'Vũ', level: 0 };
const nop = (id, ten) => { AI = { role: 'staff', name: ten || 'Vũ', level: 0 }; return ROUTE['POST /api/bb/nop'](env, { id, file: 'anhbienban01' }); }, chan = async (t, p) => { try { await p; la(t, 'không chặn', 'chặn'); } catch (e) { la(t, !!e.message, true); } };
const LOI = { id: 'loi', label: 'Lỗi', icon: '❌' }, NHAC = { id: 'nhac', label: 'Nhắc nhở', icon: '⚠️' }, XLKL = { id: 'x', label: 'XLKL', icon: '🚫' };
const mk = o => { const G = new Ctx(env), X = Object.assign({ env, G, notify: o => notify(env, o) /* như mkCtx: chỉ 1 tham số */, now: nowInfo_(), cfg: { tu: '2026-12-28' }, types: [LOI, NHAC, XLKL], staff: ['Vũ', 'Linh', 'Hà', 'Mai'], tagged: [], me: { staff: '', name: 'Thọ', perm: 1 }, uid: 'U1', chat: 'C1', VP: 'ViPham', ra: [], once: async () => false, tamSet: async (k, v) => { X.tam = [k, v]; } }, o); X.say = async t => { X.ra.push(t); return { ok: true, mids: ['m1'] }; }; X.vpRows = o => vpRows_({ rows: (s, q) => G.rows(X.VP, q) }, o); return X; };
gio('2027-01-02 15:00'); let X = mk(); DOC = 0; await record(X, LOI, 'Vũ không dọn quầy trước 22h');
la('lập biên bản, hạn 22:00 hôm sau dù câu có giờ', bb('Vũ'), ['1|loi|0|2027-01-03 22:00']); la('ít truy vấn', DOC < 14, true);
la('tin nhóm', /MÔ TẢ SỰ VIỆC \(bậc 1\/4\)/.test(X.ra[0]) && /Nội dung: không dọn quầy/.test(X.ra[0]) && /trước 22:00 ngày 03\/01/.test(X.ra[0]) && /Lần sau: Xử lý kỷ luật\./.test(X.ra[0]), true); if (process.argv[2]) console.log(X.ra[0]);
la('tin cho bạn đó', [TIN.length, TIN[0].title, TIN[0].url, TIN[0].staff], [1, 'Viết biên bản: Mô tả sự việc', '/#vp', ['Vũ']]);
X = mk(); await record(X, NHAC, 'Vũ quên thẻ tên'); la('nhắc nhở không lập', bb('Vũ').length, 1);
X = mk({ may: 1 }); await record(X, LOI, 'Vũ trễ việc được giao'); la('máy ghi không lập', bb('Vũ').length, 1);
X = mk({ test: 1, VP: 'ViPhamThu' }); await record(X, LOI, 'Vũ thử'); la('nhóm thử không lập, vẫn báo bậc', [bb('Vũ').length, /bậc 2\/4/.test(X.ra[0])], [1, true]);
X = mk(); await record(X, LOI, 'Linh, Mai nghe điện thoại'); la('nhiều người', [bb('Linh').length, bb('Mai').length, /2 người/.test(X.ra[0])], [1, 1, true]); if (process.argv[2]) console.log(X.ra[0]);

// 3. nộp đúng hạn, nộp lại, người khác không nộp được
await chan('không nộp giúp người khác', nop(1, 'Linh')); gio('2027-01-03 21:00'); la('đúng hạn', (await nop(1)).tre, false); await nop(1); la('đã nộp', bb('Vũ', 'done,donet,files'), ['1|2027-01-03 21:00|["anhbienban01"]']); la('hôm nay vẫn thấy', (await canNop(env, 'Vũ')).length, 1);
la('tin đã xong', db.prepare("SELECT COUNT(*) n FROM nstat WHERE who='Vũ' AND done>0").get().n, 1);

// 4. nộp trễ: đang ở lần cuối → thêm 1 mô tả sự việc, biên bản cũ vẫn phải nộp
gio('2027-01-04 09:00'); await record(mk(), LOI, 'Vũ lỗi hai'); gio('2027-01-04 10:00'); X = mk(); await record(X, LOI, 'Vũ lỗi ba'); la('lần cuối', /XỬ LÝ KỶ LUẬT LẦN CUỐI \(bậc 3\/4\)/.test(X.ra[0]) && /Lần sau: Trả PNS/.test(X.ra[0]), true);
await nop(db.prepare("SELECT id FROM line_viec WHERE staff='Vũ' AND bac=2").get().id);
gio('2027-01-05 22:01'); const v3 = db.prepare("SELECT * FROM line_viec WHERE staff='Vũ' AND bac=3").get(); TIN = []; const q = await quaHan(env, notify, v3);
la('trễ → thêm mô tả sự việc', [q.bac, q.ten, q.due], [1, 'Mô tả sự việc', '2027-01-06 22:00']); la('còn nợ 2 biên bản', bb('Vũ').slice(2), ['3|loi|0|2027-01-05 22:00', '1|tre|0|2027-01-06 22:00']); la('chỉ tính trễ 1 lần', await quaHan(env, notify, v3), null);
la('báo bạn đó và quản lý', TIN.map(t => [t.admin, t.title]), [[false, 'Nộp trễ, viết thêm biên bản: Mô tả sự việc'], [true, 'Vũ chưa nộp biên bản đúng hạn']]); la('nộp bù không phát sinh thêm', [(await nop(v3.id)).tre, bb('Vũ').length], [true, 4]);
la('sổ có dòng nộp trễ của máy', (await vpRows_(new Ctx(env))).filter(v => v.label === 'Nộp trễ biên bản').map(v => [v.staff, v.by]), [['Vũ', 'Hệ thống']]);
// nộp trễ vài phút trước khi cron kịp chạy
gio('2027-01-06 22:03'); const t1 = db.prepare("SELECT id FROM line_viec WHERE staff='Vũ' AND chuoi='tre'").get().id; la('nộp trễ trước cron', [(await nop(t1)).tre, bb('Vũ', 'bac,chuoi').slice(4)], [true, ['2|tre']]);

// 5. bậc 4: không phải viết, báo quản lý kèm 3 biên bản trước
gio('2027-01-07 09:00'); TIN = []; X = mk(); await record(X, LOI, 'Vũ lỗi bốn'); if (process.argv[2]) console.log(X.ra[0]); la('bậc 4', /TRẢ PNS \(bậc 4\/4\)/.test(X.ra[0]) && /Quản lý xem và quyết định/.test(X.ra[0]), true); const b4 = TIN.find(t => t.admin); la('báo quản lý', [b4.title, (b4.body.match(/ngày|\d\d\/01 ·/g) || []).length], ['Vũ tới bậc 4/4: Trả PNS', 3]); la('bậc 4 không có hạn nộp', (await canNop(env, 'Vũ')).some(x => x.bac === 4), false); await chan('bậc 4 không nộp', nop(db.prepare("SELECT id FROM line_viec WHERE bac=4").get().id));

// 6. xoá lỗi: biên bản và phần nộp trễ đi theo, bậc lùi lại
X = mk(); await del(X, String(v3.vp)); la('xoá lỗi thứ 3', bb('Vũ', 'bac,chuoi,done'), ['1|loi|1', '2|loi|1', '3|loi|2', '1|tre|2', '2|tre|2', '3|loi|0']); la('bậc 4 lùi về 3 thì phải viết', bb('Vũ', 'due').pop(), '2027-01-08 22:00');
la('lỗi nộp trễ gỡ theo', (await vpRows_(new Ctx(env))).filter(v => v.label === 'Nộp trễ biên bản' && !v.deleted).length, 0); la('huỷ 2 lần không sao', await huyBb(env, v3.vp), 0);
// 7. PG, XLKL, màn Vi phạm
for (let i = 0; i < 3; i++) await lapBb(env, notify, { staff: 'Mai', nd: 'x' + i, vp: 0 }); la('PG trả hãng', TIN.filter(t => /^Mai/.test(t.title)).map(t => t.title), ['Mai tới bậc 4/4: Trả hãng']);
X = mk(); await record(X, XLKL, 'Hà bỏ ca'); la('XLKL = bậc 2', bb('Hà', 'bac'), ['2']);
const S = await ROUTE._ds(env, ''); la('quản lý xem hết, NV xem của mình', [new Set(S.ds.map(x => x.n)).size, (await ROUTE._ds(env, 'Hà')).ds.length], [4, 1]);
console.log(loi ? loi + '/' + n + ' câu sai' : 'Đạt cả (' + n + ')'); process.exit(loi ? 1 : 0);
